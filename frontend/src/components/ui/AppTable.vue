<script setup lang="ts" generic="T extends object">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink, type RouteLocationRaw } from "vue-router";
import { cn } from "@/utils/cn";
import AppBadge, { type BadgeTone } from "./AppBadge.vue";
import AppButton from "./AppButton.vue";
import AppIcon from "./AppIcon.vue";
import type { IconName } from "./icons";

/** `text` one line · `two-line` primary + muted secondary · `link` clickable primary · `number` right-aligned two-line · `badge` status badge. */
export type TableCellType = "text" | "two-line" | "link" | "number" | "badge";
export type SortDirection = "asc" | "desc";
export interface TableSort {
  key: string;
  direction: SortDirection;
}
/** Header sort look: `none` not sortable · `unsorted` sortable, idle · `asc` / `desc` active. */
export type TableHeadSort = "none" | "unsorted" | SortDirection;
export type TableStateKind = "loading" | "empty" | "no-results" | "error";

export interface AppTableColumn<Row extends object = Record<string, unknown>> {
  /** Row property shown by default; also the slot suffix (`#cell-<key>`, `#head-<key>`) and the sort key. */
  key: string;
  label: string;
  type?: TableCellType;
  /** Defaults to right for `number`, left otherwise. */
  align?: "left" | "right";
  sortable?: boolean;
  /** CSS width of the column, e.g. `"160px"` or `"20%"`. */
  width?: string;
  /** Cell value instead of `row[key]`. */
  value?: (row: Row) => unknown;
  /** Display text for the value. Default `String(value ?? "")`. */
  format?: (value: unknown, row: Row) => string;
  /** Muted second line for `two-line`, `link` and `number` cells. */
  secondary?: (row: Row) => string | undefined;
  /** Badge tone for `badge` cells. Default `success`. */
  tone?: (row: Row) => BadgeTone;
  /** `link` cells: router target; without it the cell emits `link-click`. */
  to?: (row: Row) => RouteLocationRaw;
}

const {
  columns,
  rows,
  rowKey = "id",
  compact = false,
  loading = false,
  error = false,
  filtered = false,
  selectable = false,
  groupBy,
  groupMeta,
  onRowClick,
} = defineProps<{
  columns: AppTableColumn<T>[];
  rows: T[];
  /** Property name or function giving each row a stable key (falls back to the index). */
  rowKey?: string | ((row: T) => string | number);
  /** 52px rows instead of 60px. */
  compact?: boolean;
  /** Skeleton rows instead of the body. */
  loading?: boolean;
  /** Error state with a Retry button (`@retry`). */
  error?: boolean;
  /** Filters/search are applied: an empty result shows "Nothing found" + Clear filters (`@reset-filters`). */
  filtered?: boolean;
  /** Clicking a row (or Enter / Space on it) sets `v-model:selected` to its key. */
  selectable?: boolean;
  /** Splits rows into collapsible groups (rows keep their order inside a group). */
  groupBy?: (row: T) => string;
  /** Muted text after a group title, e.g. "· 412 applications". */
  groupMeta?: (group: string, rows: T[]) => string;
  /** Declared as a prop so that listening to `@row-click` is what makes rows interactive. */
  onRowClick?: (row: T, index: number, event: Event) => void;
}>();

const emit = defineEmits<{
  /** A `link` cell without `to` was clicked. */
  "link-click": [row: T, key: string];
  retry: [];
  "reset-filters": [];
}>();

defineSlots<{
  /** Replaces a body cell's content; the `<td>` (height, padding, alignment) stays. */
  [cell: `cell-${string}`]: (props: { row: T; value: unknown; index: number }) => unknown;
  /** Replaces a header cell's label; the sort button and indicator stay. */
  [head: `head-${string}`]: (props: { column: AppTableColumn<T>; sort: TableHeadSort }) => unknown;
  /** Replaces the built-in loading / empty / no-results / error view. */
  state?: (props: { state: TableStateKind }) => unknown;
  /** Summary row (Figma Table row Total, node 125:548): pass the `<td>`s. */
  total?: () => unknown;
}>();

const sort = defineModel<TableSort | null>("sort", { default: null });
/** Key of the selected row (see `selectable`). */
const selected = defineModel<string | number | null>("selected", { default: null });

