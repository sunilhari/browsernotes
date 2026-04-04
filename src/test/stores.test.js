import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import {
  notes, folders, activeNoteId, activeNote, filteredNotes,
  openFolders, searchQuery, contextMenu, activeModal,
  showModal, closeModal, showContextMenu, hideContextMenu,
  openFolder, toggleFolder, showToast, toastState,
} from '../lib/stores.js';

function resetStores() {
  notes.set([]);
  folders.set([]);
  activeNoteId.set(null);
  searchQuery.set('');
  openFolders.set(new Set());
  contextMenu.set(null);
  activeModal.set(null);
  toastState.set(null);
}

beforeEach(resetStores);

// ── activeNote derived store ──────────────────────────
describe('activeNote', () => {
  it('returns null when no note is selected', () => {
    expect(get(activeNote)).toBeNull();
  });

  it('returns the matching note when activeNoteId is set', () => {
    notes.set([{ id: 1, title: 'Test', content: '', folderId: null }]);
    activeNoteId.set(1);
    expect(get(activeNote)).toMatchObject({ id: 1, title: 'Test' });
  });

  it('returns null when activeNoteId does not match any note', () => {
    notes.set([{ id: 1, title: 'Test', content: '', folderId: null }]);
    activeNoteId.set(99);
    expect(get(activeNote)).toBeNull();
  });
});

// ── filteredNotes derived store ───────────────────────
describe('filteredNotes', () => {
  beforeEach(() => {
    notes.set([
      { id: 1, title: 'Shopping list', content: 'milk eggs', folderId: null },
      { id: 2, title: 'Meeting notes', content: 'agenda items', folderId: null },
      { id: 3, title: 'Recipes', content: 'pasta sauce', folderId: null },
    ]);
  });

  it('returns all notes when search query is empty', () => {
    searchQuery.set('');
    expect(get(filteredNotes)).toHaveLength(3);
  });

  it('filters notes by title (case-insensitive)', () => {
    searchQuery.set('meeting');
    const result = get(filteredNotes);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });

  it('filters notes by content', () => {
    searchQuery.set('pasta');
    const result = get(filteredNotes);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(3);
  });

  it('returns empty array when nothing matches', () => {
    searchQuery.set('zzznomatch');
    expect(get(filteredNotes)).toHaveLength(0);
  });

  it('matches partial words', () => {
    searchQuery.set('list');
    expect(get(filteredNotes)).toHaveLength(1);
  });
});

// ── openFolder / toggleFolder ─────────────────────────
describe('openFolder / toggleFolder', () => {
  it('openFolder adds folder id to the set', () => {
    openFolder(42);
    expect(get(openFolders).has(42)).toBe(true);
  });

  it('toggleFolder opens a closed folder', () => {
    toggleFolder(5);
    expect(get(openFolders).has(5)).toBe(true);
  });

  it('toggleFolder closes an open folder', () => {
    openFolder(5);
    toggleFolder(5);
    expect(get(openFolders).has(5)).toBe(false);
  });

  it('opening the same folder twice keeps it open', () => {
    openFolder(5);
    openFolder(5);
    expect(get(openFolders).has(5)).toBe(true);
  });
});

// ── modal ─────────────────────────────────────────────
describe('modal', () => {
  it('showModal sets activeModal with type and data', () => {
    showModal('new-note', { folderId: 3 });
    expect(get(activeModal)).toEqual({ type: 'new-note', data: { folderId: 3 } });
  });

  it('showModal defaults data to empty object', () => {
    showModal('new-folder');
    expect(get(activeModal)).toEqual({ type: 'new-folder', data: {} });
  });

  it('closeModal sets activeModal to null', () => {
    showModal('new-note');
    closeModal();
    expect(get(activeModal)).toBeNull();
  });
});

// ── context menu ──────────────────────────────────────
describe('contextMenu', () => {
  it('showContextMenu sets position, type and id', () => {
    showContextMenu(100, 200, 'note', 7);
    expect(get(contextMenu)).toEqual({ x: 100, y: 200, type: 'note', id: 7 });
  });

  it('hideContextMenu sets contextMenu to null', () => {
    showContextMenu(0, 0, 'folder', 1);
    hideContextMenu();
    expect(get(contextMenu)).toBeNull();
  });
});

// ── toast ─────────────────────────────────────────────
describe('showToast', () => {
  it('sets toastState with message and kind', () => {
    showToast('Note saved', 'success');
    expect(get(toastState)).toEqual({ message: 'Note saved', kind: 'success' });
  });

  it('clears toastState after timeout', async () => {
    vi.useFakeTimers();
    showToast('Hello');
    expect(get(toastState)).not.toBeNull();
    vi.advanceTimersByTime(2700);
    expect(get(toastState)).toBeNull();
    vi.useRealTimers();
  });
});
