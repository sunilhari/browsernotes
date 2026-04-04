<script>
  import { sidebarOpen, searchQuery, showModal, showToast, theme } from '../lib/stores.js';
  import { exportZip } from '../lib/export.js';
  import FolderTree from './FolderTree.svelte';

  let search = '';
  $: $searchQuery = search;

  async function handleExport() {
    const count = await exportZip();
    showToast(`Exported ${count} note${count !== 1 ? 's' : ''} as ZIP`, 'success');
  }

  function toggleTheme() {
    theme.update(t => t === 'dark' ? 'light' : 'dark');
  }

  // Sidebar resize
  let sidebarEl;
  let resizing = false;
  let startX = 0;
  let startW = 0;

  function onResizeStart(e) {
    resizing = true;
    startX = e.clientX;
    startW = sidebarEl.offsetWidth;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  function onResizeMove(e) {
    if (!resizing) return;
    const w = Math.max(180, Math.min(480, startW + e.clientX - startX));
    sidebarEl.style.width = w + 'px';
    sidebarEl.style.minWidth = w + 'px';
  }

  function onResizeEnd() {
    resizing = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }
</script>

<svelte:window on:mousemove={onResizeMove} on:mouseup={onResizeEnd} />

<!-- svelte-ignore a11y-no-static-element-interactions -->
<aside class="sidebar" class:closed={!$sidebarOpen} bind:this={sidebarEl}>
  <div class="header">
    <div class="brand">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
      </svg>
      <span class="brand-name">Notes</span>
    </div>

    <div class="header-actions">
      <button class="icon-btn" title="Toggle theme (T)" on:click={toggleTheme}>
        {#if $theme === 'dark'}
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        {:else}
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        {/if}
      </button>
    </div>
  </div>

  <div class="action-row">
    <button class="action-btn primary" on:click={() => showModal('new-note', {})}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
      New Note
    </button>
    <button class="action-btn" on:click={() => showModal('new-folder', {})}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
      Folder
    </button>
    <button class="action-btn" title="Export all notes as ZIP" on:click={handleExport}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      Export
    </button>
  </div>

  <div class="search-wrap">
    <svg class="search-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
    <input
      class="search-input"
      type="search"
      placeholder="Search notes…"
      bind:value={search}
    />
    {#if search}
      <button class="clear-btn" on:click={() => search = ''}>×</button>
    {/if}
  </div>

  <div class="tree-scroll">
    <FolderTree parentId={null} depth={0} />
  </div>

  <!-- Feedback footer -->
  <div class="sidebar-footer">
    <a
      class="feedback-link"
      href="https://github.com/sunilhari/browsernotes/issues/new"
      target="_blank"
      rel="noopener noreferrer"
      title="Report a bug or request a feature on GitHub"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      Report an issue
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-left:auto;opacity:0.5">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
        <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
      </svg>
    </a>
  </div>

  <!-- resize handle -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="resize-handle" on:mousedown={onResizeStart}></div>
</aside>

<style>
  .sidebar {
    width: var(--sidebar-w);
    min-width: var(--sidebar-w);
    background: var(--sidebar-bg);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    position: relative;
    flex-shrink: 0;
    transition: width 0.2s cubic-bezier(0.4, 0, 0.2, 1),
                min-width 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sidebar.closed { width: 0; min-width: 0; }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 12px 10px;
    flex-shrink: 0;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .brand-name {
    font-size: 15px;
    font-weight: 700;
    color: var(--text);
    letter-spacing: -0.2px;
  }

  .header-actions { display: flex; gap: 2px; }

  .icon-btn {
    background: none;
    border: none;
    color: var(--text-3);
    padding: 5px;
    border-radius: 6px;
    cursor: pointer;
    display: flex;
    align-items: center;
    transition: color 0.15s, background 0.15s;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }

  .action-row {
    display: flex;
    gap: 4px;
    padding: 0 10px 8px;
    flex-shrink: 0;
  }

  .action-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 6px 6px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-2);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
    white-space: nowrap;
  }
  .action-btn:hover { background: var(--surface-2); color: var(--text); border-color: var(--accent); }
  .action-btn.primary { background: var(--accent-soft); color: var(--text); border-color: var(--border); }
  .action-btn.primary:hover { background: var(--surface-2); color: var(--text); border-color: var(--text-3); }

  .search-wrap {
    position: relative;
    margin: 0 10px 8px;
    flex-shrink: 0;
  }
  .search-icon {
    position: absolute;
    left: 9px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--text-3);
    pointer-events: none;
  }
  .search-input {
    width: 100%;
    padding: 7px 28px 7px 30px;
    border-radius: 7px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 13px;
    outline: none;
    transition: border-color 0.15s;
  }
  .search-input:focus { border-color: var(--accent); }
  .search-input::placeholder { color: var(--text-3); }
  .clear-btn {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: var(--text-3);
    font-size: 16px;
    cursor: pointer;
    padding: 0 2px;
    line-height: 1;
  }
  .clear-btn:hover { color: var(--text); }

  .tree-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 2px 6px 16px;
  }

  .resize-handle {
    position: absolute;
    right: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    cursor: col-resize;
    z-index: 10;
  }
  .resize-handle:hover,
  .resize-handle:active { background: var(--accent); opacity: 0.5; }

  .sidebar-footer {
    padding: 6px 10px 10px;
    border-top: 1px solid var(--border);
    flex-shrink: 0;
  }

  .feedback-link {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 7px 8px;
    border-radius: 7px;
    color: var(--text-3);
    font-size: 12px;
    text-decoration: none;
    transition: background 0.15s, color 0.15s;
  }
  .feedback-link:hover { background: var(--surface); color: var(--text-2); }
</style>
