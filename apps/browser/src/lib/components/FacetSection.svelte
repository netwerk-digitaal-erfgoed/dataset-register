<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ChevronRightOutline from 'flowbite-svelte-icons/ChevronRightOutline.svelte';
  import FacetHelper from './FacetHelper.svelte';

  let {
    title,
    explanation,
    open = false,
    active = false,
    children,
  }: {
    title: string;
    explanation?: string;
    /** Whether the facet starts unfolded. */
    open?: boolean;
    /** Whether a filter in this facet is active: unfolds the facet. */
    active?: boolean;
    children: Snippet;
  } = $props();

  let isOpen = $state(untrack(() => open));
  const isActive = $derived(active);
  // Unfold when a filter becomes active (also from the URL, e.g. on back), so
  // the filter narrowing the results stays visible. Never fold on our own:
  // clearing the last filter must not fold the facet under the user’s cursor.
  $effect(() => {
    if (isActive) isOpen = true;
  });
  const contentId = $props.id();
</script>

<div class="mb-4 border-b border-gray-200 dark:border-gray-700 pb-4">
  <h2
    class="relative text-base font-semibold text-gray-900 dark:text-gray-100 tracking-tight flex items-center"
  >
    <button
      type="button"
      class="flex items-center gap-1.5 text-left cursor-pointer rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      aria-expanded={isOpen}
      aria-controls={contentId}
      onclick={() => (isOpen = !isOpen)}
    >
      <ChevronRightOutline
        class="w-4 h-4 shrink-0 text-gray-500 dark:text-gray-400 transition-transform {isOpen
          ? 'rotate-90'
          : ''}"
        aria-hidden="true"
      />
      {title}
    </button>
    {#if explanation}
      <FacetHelper {explanation} />
    {/if}
  </h2>

  <div id={contentId} class="mt-3" hidden={!isOpen}>
    {@render children()}
  </div>
</div>
