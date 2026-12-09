<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useDismissable } from "@/composables/useDismissable";
import AppIconButton from "./AppIconButton.vue";
import AppPageItem from "./AppPageItem.vue";
import AppSelect from "./AppSelect.vue";

const { total, pageSizeOptions = [10, 20, 50, 100] } = defineProps<{
  /** Total number of records. */
  total: number;
  /** Page-size selector options; empty hides the selector. */
  pageSizeOptions?: number[];
}>();

/** 1-based current page. Reset to 1 after a page-size change: the page may not exist at the new size. */
const page = defineModel<number>("page", { required: true });
const pageSize = defineModel<number>("pageSize", { default: 10 });

const { t } = useI18n();

/** A "…" slot: the pages it hides, and which side of the current page they are on. */
interface Gap {
  pages: number[];
  side: "left" | "right";
}

const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/**
 * First and last page always, the current one ±1, gaps as "…". Seven slots near either end
 * too (1 2 3 4 5 … 36), so the buttons do not jump while paging.
 */
function buildPageSlots(current: number, totalPages: number): (number | Gap)[] {
  const n = totalPages;
  const p = Math.min(Math.max(1, current), n);
  if (n <= 7) return range(1, n);
  if (p <= 4) return [...range(1, 5), { pages: range(6, n - 1), side: "right" }, n];
  if (p >= n - 3) return [1, { pages: range(2, n - 5), side: "left" }, ...range(n - 4, n)];
  return [1, { pages: range(2, p - 2), side: "left" }, p - 1, p, p + 1, { pages: range(p + 2, n - 1), side: "right" }, n];
}

// Registry-sized lists have 75 000+ pages: a gap lists the 50 nearest the current page, plus a "go to" box.
const GAP_LIST_LIMIT = 50;

const totalPages = computed(() => Math.max(1, Math.ceil(total / (pageSize.value || 1))));
const safePage = computed(() => Math.min(Math.max(1, page.value), totalPages.value));
const from = computed(() => (total === 0 ? 0 : (safePage.value - 1) * pageSize.value + 1));
const to = computed(() => Math.min(total, safePage.value * pageSize.value));
const pageSlots = computed(() => buildPageSlots(safePage.value, totalPages.value));
const sizeOptions = computed(() => pageSizeOptions.map((n) => ({ value: String(n), label: String(n) })));

function go(p: number) {
  if (p < 1 || p > totalPages.value || p === safePage.value) return;
  page.value = p;
}

function onSizeChange(val: unknown) {
  const size = Number(val);
  if (!val || !size || size === pageSize.value) return;
  pageSize.value = size;
  page.value = 1;
}

// --- Gap menu: at most one open at a time, identified by its side ---
const root = ref<HTMLElement | null>(null);
const openSide = ref<Gap["side"] | null>(null);
const jump = ref<string | number>("");
let listEl: HTMLElement | null = null;
let jumpEl: HTMLInputElement | null = null;
const setListEl = (el: unknown) => (listEl = el instanceof HTMLElement ? el : null);
const setJumpEl = (el: unknown) => (jumpEl = el instanceof HTMLInputElement ? el : null);

useDismissable(
  () => root.value?.querySelector<HTMLElement>("[data-gap-open]"),
  () => openSide.value !== null,
  () => (openSide.value = null),
);

function gapList({ pages, side }: Gap) {
  if (pages.length <= GAP_LIST_LIMIT) return pages;
  return side === "left" ? pages.slice(-GAP_LIST_LIMIT) : pages.slice(0, GAP_LIST_LIMIT);
}

async function toggleGap(side: Gap["side"]) {
  openSide.value = openSide.value === side ? null : side;
  jump.value = "";
  if (!openSide.value) return;
  await nextTick();
  // A left gap's nearest pages are at the end of its list: start it scrolled to the bottom.
  if (side === "left" && listEl) listEl.scrollTop = listEl.scrollHeight;
  jumpEl?.focus();
}

function goFromGap(p: number) {
  go(p);
  openSide.value = null;
}

function onJumpEnter() {
  const p = Number(jump.value);
  jump.value = "";
  if (Number.isInteger(p)) goFromGap(p);
}
</script>

<!-- Table pagination bar matching Figma Pagination (node 127:676). -->
<template>
  <div ref="root" class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-3">
      <div v-if="pageSizeOptions.length" class="w-19">
        <AppSelect
          size="sm"
          :clearable="false"
          :searchable="false"
          :options="sizeOptions"
          :model-value="String(pageSize)"
          @update:model-value="onSizeChange"
        />
      </div>
      <span class="text-body-sm text-(--color-text-muted)">
        {{ t("table.paginationRange", { from, to, total }) }}
      </span>
    </div>

    <div v-if="totalPages > 1" class="flex items-center gap-1">
      <AppIconButton
        icon="chevron-left"
        :size="34"
        :disabled="safePage <= 1"
        :label="t('a11y.prevPage')"
        @click="go(safePage - 1)"
      />

      <!-- Keyed by slot, not by page: the seven buttons stay in place and only their numbers change. -->
      <template v-for="(item, i) in pageSlots" :key="i">
        <AppPageItem v-if="typeof item === 'number'" :active="item === safePage" @click="go(item)">
          {{ item }}
        </AppPageItem>
        <div v-else class="relative" :data-gap-open="openSide === item.side || undefined">
          <AppPageItem
            :aria-label="t('a11y.hiddenPages', { from: item.pages[0], to: item.pages[item.pages.length - 1] })"
            aria-haspopup="menu"
            :aria-expanded="openSide === item.side"
            @click="toggleGap(item.side)"
          >
            …
          </AppPageItem>
          <!-- Opens upward: the bar usually sits at the bottom of a table. -->
          <div
            v-if="openSide === item.side"
            class="absolute bottom-full left-1/2 z-40 mb-1.5 flex w-28 -translate-x-1/2 flex-col gap-0.5 rounded-xl border border-(--color-border-default) bg-(--color-bg-surface) p-1.5 shadow-(--shadow-popover)"
          >
            <input
              v-if="item.pages.length > GAP_LIST_LIMIT"
              :ref="setJumpEl"
              v-model="jump"
              type="number"
              inputmode="numeric"
              :min="1"
              :max="totalPages"
              :placeholder="`1–${totalPages}`"
              :aria-label="t('a11y.goToPage')"
              class="h-8 w-full rounded-md border border-(--color-border-default) bg-(--color-bg-surface) px-2 text-center text-body-sm text-(--color-text-primary) outline-none placeholder:text-(--color-text-placeholder) focus:border-(--color-accent-default)"
              @keydown.enter="onJumpEnter"
            />
            <div :ref="setListEl" role="menu" class="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
              <button
                v-for="n in gapList(item)"
                :key="n"
                type="button"
                role="menuitem"
                class="flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-body-sm text-(--color-text-primary) outline-none hover:bg-(--color-bg-hover) focus-visible:bg-(--color-bg-hover)"
                @click="goFromGap(n)"
              >
                {{ n }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <AppIconButton
        icon="chevron-right"
        :size="34"
        :disabled="safePage >= totalPages"
        :label="t('a11y.nextPage')"
        @click="go(safePage + 1)"
      />
    </div>
  </div>
</template>