const { t } = useI18n();

const interactive = computed(() => selectable || Boolean(onRowClick));

const state = computed<TableStateKind | null>(() => {
  if (loading) return "loading";
  if (error) return "error";
  if (rows.length === 0) return filtered ? "no-results" : "empty";
  return null;
});

// --- Cells ---
const field = (row: T, key: string) => (row as Record<string, unknown>)[key];

function keyOf(row: T, index: number): string | number {
  if (typeof rowKey === "function") return rowKey(row);
  const k = field(row, rowKey);
  return typeof k === "string" || typeof k === "number" ? k : index;
}

const valueOf = (row: T, col: AppTableColumn<T>) => (col.value ? col.value(row) : field(row, col.key));
const textOf = (row: T, col: AppTableColumn<T>) => {
  const value = valueOf(row, col);
  return col.format ? col.format(value, row) : String(value ?? "");
};
const isRight = (col: AppTableColumn<T>) => (col.align ?? (col.type === "number" ? "right" : "left")) === "right";

// --- Sorting: emits only; the parent sorts or refetches. Cycle as in the kit: desc → asc → off. ---
function headSort(col: AppTableColumn<T>): TableHeadSort {
  if (!col.sortable) return "none";
  return sort.value?.key === col.key ? sort.value.direction : "unsorted";
}

function toggleSort(col: AppTableColumn<T>) {
  const current = headSort(col);
  sort.value =
    current === "unsorted"
      ? { key: col.key, direction: "desc" }
      : current === "desc"
        ? { key: col.key, direction: "asc" }
        : null;
}

const ariaSort = (dir: TableHeadSort) => (dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined);

// --- Rows / selection ---
function activate(row: T, index: number, event: Event) {
  if (selectable) selected.value = keyOf(row, index);
  onRowClick?.(row, index, event);
}

function onRowKeydown(row: T, index: number, e: KeyboardEvent) {
  // Only the row itself: Enter on a link or button inside it is theirs.
  if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
  e.preventDefault();
  activate(row, index, e);
}

// --- Groups (Figma Table row Group, node 125:547) ---
interface RowGroup {
  key: string | null;
  items: { row: T; index: number }[];
}

