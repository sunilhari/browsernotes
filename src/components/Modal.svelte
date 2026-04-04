<script>
  import { fade, scale } from 'svelte/transition';
  import { get } from 'svelte/store';
  import {
    activeModal, closeModal, folders, notes,
    activeNoteId, openFolder, showToast
  } from '../lib/stores.js';
  import { createNote, createFolder, saveNote, deleteNote, deleteFolder, moveNote, renameFolder } from '../lib/db.js';

  $: modal = $activeModal;

  // Direct DOM refs — no bind:value / no reactive form state.
  // This avoids Svelte's reactive update cycle interfering with the input.
  let inputEl;
  let selectEl;
  let checkboxEl;

  // Svelte action: called when the input mounts.
  // Sets initial value directly on the DOM node, then focuses it.
  function setupInput(node) {
    inputEl = node;
    node.value = modal?.data?.current ?? '';
    // Double rAF: first frame starts transition, second frame the element is fully interactive
    requestAnimationFrame(() => requestAnimationFrame(() => {
      node.focus();
      node.select();
    }));
    return {
      destroy() { inputEl = null; }
    };
  }

  function setupSelect(node) {
    selectEl = node;
    const init = String(modal?.data?.folderId ?? modal?.data?.parentId ?? '');
    // Use rAF so {#each} options are in the DOM before we set the value.
    // Without this, node.value = 'X' silently fails (no matching option yet)
    // and the select falls back to its first option (root/'').
    requestAnimationFrame(() => {
      if (node.isConnected) node.value = init;
    });
    return {
      destroy() { selectEl = null; }
    };
  }

  // Takes allFolders as an explicit argument so Svelte tracks it as a
  // reactive dependency. If the function reads $folders internally, Svelte
  // cannot see through the call and the list never updates after folder creation.
  function buildFolderOptions(allFolders, parentId = null, depth = 0) {
    const children = allFolders.filter(f => f.parentId === parentId);
    let result = [];
    for (const f of children) {
      result.push({ id: f.id, label: '\u00a0'.repeat(depth * 3) + f.name });
      result = result.concat(buildFolderOptions(allFolders, f.id, depth + 1));
    }
    return result;
  }

  async function confirm() {
    const m = modal;
    const inputValue  = inputEl?.value  ?? '';
    const selectValue = selectEl?.value ?? '';
    const checked     = checkboxEl?.checked ?? false;
    closeModal();

    if (m.type === 'new-note') {
      const title    = inputValue.trim() || 'Untitled';
      const folderId = selectValue ? parseInt(selectValue) : null;
      const id = await createNote(title, folderId);
      if (folderId) openFolder(folderId);
      activeNoteId.set(id);
      showToast('Note created', 'success');

    } else if (m.type === 'new-folder') {
      const name = inputValue.trim();
      if (!name) return;
      const parentId = selectValue ? parseInt(selectValue) : (m.data?.parentId ?? null);
      const id = await createFolder(name, parentId);
      openFolder(id);
      if (parentId) openFolder(parentId);
      showToast(`Folder "${name}" created`, 'success');

    } else if (m.type === 'rename-note') {
      const val = inputValue.trim();
      if (!val) return;
      const note = $notes.find(n => n.id === m.data.id);
      if (note) {
        await saveNote(note.id, val, note.content);
        showToast('Renamed', 'success');
      }

    } else if (m.type === 'rename-folder') {
      const val = inputValue.trim();
      if (!val) return;
      await renameFolder(m.data.id, val);
      showToast('Renamed', 'success');

    } else if (m.type === 'delete-note') {
      const wasActive = $activeNoteId === m.data.id;
      await deleteNote(m.data.id);
      if (wasActive) activeNoteId.set(null);
      showToast('Note deleted');

    } else if (m.type === 'delete-folder') {
      await deleteFolder(m.data.id, checked);
      if (!get(notes).find(n => n.id === $activeNoteId)) activeNoteId.set(null);
      showToast('Folder deleted');

    } else if (m.type === 'move-note') {
      const folderId = selectValue ? parseInt(selectValue) : null;
      await moveNote(m.data.id, folderId);
      if (folderId) openFolder(folderId);
      showToast('Note moved', 'success');
    }
  }

  function onKeydown(e) {
    if (e.key === 'Escape') { e.stopPropagation(); closeModal(); }
    if (e.key === 'Enter')  { e.preventDefault(); confirm(); }
  }

  // ── Derived display values ──────────────────────────
  $: dialogTitle = {
    'new-note':      'New Note',
    'new-folder':    'New Folder',
    'rename-note':   'Rename Note',
    'rename-folder': 'Rename Folder',
    'delete-note':   'Delete Note',
    'delete-folder': 'Delete Folder',
    'move-note':     'Move Note',
  }[modal?.type] ?? '';

  $: confirmLabel = {
    'new-note':      'Create',
    'new-folder':    'Create',
    'rename-note':   'Rename',
    'rename-folder': 'Rename',
    'delete-note':   'Delete',
    'delete-folder': 'Delete',
    'move-note':     'Move',
  }[modal?.type] ?? 'OK';

  $: isDanger = modal?.type === 'delete-note' || modal?.type === 'delete-folder';

  $: deleteNoteData   = modal?.type === 'delete-note'
    ? $notes.find(n => n.id === modal.data?.id) : null;
  $: deleteFolderData = modal?.type === 'delete-folder'
    ? $folders.find(f => f.id === modal.data?.id) : null;

  $: deleteFolderNoteCount = (() => {
    if (!deleteFolderData) return 0;
    function desc(id) {
      return $folders.filter(f => f.parentId === id).flatMap(c => [c.id, ...desc(c.id)]);
    }
    const allIds = [deleteFolderData.id, ...desc(deleteFolderData.id)];
    return $notes.filter(n => allIds.includes(n.folderId)).length;
  })();

  $: folderOptions = buildFolderOptions($folders);

  $: parentFolderName = modal?.type === 'new-folder' && modal?.data?.parentId
    ? ($folders.find(f => f.id === modal.data.parentId)?.name ?? 'folder')
    : null;
