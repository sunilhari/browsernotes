<script>
  import { get } from 'svelte/store';
  import { activeNote, activeNoteId, notes, sidebarOpen, theme } from '../lib/stores.js';
  import { saveNote } from '../lib/db.js';
  import { renderMarkdown } from '../lib/markdown.js';
  import { wordCount } from '../lib/utils.js';
  import MarkdownToolbar from './MarkdownToolbar.svelte';
  import EmptyState from './EmptyState.svelte';

  // ── Local state ────────────────────────────────────
  let title   = '';
  let content = '';
  let preview = '';
  let editorEl;
  let saveTimer;
  let previewTimer;
  let saveStatus = '';

  // 'edit' = textarea visible, 'preview' = rendered HTML visible
  // Start in preview; clicking preview switches to edit.
  // After 1.5s of no typing, auto-switch back to preview.
  let mode = 'preview';

  // Font size (persisted)
  let fontSize = parseInt(localStorage.getItem('notes-font-size') || '15');
  $: localStorage.setItem('notes-font-size', String(fontSize));
  const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20, 22];

  // ── Note switching — only re-load when note ID changes ──
  let _loadedId = null;
  $: if ($activeNoteId !== _loadedId) {
    _loadedId = $activeNoteId;
    clearTimeout(saveTimer);
    clearTimeout(previewTimer);
    if ($activeNoteId === null) {
      title   = '';
      content = '';
      preview = '';
    } else {
      const note = get(notes).find(n => n.id === $activeNoteId);
      title   = note?.title   ?? '';
      content = note?.content ?? '';
      preview = renderMarkdown(content);
    }
    mode = 'preview';
    saveStatus = '';
  }

  // ── Highlight.js CSS (theme-aware) ──────────────────
  $: {
    const id = 'hljs-css';
    let link = document.getElementById(id);
    if (!link) {
      link = document.createElement('link');
      link.id = id; link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = $theme === 'dark'
      ? 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css'
      : 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
  }

  $: words = wordCount(content);
  $: chars  = content.length;

  // ── Input handler ────────────────────────────────────
  function onContentInput() {
    // Restart auto-preview timer — show rendered output after 1.2s of inactivity
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      preview = renderMarkdown(content);
      mode = 'preview';
    }, 1200);
    scheduleAutoSave();
  }

  function onTitleInput() {
    scheduleAutoSave();
  }

  // ── Switch to edit (click on preview) ───────────────
  function enterEdit() {
    clearTimeout(previewTimer);
    preview = renderMarkdown(content); // keep preview fresh for when we go back
    mode = 'edit';
    // Focus and place cursor at end
    setTimeout(() => editorEl?.focus(), 30);
  }

  // ── Auto-save ────────────────────────────────────────
  function scheduleAutoSave() {
    saveStatus = 'saving';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 1000);
  }

  async function doSave() {
    if (!$activeNoteId) return;
    await saveNote($activeNoteId, title.trim() || 'Untitled', content);
    saveStatus = 'saved';
    setTimeout(() => { saveStatus = ''; }, 1800);
  }

  // ── Keyboard shortcuts ───────────────────────────────
  function onKeydown(e) {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === 's') {
      e.preventDefault();
      clearTimeout(saveTimer);
      doSave();
      return;
    }
    if (e.key === 'Escape') {
      // Esc in editor → commit preview immediately
      clearTimeout(previewTimer);
      preview = renderMarkdown(content);
      mode = 'preview';
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = editorEl.selectionStart;
      const end = editorEl.selectionEnd;
      editorEl.value = editorEl.value.substring(0, s) + '  ' + editorEl.value.substring(end);
      editorEl.setSelectionRange(s + 2, s + 2);
      content = editorEl.value;
      onContentInput();
    }
  }

  function onTitleKeydown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (mode === 'preview') enterEdit();
      else editorEl?.focus();
    }
  }

  function changeFontSize(delta) {
    const idx = FONT_SIZES.indexOf(fontSize);
    const next = FONT_SIZES[Math.max(0, Math.min(FONT_SIZES.length - 1, idx + delta))];
    fontSize = next;
  }
</script>

