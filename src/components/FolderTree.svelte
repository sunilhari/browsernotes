<script>
  import { slide } from 'svelte/transition';
  import {
    folders, filteredNotes, activeNoteId, openFolders,
    toggleFolder, openFolder, showContextMenu, showModal
  } from '../lib/stores.js';
  import { formatDate } from '../lib/utils.js';
  import { saveNote } from '../lib/db.js';

  export let parentId = null;
  export let depth = 0;

  $: childFolders = $folders
    .filter(f => f.parentId === parentId)
    .sort((a, b) => a.name.localeCompare(b.name));

  $: childNotes = $filteredNotes
    .filter(n => n.folderId === parentId)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  function selectNote(id) {
    activeNoteId.set(id);
  }

  function onFolderCtx(e, id) {
    e.preventDefault();
    // Open folder so user sees context
    showContextMenu(e.clientX, e.clientY, 'folder', id);
  }

  function onNoteCtx(e, id) {
    e.preventDefault();
    showContextMenu(e.clientX, e.clientY, 'note', id);
  }

  function noteCountInFolder(folderId) {
    const childFolderIds = getAllDescendants(folderId);
    return $filteredNotes.filter(n => n.folderId === folderId || childFolderIds.includes(n.folderId)).length;
  }

  function getAllDescendants(fid) {
    const children = $folders.filter(f => f.parentId === fid);
    return children.flatMap(c => [c.id, ...getAllDescendants(c.id)]);
  }
</script>

{#each childFolders as folder (folder.id)}
  {@const isOpen = $openFolders.has(folder.id)}
  {@const count = noteCountInFolder(folder.id)}
  <div class="folder-item">
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class="folder-header"
      class:open={isOpen}
      style="padding-left: {8 + depth * 14}px"
      on:click={() => toggleFolder(folder.id)}
      on:contextmenu={e => onFolderCtx(e, folder.id)}
    >
      <span class="arrow" class:rotated={isOpen}>
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3,2 7,5 3,8"/>
        </svg>
      </span>
      <span class="folder-icon">
        {#if isOpen}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--surface-2)" stroke="var(--text-2)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
        {:else}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
        {/if}

      </span>
      <span class="folder-name">{folder.name}</span>
      {#if count > 0}
        <span class="badge">{count}</span>
      {/if}
    </div>

    {#if isOpen}
      <div transition:slide={{ duration: 120 }}>
        <svelte:self parentId={folder.id} depth={depth + 1} />
      </div>
    {/if}
  </div>
{/each}

{#each childNotes as note (note.id)}
  {@const active = note.id === $activeNoteId}
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    class="note-item"
    class:active
    style="padding-left: {10 + depth * 14}px"
    on:click={() => selectNote(note.id)}
    on:contextmenu={e => onNoteCtx(e, note.id)}
  >
    <span class="note-icon">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
    </span>
    <span class="note-name">{note.title}</span>
    <span class="note-date">{formatDate(note.updatedAt)}</span>
  </div>
{/each}

{#if childFolders.length === 0 && childNotes.length === 0 && depth === 0}
  <div class="empty-tree">
    <p>No notes yet</p>
    <button on:click={() => showModal('new-note', {})}>Create one →</button>
  </div>
{/if}

<style>
  .folder-item { user-select: none; }

  .folder-header {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 8px;
    border-radius: 7px;
    cursor: pointer;
    color: var(--text-2);
    font-size: 13px;
    font-weight: 500;
    transition: background 0.1s, color 0.1s;
  }
  .folder-header:hover { background: var(--surface); color: var(--text); }
  .folder-header.open { color: var(--text); }

  .arrow {
    width: 12px;
    height: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--text-3);
    transition: transform 0.15s;
  }
  .arrow.rotated { transform: rotate(90deg); }

  .folder-icon { flex-shrink: 0; display: flex; align-items: center; }
  .folder-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }

  .badge {
    font-size: 10px;
    color: var(--text-3);
    background: var(--surface);
    padding: 1px 5px;
    border-radius: 10px;
    flex-shrink: 0;
    font-weight: 500;
  }

  .note-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 8px;
    border-radius: 7px;
    cursor: pointer;
    color: var(--text-2);
    font-size: 13px;
    transition: background 0.1s, color 0.1s;
    user-select: none;
  }
  .note-item:hover { background: var(--surface); color: var(--text); }
  .note-item.active {
    background: var(--surface-2);
    color: var(--text);
  }
  .note-item.active .note-icon { color: var(--text-2); }
  .note-icon { flex-shrink: 0; color: var(--text-3); display: flex; align-items: center; }
  .note-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .note-date { font-size: 10px; color: var(--text-3); flex-shrink: 0; }
  .note-item.active .note-date { color: var(--text-3); }

  .empty-tree {
    padding: 24px 12px;
    text-align: center;
    color: var(--text-3);
    font-size: 13px;
  }
  .empty-tree button {
    margin-top: 8px;
    background: none;
    border: none;
    color: var(--text-2);
    cursor: pointer;
    font-size: 13px;
    padding: 4px;
  }
  .empty-tree button:hover { text-decoration: underline; }
</style>
