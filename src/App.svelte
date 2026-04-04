<script>
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { loadAll, createWelcomeNote } from './lib/db.js';
  import { notes, folders, theme, activeNoteId } from './lib/stores.js';
  import Sidebar from './components/Sidebar.svelte';
  import Editor from './components/Editor.svelte';
  import ContextMenu from './components/ContextMenu.svelte';
  import Modal from './components/Modal.svelte';
  import Toast from './components/Toast.svelte';

  $: document.documentElement.setAttribute('data-theme', $theme);
  $: localStorage.setItem('notes-theme', $theme);

  onMount(async () => {
    await loadAll();
    const $notes = get(notes);

    const hasVisited = localStorage.getItem('notes-initialized');
    if (!hasVisited && $notes.length === 0) {
      // Genuine first visit — show welcome note
      localStorage.setItem('notes-initialized', '1');
      await createWelcomeNote();
      const created = get(notes);
      if (created.length > 0) activeNoteId.set(created[0].id);
    } else {
      // Return to most recently updated note (may be none if user deleted all)
      const latest = [...$notes].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (latest) activeNoteId.set(latest.id);
    }
  });
</script>

<div class="app">
  <Sidebar />
  <Editor />
</div>

<ContextMenu />
<Modal />
<Toast />

<style>
  .app {
    display: flex;
    height: 100%;
    background: var(--bg);
    color: var(--text);
  }
</style>
