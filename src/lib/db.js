import { notes, folders } from './stores.js';
import { get } from 'svelte/store';

// ── IndexedDB Wrapper ──────────────────────────────────
class DB {
  constructor() { this._ready = null; this._db = null; }

  open() {
    if (this._ready) return this._ready;
    this._ready = new Promise((resolve, reject) => {
      const req = indexedDB.open('BrowserNotes', 1);
      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('folders')) {
          db.createObjectStore('folders', { keyPath: 'id', autoIncrement: true })
            .createIndex('parentId', 'parentId');
        }
        if (!db.objectStoreNames.contains('notes')) {
          db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true })
            .createIndex('folderId', 'folderId');
        }
      };
      req.onsuccess = e => { this._db = e.target.result; resolve(); };
      req.onerror = e => reject(e.target.error);
    });
    return this._ready;
  }

  async getAll(store) {
    await this.open();
    return new Promise((res, rej) => {
      const req = this._db.transaction(store, 'readonly').objectStore(store).getAll();
      req.onsuccess = () => res(req.result);
      req.onerror = e => rej(e.target.error);
    });
  }

  async put(store, item) {
    await this.open();
    return new Promise((res, rej) => {
      const req = this._db.transaction(store, 'readwrite').objectStore(store).put(item);
      req.onsuccess = () => res(req.result);
      req.onerror = e => rej(e.target.error);
    });
  }

  async delete(store, id) {
    await this.open();
    return new Promise((res, rej) => {
      const req = this._db.transaction(store, 'readwrite').objectStore(store).delete(id);
      req.onsuccess = () => res();
      req.onerror = e => rej(e.target.error);
    });
  }
}

const db = new DB();

// Reset the singleton's cached connection — used by tests to get a fresh DB
export function _resetDB() {
  db._ready = null;
  db._db = null;
}

// ── Sync stores from DB ───────────────────────────────
export async function loadAll() {
  const [f, n] = await Promise.all([db.getAll('folders'), db.getAll('notes')]);
  folders.set(f);
  notes.set(n);
}

// ── Notes ─────────────────────────────────────────────
export async function createNote(title, folderId = null) {
  const now = Date.now();
  const id = await db.put('notes', { title: title || 'Untitled', content: '', folderId, createdAt: now, updatedAt: now });
  await loadAll();
  return id;
}

export async function saveNote(id, title, content) {
  const $notes = get(notes);
  const note = $notes.find(n => n.id === id);
  if (!note) return;
  const updated = { ...note, title, content, updatedAt: Date.now() };
  await db.put('notes', updated);
  notes.update(ns => ns.map(n => n.id === id ? updated : n));
}

export async function deleteNote(id) {
  await db.delete('notes', id);
  notes.update(ns => ns.filter(n => n.id !== id));
}

export async function moveNote(noteId, folderId) {
  const $notes = get(notes);
  const note = $notes.find(n => n.id === noteId);
  if (!note) return;
  const updated = { ...note, folderId, updatedAt: Date.now() };
  await db.put('notes', updated);
  notes.update(ns => ns.map(n => n.id === noteId ? updated : n));
}

// ── Folders ───────────────────────────────────────────
export async function createFolder(name, parentId = null) {
  const id = await db.put('folders', { name, parentId, createdAt: Date.now() });
  await loadAll();
  return id;
}

export async function renameFolder(id, name) {
  const $folders = get(folders);
  const folder = $folders.find(f => f.id === id);
  if (!folder) return;
  const updated = { ...folder, name };
  await db.put('folders', updated);
  folders.update(fs => fs.map(f => f.id === id ? updated : f));
}

export async function deleteFolder(id, deleteContents) {
  const $folders = get(folders);
  const $notes = get(notes);

  function descendants(pid) {
    const children = $folders.filter(f => f.parentId === pid);
    return children.flatMap(c => [c.id, ...descendants(c.id)]);
  }
  const allIds = [id, ...descendants(id)];

  for (const fid of allIds) {
    const folderNotes = $notes.filter(n => n.folderId === fid);
    for (const n of folderNotes) {
      if (deleteContents) {
        await db.delete('notes', n.id);
      } else {
        await db.put('notes', { ...n, folderId: null });
      }
    }
    await db.delete('folders', fid);
  }
  await loadAll();
}

// ── Welcome note ──────────────────────────────────────
export async function createWelcomeNote() {
  const content = `# Welcome to Notes ✦

Your notes are stored locally using **IndexedDB** — no account needed.

## Features

- **Markdown** with live preview and syntax highlighting
- **Folders** — organize notes into nested folder trees
- **Export** — download everything as a \`.zip\` file
- **Auto-save** — changes persist automatically
- **Split view** — write and preview side by side

---

## Formatting Examples

**Bold**, *italic*, ~~strikethrough~~, \`inline code\`

> Blockquotes look great for callouts and quotes.

### Code Blocks

\`\`\`javascript
const greet = name => \`Hello, \${name}!\`;
console.log(greet('world'));
\`\`\`

### Lists & Tasks

- Nested bullet
  - Sub-item

1. Ordered lists
2. Work too

- [x] Create a note
- [ ] Organize into folders
- [ ] Export as ZIP

### Tables

| Feature     | Status |
| ----------- | ------ |
| Markdown    | ✅     |
| Folders     | ✅     |
| ZIP Export  | ✅     |
| Auto-save   | ✅     |

---

*Right-click any note or folder in the sidebar for options.*
`;
  const id = await createNote('Welcome to Notes', null);
  await saveNote(id, 'Welcome to Notes', content);
}
