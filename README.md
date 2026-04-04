# Penpad

A browser-based markdown notes app. No account, no server — everything stays in your browser via IndexedDB.

**Live:** https://penpad.vercel.app

## Features

- Markdown with live preview (click to edit, auto-previews after typing pauses)
- Nested folders to organize notes
- Full-text search
- Export all notes as a ZIP archive
- Adjustable editor font size
- Dark / light theme
- Auto-save with manual `Ctrl+S` / `Cmd+S`

## Tech

- [Svelte 4](https://svelte.dev) + [Vite](https://vitejs.dev)
- [marked](https://marked.js.org) for Markdown rendering
- [highlight.js](https://highlightjs.org) for code syntax highlighting
- [JSZip](https://stuk.github.io/jszip) for ZIP export
- IndexedDB for local storage

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploy

Deployed on [Vercel](https://vercel.com). To redeploy:

```bash
vercel deploy --prod --yes
```