</script>

{#if modal}
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="overlay" transition:fade={{ duration: 100 }} on:click|self={closeModal}>
    <!-- Key on modal type+id so the dialog fully re-mounts for each new modal,
         guaranteeing fresh DOM nodes and reliable focus. -->
    {#key modal.type + (modal.data?.id ?? '') + (modal.data?.parentId ?? '')}
      <div class="dialog" transition:scale={{ start: 0.97, duration: 130 }}>
        <h3 class="dialog-title">{dialogTitle}</h3>

        <!-- ── New Note ── -->
        {#if modal.type === 'new-note'}
          <label class="field-label" for="modal-input">Title</label>
          <input
            id="modal-input"
            class="field"
            type="text"
            placeholder="Untitled"
            on:keydown={onKeydown}
            use:setupInput
            maxlength="200"
          />
          <label class="field-label" for="modal-select">Folder</label>
          <select id="modal-select" class="field" use:setupSelect>
            <option value="">— No folder (root) —</option>
            {#each folderOptions as opt}
              <option value={String(opt.id)}>{opt.label}</option>
            {/each}
          </select>

        <!-- ── New Folder ── -->
        {:else if modal.type === 'new-folder'}
          <label class="field-label" for="modal-input">Folder name</label>
          <input
            id="modal-input"
            class="field"
            type="text"
            placeholder="e.g. Projects"
            on:keydown={onKeydown}
            use:setupInput
            maxlength="100"
          />
          {#if parentFolderName}
            <p class="hint">Will be created inside <strong>{parentFolderName}</strong></p>
          {:else}
            <label class="field-label" for="modal-select">Inside folder</label>
            <select id="modal-select" class="field" use:setupSelect>
              <option value="">— Root —</option>
              {#each folderOptions as opt}
                <option value={String(opt.id)}>{opt.label}</option>
              {/each}
            </select>
          {/if}

        <!-- ── Rename ── -->
        {:else if modal.type === 'rename-note' || modal.type === 'rename-folder'}
          <label class="field-label" for="modal-input">New name</label>
          <input
            id="modal-input"
            class="field"
            type="text"
            on:keydown={onKeydown}
            use:setupInput
            maxlength="200"
          />

        <!-- ── Delete Note ── -->
        {:else if modal.type === 'delete-note'}
          <p class="body-text">
            Delete <strong>"{deleteNoteData?.title ?? ''}"</strong>?
            This cannot be undone.
          </p>

        <!-- ── Delete Folder ── -->
        {:else if modal.type === 'delete-folder'}
          <p class="body-text">Delete folder <strong>"{deleteFolderData?.name ?? ''}"</strong>?</p>
          {#if deleteFolderNoteCount > 0}
            <label class="checkbox-label">
              <input type="checkbox" bind:this={checkboxEl} />
              Also delete {deleteFolderNoteCount} note{deleteFolderNoteCount !== 1 ? 's' : ''} inside
            </label>
          {/if}

        <!-- ── Move Note ── -->
        {:else if modal.type === 'move-note'}
          <label class="field-label" for="modal-select">Move to folder</label>
          <select id="modal-select" class="field" use:setupSelect>
            <option value="">— Root (no folder) —</option>
            {#each folderOptions as opt}
              <option value={String(opt.id)}>{opt.label}</option>
            {/each}
          </select>
        {/if}

        <div class="actions">
          <button class="btn-cancel" on:click={closeModal}>Cancel</button>
          <button class="btn-confirm" class:danger={isDanger} on:click={confirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    {/key}
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(3px);
    z-index: 2000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }

  .dialog {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 24px;
    width: 100%;
    max-width: 380px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  }

  .dialog-title {
    font-size: 15px;
    font-weight: 700;
    color: var(--text);
    margin-bottom: 16px;
    letter-spacing: -0.2px;
  }

  .field-label {
    display: block;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-3);
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin-bottom: 5px;
  }

  .field {
    display: block;
    width: 100%;
    padding: 9px 12px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font-size: 14px;
    font-family: inherit;
    outline: none;
    margin-bottom: 14px;
    transition: border-color 0.15s;
    /* Ensure nothing can block interaction */
    pointer-events: all;
    user-select: text;
    -webkit-user-select: text;
  }
  .field:focus { border-color: var(--text-2); }
  .field::placeholder { color: var(--text-3); }
  select.field { cursor: pointer; }
  select.field option { background: var(--surface); color: var(--text); }

  .body-text {
    color: var(--text-2);
    font-size: 14px;
    margin-bottom: 16px;
    line-height: 1.6;
  }
  .body-text strong { color: var(--text); }

  .hint {
    font-size: 12px;
    color: var(--text-3);
    margin: -8px 0 14px;
    line-height: 1.5;
  }
  .hint strong { color: var(--text-2); }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--text-2);
    cursor: pointer;
    margin-bottom: 14px;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }

  .btn-cancel,
  .btn-confirm {
    padding: 8px 18px;
    border-radius: 7px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid transparent;
    font-family: inherit;
    transition: background 0.15s;
  }
  .btn-cancel {
    background: var(--surface-2);
    color: var(--text-2);
    border-color: var(--border);
  }
  .btn-cancel:hover { background: var(--border); color: var(--text); }
  .btn-confirm {
    background: var(--surface-2);
    color: var(--text);
    border-color: var(--text-3);
  }
  .btn-confirm:hover { background: var(--border); }
  .btn-confirm.danger { background: var(--danger); color: #fff; border-color: var(--danger); }
</style>
