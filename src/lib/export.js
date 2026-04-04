import JSZip from 'jszip';
import { get } from 'svelte/store';
import { notes, folders } from './stores.js';
import { sanitize } from './utils.js';

export async function exportZip() {
  const $notes = get(notes);
  const $folders = get(folders);
  const zip = new JSZip();

  function folderPath(folderId) {
    if (!folderId) return '';
    const parts = [];
    let id = folderId;
    while (id) {
      const f = $folders.find(f => f.id === id);
      if (!f) break;
      parts.unshift(sanitize(f.name));
      id = f.parentId;
    }
    return parts.join('/');
  }

  // Track filenames per directory to avoid collisions
  const used = {};

  for (const note of $notes) {
    const dir = folderPath(note.folderId);
    const key = dir || '__root__';
    used[key] = used[key] || new Set();

    let base = sanitize(note.title);
    let name = base + '.md';
    let i = 1;
    while (used[key].has(name)) name = `${base}_${i++}.md`;
    used[key].add(name);

    const header =
      `---\ntitle: ${note.title}\ncreated: ${new Date(note.createdAt).toISOString()}\nupdated: ${new Date(note.updatedAt).toISOString()}\n---\n\n`;
    zip.file(dir ? `${dir}/${name}` : name, header + (note.content || ''));
  }

  // Empty folder stubs
  for (const folder of $folders) {
    const p = folderPath(folder.id) + '/.gitkeep';
    if (!zip.file(p)) zip.file(p, '');
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `notes-${new Date().toISOString().slice(0, 10)}.zip`,
  });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return $notes.length;
}
