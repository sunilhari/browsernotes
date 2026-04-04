import { describe, it, expect, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { get } from 'svelte/store';
import { notes, folders } from '../lib/stores.js';
import {
  loadAll, createNote, saveNote, deleteNote, moveNote,
  createFolder, renameFolder, deleteFolder, _resetDB,
} from '../lib/db.js';

// Give each test a completely fresh IndexedDB by swapping in a new IDBFactory
// and resetting the DB singleton's cached connection.
beforeEach(() => {
  notes.set([]);
  folders.set([]);
  globalThis.indexedDB = new IDBFactory();
  _resetDB();
});

// ── Notes CRUD ────────────────────────────────────────
describe('createNote', () => {
  it('creates a note and updates the store', async () => {
    const id = await createNote('My Note', null);
    expect(typeof id).toBe('number');
    const $notes = get(notes);
    expect($notes).toHaveLength(1);
    expect($notes[0]).toMatchObject({ title: 'My Note', folderId: null });
  });

  it('defaults title to Untitled when not provided', async () => {
    await createNote('', null);
    expect(get(notes)[0].title).toBe('Untitled');
  });

  it('associates note with a folder', async () => {
    const folderId = await createFolder('Work');
    const noteId = await createNote('Task', folderId);
    const note = get(notes).find(n => n.id === noteId);
    expect(note.folderId).toBe(folderId);
  });
});

describe('saveNote', () => {
  it('updates title and content', async () => {
    const id = await createNote('Original', null);
    await saveNote(id, 'Updated', 'new content');
    const note = get(notes).find(n => n.id === id);
    expect(note.title).toBe('Updated');
    expect(note.content).toBe('new content');
  });

  it('updates updatedAt timestamp', async () => {
    const id = await createNote('Note', null);
    const before = get(notes)[0].updatedAt;
    await new Promise(r => setTimeout(r, 5));
    await saveNote(id, 'Note', 'changed');
    const after = get(notes).find(n => n.id === id).updatedAt;
    expect(after).toBeGreaterThan(before);
  });
});

describe('deleteNote', () => {
  it('removes the note from the store', async () => {
    const id = await createNote('To Delete', null);
    expect(get(notes)).toHaveLength(1);
    await deleteNote(id);
    expect(get(notes)).toHaveLength(0);
  });

  it('only deletes the targeted note', async () => {
    const id1 = await createNote('Keep', null);
    const id2 = await createNote('Delete', null);
    await deleteNote(id2);
    const $notes = get(notes);
    expect($notes).toHaveLength(1);
    expect($notes[0].id).toBe(id1);
  });
});

describe('moveNote', () => {
  it('moves a note to a folder', async () => {
    const folderId = await createFolder('Archive');
    const noteId = await createNote('Note', null);
    await moveNote(noteId, folderId);
    expect(get(notes).find(n => n.id === noteId).folderId).toBe(folderId);
  });

  it('moves a note back to root (null)', async () => {
    const folderId = await createFolder('Archive');
    const noteId = await createNote('Note', folderId);
    await moveNote(noteId, null);
    expect(get(notes).find(n => n.id === noteId).folderId).toBeNull();
  });
});

// ── Folders CRUD ──────────────────────────────────────
describe('createFolder', () => {
  it('creates a root folder', async () => {
    const id = await createFolder('Projects');
    expect(typeof id).toBe('number');
    const $folders = get(folders);
    expect($folders).toHaveLength(1);
    expect($folders[0]).toMatchObject({ name: 'Projects', parentId: null });
  });

  it('creates a nested folder', async () => {
    const parentId = await createFolder('Work');
    const childId = await createFolder('2024', parentId);
    const child = get(folders).find(f => f.id === childId);
    expect(child.parentId).toBe(parentId);
  });
});

describe('renameFolder', () => {
  it('renames a folder', async () => {
    const id = await createFolder('Old Name');
    await renameFolder(id, 'New Name');
    expect(get(folders).find(f => f.id === id).name).toBe('New Name');
  });
});

describe('deleteFolder', () => {
  it('deletes an empty folder', async () => {
    const id = await createFolder('Empty');
    await deleteFolder(id, false);
    expect(get(folders)).toHaveLength(0);
  });

  it('moves notes to root when deleteContents is false', async () => {
    const folderId = await createFolder('Temp');
    const noteId  = await createNote('Note', folderId);
    await deleteFolder(folderId, false);
    const note = get(notes).find(n => n.id === noteId);
    expect(note).toBeDefined();
    expect(note.folderId).toBeNull();
  });

  it('deletes notes when deleteContents is true', async () => {
    const folderId = await createFolder('Temp');
    await createNote('Note', folderId);
    await deleteFolder(folderId, true);
    expect(get(notes)).toHaveLength(0);
    expect(get(folders)).toHaveLength(0);
  });

  it('recursively deletes subfolders and their notes', async () => {
    const parent = await createFolder('Parent');
    const child  = await createFolder('Child', parent);
    await createNote('Note in child', child);
    await deleteFolder(parent, true);
    expect(get(folders)).toHaveLength(0);
    expect(get(notes)).toHaveLength(0);
  });

  it('recursively moves notes from subfolders to root when deleteContents is false', async () => {
    const parent = await createFolder('Parent');
    const child  = await createFolder('Child', parent);
    const noteId = await createNote('Note', child);
    await deleteFolder(parent, false);
    expect(get(folders)).toHaveLength(0);
    expect(get(notes).find(n => n.id === noteId).folderId).toBeNull();
  });
});
