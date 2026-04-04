<script>
  import { showModal } from '../lib/stores.js';
</script>

<div class="empty">
  <div class="icon">
    <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  </div>
  <h2>No note selected</h2>
  <p>Pick a note from the sidebar, or create a new one.</p>
  <button class="cta" on:click={() => showModal('new-note', {})}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
    New Note
  </button>
</div>

<style>
  .empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--text-3);
    padding: 48px;
    text-align: center;
  }
  .icon { opacity: 0.25; margin-bottom: 4px; }
  h2 { font-size: 18px; font-weight: 600; color: var(--text-2); }
  p  { font-size: 13px; max-width: 260px; line-height: 1.6; }
  .cta {
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 9px 22px;
    background: var(--surface-2);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    transition: background 0.15s, border-color 0.15s;
  }
  .cta:hover { background: var(--border); border-color: var(--text-3); }
</style>
