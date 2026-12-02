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

  let isOpen = $state(untrack(() => open || active));
  // The content is clipped only while folded or folding: once open it may
  // overflow, as the size histogram’s tooltips do at the sidebar’s edge.
  let isFolding = $state(false);
  let foldingTimer: ReturnType<typeof setTimeout> | undefined;
  const isActive = $derived(active);
  // Unfold when a filter becomes active (also from the URL, e.g. on back), so
  // the filter narrowing the results stays visible. Never fold on our own:
  // clearing the last filter must not fold the facet under the user’s cursor.
  $effect(() => {
    if (isActive) setOpen(true);
  });
  $effect(() => () => clearTimeout(foldingTimer));

  function setOpen(next: boolean) {
    if (next === untrack(() => isOpen)) return;
    isOpen = next;
    // A timer rather than transitionend, which never fires when no transition
    // runs (reduced motion, a hidden panel, an interrupted fold). It outlasts
    // the 150 ms transition below.
    isFolding = true;
    clearTimeout(foldingTimer);
    foldingTimer = setTimeout(() => (isFolding = false), 200);
  }
  const contentId = $props.id();
</script>

<div class="mb-6">
  <h2
    class="relative text-base font-semibold text-gray-900 dark:text-gray-100 tracking-tight flex items-center"
  >
    <button
      type="button"
      class="flex items-center gap-1.5 text-left cursor-pointer rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      aria-expanded={isOpen}
      aria-controls={contentId}
      onclick={() => setOpen(!isOpen)}
    >
      <ChevronRightOutline
        class="w-4 h-4 shrink-0 text-gray-500 dark:text-gray-400 transition-transform duration-150 motion-reduce:transition-none {isOpen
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

  <!-- Folds by animating the grid row from 0fr to 1fr: a height transition
       without measuring the content, which stays mounted (and inert while
       folded) so a facet’s search text and slider keep their state. -->
  <div
    id={contentId}
    class="grid transition-[grid-template-rows] duration-150 ease-out motion-reduce:transition-none {isOpen
      ? 'grid-rows-[1fr]'
      : 'grid-rows-[0fr]'}"
    inert={!isOpen}
  >
    <div class="min-h-0 {isOpen && !isFolding ? '' : 'overflow-hidden'}">
      <div class="pt-3">
        {@render children()}
      </div>
    </div>
  </div>
</div>