const groups = computed<RowGroup[]>(() => {
  const items = rows.map((row, index) => ({ row, index }));
  if (!groupBy) return [{ key: null, items }];
  const map = new Map<string, RowGroup["items"]>();
  for (const item of items) {
    const key = groupBy(item.row);
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return [...map].map(([key, list]) => ({ key, items: list }));
});

const collapsedGroups = ref(new Set<string>());
function toggleGroup(key: string) {
  const next = new Set(collapsedGroups.value);
  if (!next.delete(key)) next.add(key);
  collapsedGroups.value = next;
}

// --- Body states (Figma Table state, node 125:630) ---
const SKELETON_WIDTHS = [120, 200, 110, 120, 80];

interface StateView {
  icon: IconName;
  iconWrap: string;
  title: string;
  subtitle: string;
  action?: { label: string; icon: IconName; run: () => void };
}

const stateView = computed<StateView | null>(() => {
  switch (state.value) {
    case "empty":
      return {
        icon: "file",
        iconWrap: "bg-(--color-bg-muted) text-(--color-text-muted)",
        title: t("table.emptyTitle"),
        subtitle: t("table.emptySubtitle"),
      };
    case "no-results":
      return {
        icon: "search",
        iconWrap: "bg-(--color-bg-muted) text-(--color-text-muted)",
        title: t("table.noResultsTitle"),
        subtitle: t("table.noResultsSubtitle"),
        action: { label: t("table.resetFilters"), icon: "x", run: () => emit("reset-filters") },
      };
    case "error":
      return {
        icon: "alert",
        iconWrap: "bg-(--color-status-danger-soft) text-(--color-status-danger)",
        title: t("table.errorTitle"),
        subtitle: t("table.errorSubtitle"),
        action: { label: t("table.retry"), icon: "refresh", run: () => emit("retry") },
      };
    default:
      return null;
  }
});
</script>

<!--
  Data table matching Figma Table: head cell (node 125:460), cell (125:483), row (125:549),
  group row (125:547), total row (125:548) and body states (125:630).
  Rows are rendered in the given order: sorting only updates `v-model:sort`.
-->
<template>
  <div class="w-full overflow-x-auto rounded-lg border border-(--color-border-default)">
    <table class="w-full border-collapse" :aria-busy="loading || undefined">
      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            scope="col"
            :aria-sort="ariaSort(headSort(col))"
            :style="col.width ? { width: col.width } : undefined"
            :class="[
              'h-10 border-b border-(--color-border-default) bg-(--color-bg-table-head) px-2 font-medium',
              isRight(col) ? 'text-right' : 'text-left',
            ]"
          >
            <component
              :is="col.sortable ? 'button' : 'div'"
              :type="col.sortable ? 'button' : undefined"
              :class="[
                col.sortable ? 'inline-flex w-full cursor-pointer items-center gap-1 outline-none' : 'flex items-center gap-1',
                isRight(col) ? 'justify-end' : 'justify-start',
              ]"
              @click="col.sortable && toggleSort(col)"
            >
              <slot :name="`head-${col.key}`" :column="col" :sort="headSort(col)">
                <span
                  :class="[
                    'truncate text-caption-medium',
                    headSort(col) === 'asc' || headSort(col) === 'desc'
                      ? 'text-(--color-text-primary)'
                      : 'text-(--color-text-muted)',
                  ]"
                >
                  {{ col.label }}
                </span>
              </slot>
              <!-- Indicator sits before the label in right-aligned columns. -->
              <span
                v-if="headSort(col) === 'unsorted'"
                :class="[
                  'flex h-4 w-3 shrink-0 flex-col items-center justify-center text-(--color-text-muted)',
                  isRight(col) && 'order-first',
                ]"
              >
                <AppIcon name="chevron-up" :size="12" class="-mb-1.5" />
                <AppIcon name="chevron-down" :size="12" />
              </span>
              <span
                v-else-if="headSort(col) !== 'none'"
                :class="[
                  'flex h-4 w-3 shrink-0 items-center justify-center text-(--color-accent-default)',
                  isRight(col) && 'order-first',
                ]"
              >
                <AppIcon :name="headSort(col) === 'asc' ? 'chevron-up' : 'chevron-down'" :size="14" />
              </span>
            </component>
          </th>
        </tr>
      </thead>

      <tbody>
        <tr v-if="state">
          <td :colspan="columns.length" class="p-0">
            <slot name="state" :state="state">
              <div v-if="state === 'loading'" class="flex w-full flex-col bg-(--color-bg-surface) pb-6">
                <div
                  v-for="rowIdx in 5"
                  :key="rowIdx"
                  class="flex h-14 w-full items-center gap-6 border-b border-(--color-border-row) px-3"
                >
                  <div
                    v-for="(w, colIdx) in SKELETON_WIDTHS"
                    :key="colIdx"
                    :style="{ width: `${w}px` }"
                    class="h-2.5 max-w-full animate-pulse rounded-full bg-(--color-bg-muted)"
                  />
                </div>
              </div>
              <div
                v-else-if="stateView"
                class="flex h-70 w-full flex-col items-center justify-center gap-2.5 bg-(--color-bg-surface) p-6 text-center"
              >
                <div :class="['flex size-12 items-center justify-center rounded-full', stateView.iconWrap]">
                  <AppIcon :name="stateView.icon" :size="22" />
                </div>
                <p class="text-body-semibold text-(--color-text-primary)">{{ stateView.title }}</p>
                <p class="text-body-sm text-(--color-text-muted)">{{ stateView.subtitle }}</p>
                <AppButton
                  v-if="stateView.action"
                  variant="secondary"
                  size="sm"
                  :leading-icon="stateView.action.icon"
                  @click="stateView.action.run()"
                >
                  {{ stateView.action.label }}
                </AppButton>
              </div>
            </slot>
          </td>
        </tr>

        <template v-else>
          <template v-for="group in groups" :key="group.key ?? ''">
            <tr v-if="group.key !== null" class="h-9 border-b border-(--color-border-row) bg-(--color-bg-table-head)">
              <td :colspan="columns.length" class="px-3">
                <button
                  type="button"
                  :aria-expanded="!collapsedGroups.has(group.key)"
                  class="inline-flex cursor-pointer items-center gap-2 text-left outline-none"
                  @click="toggleGroup(group.key)"
                >
                  <AppIcon
                    :name="collapsedGroups.has(group.key) ? 'chevron-right' : 'chevron-down'"
                    :size="14"
                    class="text-(--color-text-muted)"
                  />
                  <span class="text-body-sm-semibold text-(--color-text-primary)">{{ group.key }}</span>
                  <span v-if="groupMeta" class="text-body-sm text-(--color-text-muted)">
                    {{ groupMeta(group.key, group.items.map((item) => item.row)) }}
                  </span>
                </button>
              </td>
            </tr>

            <template v-if="group.key === null || !collapsedGroups.has(group.key)">
              <tr
                v-for="{ row, index } in group.items"
                :key="keyOf(row, index)"
                :aria-selected="(selectable && selected === keyOf(row, index)) || undefined"
                :tabindex="interactive ? 0 : undefined"
                :class="
                  cn(
                    'border-b border-(--color-border-row) bg-(--color-bg-surface) transition-colors hover:bg-(--color-bg-hover) aria-selected:bg-(--color-bg-selected)',
                    interactive && 'cursor-pointer outline-none focus-visible:bg-(--color-bg-hover)',
                  )
                "
                @click="interactive && activate(row, index, $event)"
                @keydown="interactive && onRowKeydown(row, index, $event)"
              >
                <td
                  v-for="col in columns"
                  :key="col.key"
                  :class="[compact ? 'h-13' : 'h-15', 'px-2 align-middle', isRight(col) ? 'text-right' : 'text-left']"
                >
                  <slot :name="`cell-${col.key}`" :row="row" :value="valueOf(row, col)" :index="index">
                    <AppBadge v-if="col.type === 'badge'" :tone="col.tone?.(row) ?? 'success'">
                      {{ textOf(row, col) }}
                    </AppBadge>

                    <div v-else-if="col.type === 'link'" class="flex flex-col gap-0.5">
                      <RouterLink
                        v-if="col.to"
                        :to="col.to(row)"
                        :title="textOf(row, col)"
                        class="truncate text-left text-body-sm-medium text-(--color-text-primary) hover:text-(--color-accent-text) hover:underline"
                      >
                        {{ textOf(row, col) }}
                      </RouterLink>
                      <button
                        v-else
                        type="button"
                        :title="textOf(row, col)"
                        class="cursor-pointer truncate text-left text-body-sm-medium text-(--color-text-primary) hover:text-(--color-accent-text) hover:underline"
                        @click="emit('link-click', row, col.key)"
                      >
                        {{ textOf(row, col) }}
                      </button>
                      <span
                        v-if="col.secondary?.(row)"
                        :title="col.secondary(row)"
                        class="truncate text-caption text-(--color-text-muted)"
                      >
                        {{ col.secondary(row) }}
                      </span>
                    </div>

                    <div
                      v-else-if="col.type === 'two-line' || col.type === 'number'"
                      :class="[
                        'flex flex-col gap-0.5',
                        col.type === 'number' ? 'items-end text-right' : 'items-start',
                      ]"
                    >
                      <span
                        :title="textOf(row, col)"
                        class="max-w-full truncate text-body-sm-medium text-(--color-text-primary)"
                      >
                        {{ textOf(row, col) }}
                      </span>
                      <span
                        v-if="col.secondary?.(row)"
                        :title="col.secondary(row)"
                        class="max-w-full truncate text-caption text-(--color-text-muted)"
                      >
                        {{ col.secondary(row) }}
                      </span>
                    </div>

                    <span v-else :title="textOf(row, col)" class="block truncate text-body-sm text-(--color-text-primary)">
                      {{ textOf(row, col) }}
                    </span>
                  </slot>
                </td>
              </tr>
            </template>
          </template>
        </template>
      </tbody>

      <tfoot v-if="$slots.total && !state">
        <tr class="h-13 border-b border-(--color-border-row) bg-(--color-bg-subtle) font-semibold">
          <slot name="total" />
        </tr>
      </tfoot>
    </table>
  </div>
</template>
