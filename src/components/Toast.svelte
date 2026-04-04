<script>
  import { fly } from 'svelte/transition';
  import { toastState } from '../lib/stores.js';
</script>

{#if $toastState}
  <div
    class="toast"
    class:success={$toastState.kind === 'success'}
    class:error={$toastState.kind === 'error'}
    transition:fly={{ y: 20, duration: 200 }}
  >
    {#if $toastState.kind === 'success'}
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
    {:else if $toastState.kind === 'error'}
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
    {/if}
    {$toastState.message}
  </div>
{/if}

<style>
  .toast {
    position: fixed;
    bottom: 22px;
    right: 22px;
    z-index: 3000;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 10px 16px;
    border-radius: 9px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--text-2);
    font-size: 13px;
    font-weight: 500;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
    pointer-events: none;
  }
  .toast.success { border-color: var(--success); color: var(--success); }
  .toast.error   { border-color: var(--danger);  color: var(--danger); }
</style>
