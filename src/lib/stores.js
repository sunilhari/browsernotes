import { writable, derived, get } from 'svelte/store';

export const folders     = writable([]);
export const notes       = writable([]);
export const activeNoteId = writable(null);
// view store kept for potential future use
export const view        = writable('preview');
function readStorage(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export const theme       = writable(readStorage('notes-theme') || 'dark');
export const sidebarOpen = writable(true);
export const openFolders = writable(new Set());
export const searchQuery = writable('');

// Global UI state
export const contextMenu = writable(null); // null | { x, y, type, id }
export const activeModal = writable(null); // null | { type, data }
export const toastState  = writable(null); // null | { message, kind }

// ── Derived ──────────────────────────────────────────
export const activeNote = derived(
  [notes, activeNoteId],
  ([$notes, $id]) => $notes.find(n => n.id === $id) ?? null,
);

export const filteredNotes = derived(
  [notes, searchQuery],
  ([$notes, $q]) => {
    if (!$q) return $notes;
    const q = $q.toLowerCase();
    return $notes.filter(n =>
      n.title.toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q),
    );
  },
);

// ── Helpers ───────────────────────────────────────────
export function openFolder(id) {
  openFolders.update(s => { const n = new Set(s); n.add(id); return n; });
}

export function toggleFolder(id) {
  openFolders.update(s => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });
}

let toastTimer;
export function showToast(message, kind = '') {
  clearTimeout(toastTimer);
  toastState.set({ message, kind });
  toastTimer = setTimeout(() => toastState.set(null), 2600);
}

export function showModal(type, data = {}) {
  activeModal.set({ type, data });
}

export function closeModal() {
  activeModal.set(null);
}

export function showContextMenu(x, y, type, id) {
  contextMenu.set({ x, y, type, id });
}

export function hideContextMenu() {
  contextMenu.set(null);
}
