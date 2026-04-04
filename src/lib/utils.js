export function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatDate(ts) {
  const d = new Date(ts);
  const diff = Date.now() - ts;
  if (diff < 60_000)      return 'just now';
  if (diff < 3_600_000)   return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000)  return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function sanitize(name) {
  return (name || 'Untitled').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
}

export function wordCount(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

/** Insert/wrap text in a textarea and dispatch an input event. */
export function insertText(ta, before, after = '', placeholder = '') {
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const sel = ta.value.substring(start, end) || placeholder;
  const insert = before + sel + after;
  ta.value = ta.value.substring(0, start) + insert + ta.value.substring(end);
  const newStart = start + before.length;
  const newEnd = newStart + sel.length;
  ta.setSelectionRange(newStart, newEnd);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.focus();
}

/** Insert a line prefix (heading, list item, etc.) */
export function insertLinePrefix(ta, prefix) {
  const start = ta.selectionStart;
  const lineStart = ta.value.lastIndexOf('\n', start - 1) + 1;
  const current = ta.value.substring(lineStart, start);
  // Toggle: if line already starts with this prefix, remove it
  if (current.startsWith(prefix)) {
    ta.value = ta.value.substring(0, lineStart) + ta.value.substring(lineStart + prefix.length);
    ta.setSelectionRange(start - prefix.length, start - prefix.length);
  } else {
    ta.value = ta.value.substring(0, lineStart) + prefix + ta.value.substring(lineStart);
    ta.setSelectionRange(start + prefix.length, start + prefix.length);
  }
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.focus();
}