<main class="editor-main">
  {#if !$activeNote}
    <EmptyState />
  {:else}
    <!-- Topbar -->
    <header class="topbar">
      <button
        class="icon-btn"
        title="Toggle sidebar"
        on:click={() => sidebarOpen.update(v => !v)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2"/>
          <line x1="9" y1="3" x2="9" y2="21"/>
        </svg>
      </button>

      <input
        class="title-input"
        type="text"
        placeholder="Untitled"
        bind:value={title}
        on:input={onTitleInput}
        on:keydown={onTitleKeydown}
        maxlength="200"
      />

      <div class="topbar-right">
        {#if saveStatus === 'saving'}
          <span class="save-indicator">saving…</span>
        {:else if saveStatus === 'saved'}
          <span class="save-indicator saved">saved</span>
        {/if}

        <!-- Font size control -->
        <div class="font-size-control">
          <button class="fs-btn" title="Decrease font size" on:click={() => changeFontSize(-1)} disabled={fontSize <= FONT_SIZES[0]}>A−</button>
          <span class="fs-label">{fontSize}px</span>
          <button class="fs-btn" title="Increase font size" on:click={() => changeFontSize(+1)} disabled={fontSize >= FONT_SIZES[FONT_SIZES.length-1]}>A+</button>
        </div>

        <!-- Mode pill -->
        <div class="mode-pill" class:editing={mode === 'edit'}>
          {mode === 'edit' ? 'Editing' : 'Preview'}
        </div>
      </div>
    </header>

    <!-- Markdown toolbar — only in edit mode -->
    {#if mode === 'edit'}
      <MarkdownToolbar bind:editorEl />
    {/if}

    <!-- Single-pane content area -->
    <div class="content-area">
      {#if mode === 'edit'}
        <!-- Raw markdown textarea -->
        <textarea
          class="md-textarea"
          style="font-size: {fontSize}px"
          bind:this={editorEl}
          bind:value={content}
          on:input={onContentInput}
          on:keydown={onKeydown}
          placeholder="Start writing… (Esc or pause to see preview)"
          spellcheck="true"
        ></textarea>
        <div class="edit-hint">Press <kbd>Esc</kbd> or pause typing to preview</div>
      {:else}
        <!-- Rendered preview — click to edit -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          class="md-preview"
          style="font-size: {fontSize}px"
          on:click={enterEdit}
          title="Click to edit"
        >
          {#if content.trim()}
            {@html preview}
          {:else}
            <p class="preview-placeholder">Click to start writing…</p>
          {/if}
          <div class="edit-overlay-hint">Click anywhere to edit</div>
        </div>
      {/if}
    </div>

    <!-- Status bar -->
    <footer class="statusbar">
      <span>{words} word{words !== 1 ? 's' : ''}</span>
      <span>{chars} char{chars !== 1 ? 's' : ''}</span>
      <span class="statusbar-mid">
        {mode === 'edit' ? '✎ Editing' : '◉ Preview'}
      </span>
      <span class="statusbar-right">Markdown · {fontSize}px</span>
    </footer>
  {/if}
</main>

<style>
  .editor-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background: var(--bg);
    min-width: 0;
  }

  /* ── Topbar ── */
  .topbar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 14px;
    height: 50px;
    border-bottom: 1px solid var(--border);
    background: var(--sidebar-bg);
    flex-shrink: 0;
  }

  .icon-btn {
    background: none;
    border: none;
    color: var(--text-3);
    padding: 5px;
    border-radius: 6px;
    cursor: pointer;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    transition: color 0.15s, background 0.15s;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }

  .title-input {
    flex: 1;
    background: none;
    border: none;
    outline: none;
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
    padding: 0 4px;
    min-width: 0;
    letter-spacing: -0.3px;
    font-family: inherit;
  }
  .title-input::placeholder { color: var(--text-3); font-weight: 400; }

  .topbar-right {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }

  .save-indicator {
    font-size: 11px;
    color: var(--text-3);
    letter-spacing: 0.2px;
  }
  .save-indicator.saved { color: var(--text-2); }

  /* ── Font size control ── */
  .font-size-control {
    display: flex;
    align-items: center;
    gap: 1px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 7px;
    padding: 2px;
  }
  .fs-btn {
    background: none;
    border: none;
    color: var(--text-3);
    padding: 3px 8px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 11px;
    font-weight: 700;
    font-family: inherit;
    transition: background 0.1s, color 0.1s;
    letter-spacing: -0.5px;
  }
  .fs-btn:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  .fs-btn:disabled { opacity: 0.3; cursor: default; }
  .fs-label {
    font-size: 11px;
    color: var(--text-3);
    padding: 0 4px;
    min-width: 30px;
    text-align: center;
    user-select: none;
  }

  /* ── Mode pill ── */
  .mode-pill {
    font-size: 11px;
    font-weight: 500;
    padding: 3px 10px;
    border-radius: 20px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-3);
    letter-spacing: 0.2px;
    transition: color 0.2s, border-color 0.2s;
    user-select: none;
  }
  .mode-pill.editing { color: var(--text); border-color: var(--text-3); }

  /* ── Content pane ── */
  .content-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
  }

  /* ── Textarea (edit mode) ── */
  .md-textarea {
    flex: 1;
    width: 100%;
    resize: none;
    border: none;
    outline: none;
    background: var(--bg);
    color: var(--text);
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    line-height: 1.85;
    padding: 32px 48px;
    tab-size: 2;
    overflow-y: auto;
    caret-color: var(--text);
  }
  .md-textarea::placeholder { color: var(--text-3); font-style: italic; }

  .edit-hint {
    position: absolute;
    bottom: 38px;
    right: 20px;
    font-size: 11px;
    color: var(--text-3);
    pointer-events: none;
    opacity: 0.7;
  }
  .edit-hint kbd {
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 3px;
    padding: 1px 5px;
    font-size: 10px;
    font-family: inherit;
  }

  /* ── Preview (rendered) ── */
  .md-preview {
    flex: 1;
    overflow-y: auto;
    padding: 32px 56px;
    cursor: text;
    position: relative;
    line-height: 1.8;
  }

  /* "Click to edit" hover hint */
  .edit-overlay-hint {
    position: fixed;
    bottom: 38px;
    right: 20px;
    font-size: 11px;
    color: var(--text-3);
    opacity: 0;
    transition: opacity 0.2s;
    pointer-events: none;
  }
  .md-preview:hover .edit-overlay-hint { opacity: 0.8; }

  .preview-placeholder {
    color: var(--text-3) !important;
    font-style: italic;
  }

  /* ── Markdown content ── */
  .md-preview :global(h1),
  .md-preview :global(h2),
  .md-preview :global(h3),
  .md-preview :global(h4) {
    color: var(--text);
    margin: 1.5em 0 0.5em;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: -0.4px;
  }
  .md-preview :global(h1) {
    font-size: 1.85em;
    border-bottom: 1px solid var(--border);
    padding-bottom: 0.35em;
    margin-top: 0.5em;
  }
  .md-preview :global(h2) { font-size: 1.4em; border-bottom: 1px solid var(--border); padding-bottom: 0.2em; }
  .md-preview :global(h3) { font-size: 1.15em; }
  .md-preview :global(p)  { margin: 0.75em 0; line-height: 1.8; color: var(--text); }
  .md-preview :global(a)  { color: var(--text); text-decoration: underline; text-underline-offset: 3px; }
  .md-preview :global(a:hover) { color: var(--text-2); }
  .md-preview :global(strong) { color: var(--text); font-weight: 700; }
  .md-preview :global(em) { color: var(--text-2); }
  .md-preview :global(del) { color: var(--text-3); }
  .md-preview :global(blockquote) {
    border-left: 2px solid var(--text-3);
    margin: 1em 0;
    padding: 4px 16px;
    color: var(--text-2);
  }
  .md-preview :global(ul),
  .md-preview :global(ol) { padding-left: 1.6em; margin: 0.75em 0; }
  .md-preview :global(li) { margin: 0.3em 0; line-height: 1.7; }
  .md-preview :global(code) {
    background: var(--surface-2);
    color: var(--text);
    padding: 2px 6px;
    border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.85em;
    border: 1px solid var(--border);
  }
  .md-preview :global(pre) {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    overflow-x: auto;
    margin: 1em 0;
  }
  .md-preview :global(pre code) {
    background: none;
    color: inherit;
    padding: 16px 20px;
    display: block;
    font-size: 0.85em;
    line-height: 1.65;
    border: none;
  }
  .md-preview :global(table) { width: 100%; border-collapse: collapse; margin: 1em 0; }
  .md-preview :global(th),
  .md-preview :global(td) { border: 1px solid var(--border); padding: 8px 14px; text-align: left; }
  .md-preview :global(th) { background: var(--surface); font-weight: 600; }
  .md-preview :global(tr:nth-child(even) td) { background: var(--sidebar-bg); }
  .md-preview :global(hr) { border: none; border-top: 1px solid var(--border); margin: 2em 0; }
  .md-preview :global(img) { max-width: 100%; border-radius: 6px; }
  .md-preview :global(.task-checkbox) { margin-right: 6px; accent-color: var(--text); }

  /* ── Status bar ── */
  .statusbar {
    height: 26px;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 20px;
    border-top: 1px solid var(--border);
    background: var(--sidebar-bg);
    color: var(--text-3);
    font-size: 11px;
    flex-shrink: 0;
    letter-spacing: 0.2px;
  }
  .statusbar-mid { margin-left: auto; }
  .statusbar-right { color: var(--text-3); }
</style>
