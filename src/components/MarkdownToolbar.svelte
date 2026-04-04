<script>
  import { insertText, insertLinePrefix } from '../lib/utils.js';

  export let editorEl = null;

  const groups = [
    [
      { label: 'B', title: 'Bold (Ctrl+B)',   action: () => insertText(editorEl, '**', '**', 'bold text') },
      { label: 'I', title: 'Italic (Ctrl+I)', action: () => insertText(editorEl, '*', '*', 'italic') },
      { label: 'S', title: 'Strikethrough',   action: () => insertText(editorEl, '~~', '~~', 'strikethrough') },
      { label: '<>', title: 'Inline code',     action: () => insertText(editorEl, '`', '`', 'code') },
    ],
    [
      { label: 'H1', title: 'Heading 1', action: () => insertLinePrefix(editorEl, '# ') },
      { label: 'H2', title: 'Heading 2', action: () => insertLinePrefix(editorEl, '## ') },
      { label: 'H3', title: 'Heading 3', action: () => insertLinePrefix(editorEl, '### ') },
    ],
    [
      { label: '•', title: 'Bullet list',    action: () => insertLinePrefix(editorEl, '- ') },
      { label: '1.', title: 'Ordered list', action: () => insertLinePrefix(editorEl, '1. ') },
      { label: '☐', title: 'Task list',      action: () => insertLinePrefix(editorEl, '- [ ] ') },
    ],
    [
      { label: '❝', title: 'Blockquote', action: () => insertLinePrefix(editorEl, '> ') },
      { label: '{}', title: 'Code block', action: () => insertText(editorEl, '\n```\n', '\n```', 'code here') },
      { label: '—', title: 'Divider',    action: () => insertText(editorEl, '\n---\n', '', '') },
      { label: '⊞', title: 'Table',      action: () => insertText(editorEl, '\n| Col 1 | Col 2 |\n| --- | --- |\n| ', ' | Cell |\n', 'Cell') },
      { label: '🔗', title: 'Link',      action: () => insertText(editorEl, '[', '](url)', 'link text') },
    ],
  ];
</script>

<div class="toolbar">
  {#each groups as group, gi}
    {#if gi > 0}<div class="sep"></div>{/if}
    {#each group as btn}
      <button class="tb-btn" title={btn.title} on:click={btn.action}>{btn.label}</button>
    {/each}
  {/each}
</div>

<style>
  .toolbar {
    display: flex;
    align-items: center;
    gap: 1px;
    padding: 4px 16px;
    border-bottom: 1px solid var(--border);
    background: var(--sidebar-bg);
    flex-shrink: 0;
    overflow-x: auto;
  }
  .tb-btn {
    background: none;
    border: none;
    color: var(--text-3);
    padding: 3px 8px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 12px;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 600;
    line-height: 1.6;
    transition: background 0.1s, color 0.1s;
    white-space: nowrap;
  }
  .tb-btn:hover { background: var(--surface-2); color: var(--text); }
  .sep {
    width: 1px;
    height: 16px;
    background: var(--border);
    margin: 0 3px;
    flex-shrink: 0;
  }
</style>
