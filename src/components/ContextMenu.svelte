<script>
  import { fly } from 'svelte/transition';
  import { contextMenu, hideContextMenu, showModal, openFolder, folders, notes, activeNoteId } from '../lib/stores.js';
  import { deleteNote, deleteFolder } from '../lib/db.js';

  $: menu = $contextMenu;

  let menuEl;
  let adjustedX = 0;
  let adjustedY = 0;

  $: if (menu && menuEl) {
    const mw = menuEl.offsetWidth || 180;
    const mh = menuEl.offsetHeight || 200;
    adjustedX = Math.min(menu.x, window.innerWidth - mw - 10);
    adjustedY = Math.min(menu.y, window.innerHeight - mh - 10);
  } else if (menu) {
    adjustedX = menu.x;
    adjustedY = menu.y;
  }

  function close() { hideContextMenu(); }

  function rename() {
    const m = $contextMenu;
    close();
    if (m.type === 'note') {
      const note = $notes.find(n => n.id === m.id);
      if (note) showModal('rename-note', { id: m.id, current: note.title });
    } else {
      const folder = $folders.find(f => f.id === m.id);
      if (folder) showModal('rename-folder', { id: m.id, current: folder.name });
    }
  }

  function move() {
    const m = $contextMenu;
    close();
    showModal('move-note', { id: m.id });
  }

  function newNoteHere() {
    const m = $contextMenu;
    close();
    showModal('new-note', { folderId: m.id });
  }

  function newSubfolder() {
    const m = $contextMenu;
    close();
    showModal('new-folder', { parentId: m.id });
  }

  async function del() {
    const m = $contextMenu;
    close();
    if (m.type === 'note') {
      showModal('delete-note', { id: m.id });
    } else {
      showModal('delete-folder', { id: m.id });
    }
  }
</script>

{#if menu}
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    class="overlay"
    on:click={close}
    on:contextmenu|preventDefault={close}
  ></div>

  <nav
    class="ctx-menu"
    bind:this={menuEl}
    style="left:{adjustedX}px; top:{adjustedY}px"
    transition:fly={{ y: -4, duration: 100 }}
  >
    <button class="ctx-item" on:click={rename}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
      Rename
    </button>

    {#if menu.type === 'note'}
      <button class="ctx-item" on:click={move}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/></svg>
        Move to folder…
      </button>
    {/if}

    {#if menu.type === 'folder'}
      <button class="ctx-item" on:click={newNoteHere}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        New note here
      </button>
      <button class="ctx-item" on:click={newSubfolder}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
        New subfolder
      </button>
    {/if}

    <div class="sep"></div>

    <button class="ctx-item danger" on:click={del}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
      Delete
    </button>
  </nav>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 900;
  }

  .ctx-menu {
    position: fixed;
    z-index: 1000;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 5px;
    min-width: 174px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  }

  .ctx-item {
    display: flex;
    align-items: center;
    gap: 9px;
    width: 100%;
    padding: 7px 10px;
    border-radius: 7px;
    border: none;
    background: none;
    color: var(--text-2);
    font-size: 13px;
    cursor: pointer;
    text-align: left;
    transition: background 0.1s, color 0.1s;
  }
  .ctx-item:hover { background: var(--surface-2); color: var(--text); }
  .ctx-item.danger { color: var(--danger); }
  .ctx-item.danger:hover { background: rgba(255, 107, 107, 0.12); color: var(--danger); }

  .sep { height: 1px; background: var(--border); margin: 4px 0; }
</style>
