<template>
  <div class="spreadsheet-grid">
    <div class="sheet-toolbar">
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:table-row-plus-after"
        :aria-label="$t('spreadsheets.add_row')"
        :title="$t('spreadsheets.add_row')"
        @click="addRow"
      />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:table-column-plus-after"
        :aria-label="$t('spreadsheets.add_column')"
        :title="$t('spreadsheets.add_column')"
        @click="addColumn"
      />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:table-row-remove"
        :aria-label="$t('spreadsheets.delete_row')"
        :title="$t('spreadsheets.delete_row')"
        :disabled="rows <= 1"
        @click="deleteRow"
      />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:table-column-remove"
        :aria-label="$t('spreadsheets.delete_column')"
        :title="$t('spreadsheets.delete_column')"
        :disabled="columns <= 1"
        @click="deleteColumn"
      />
      <span class="sheet-toolbar-divider" />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:undo"
        :aria-label="$t('spreadsheets.undo')"
        :title="$t('spreadsheets.undo')"
        :disabled="undoStack.length === 0"
        @click="undo"
      />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        icon="i-mdi:redo"
        :aria-label="$t('spreadsheets.redo')"
        :title="$t('spreadsheets.redo')"
        :disabled="redoStack.length === 0"
        @click="redo"
      />
      <span class="flex-1" />
      <UButton
        variant="ghost"
        color="neutral"
        class="sheet-tool-button"
        :class="{ 'is-active': showMarkdown }"
        icon="i-ri:markdown-fill"
        :aria-label="$t('spreadsheets.markdown')"
        :title="$t('spreadsheets.markdown')"
        @click="showMarkdown = !showMarkdown"
      />
    </div>

    <div class="sheet-formula">
      <span class="sheet-ref">{{ activeCellLabel }}</span>
      <span class="sheet-fx">fx</span>
      <input
        v-model="formulaDraft"
        class="sheet-formula-input"
        :aria-label="$t('spreadsheets.formula')"
        spellcheck="false"
        autocomplete="off"
        @keydown.enter.prevent="commitFormula"
        @keydown.esc.prevent="cancelFormula"
        @blur="commitFormula"
      >
    </div>

    <section
      v-if="showMarkdown"
      class="sheet-markdown"
    >
      <header class="sheet-markdown-header">
        <span>{{ $t("spreadsheets.markdown_description") }}</span>
        <UButton
          variant="ghost"
          color="neutral"
          class="sheet-tool-button"
          icon="i-mdi:content-copy"
          :aria-label="$t('spreadsheets.copy_markdown')"
          :title="$t('spreadsheets.copy_markdown')"
          @click="copyMarkdown"
        />
      </header>
      <pre class="sheet-markdown-body">{{ markdown }}</pre>
    </section>

    <div
      ref="gridRef"
      class="sheet-scroll"
      tabindex="0"
      role="grid"
      :aria-label="$t('spreadsheets.title')"
      @keydown="onKeyDown"
      @paste="onPaste"
    >
      <table class="sheet-table">
        <colgroup>
          <col class="sheet-col-corner">
          <col
            v-for="column in columnLabels"
            :key="column"
            class="sheet-col-cell"
          >
        </colgroup>
        <thead>
          <tr>
            <th
              class="sheet-corner"
              scope="col"
            />
            <th
              v-for="(column, index) in columnLabels"
              :key="column"
              class="sheet-col-header"
              :class="{ 'is-active': index === active.col }"
              scope="col"
            >
              {{ column }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, rowIndex) in grid"
            :key="rowIndex"
          >
            <th
              class="sheet-row-header"
              :class="{ 'is-active': rowIndex === active.row }"
              scope="row"
            >
              {{ rowIndex + 1 }}
            </th>
            <td
              v-for="(raw, colIndex) in row"
              :key="colIndex"
              class="sheet-cell"
              :class="{
                'is-active': active.row === rowIndex && active.col === colIndex,
                'is-number': isNumericCell(rowIndex, colIndex),
              }"
              :data-cell="cellLabel(rowIndex, colIndex)"
              :title="raw.startsWith('=') ? raw : undefined"
              role="gridcell"
              @click="selectCell(rowIndex, colIndex)"
              @dblclick="startEdit()"
            >
              <input
                v-if="isEditingCell(rowIndex, colIndex)"
                :ref="setEditInput"
                v-model="editValue"
                class="sheet-cell-input"
                spellcheck="false"
                autocomplete="off"
                @click.stop
                @input="formulaDraft = editValue"
                @keydown.enter.stop.prevent="commitEdit('down')"
                @keydown.tab.stop.prevent="commitEdit('right')"
                @keydown.esc.stop.prevent="cancelEdit"
                @blur="commitEdit()"
              >
              <span
                v-else
                class="sheet-cell-value"
              >{{ displayGrid[rowIndex]?.[colIndex] }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="sheet-status">
      <span class="sheet-status-ref">{{ activeCellLabel }}</span>
      <span>{{ rows }} × {{ columns }}</span>
      <span v-if="formulaCount > 0">{{ $t("spreadsheets.formula_count", { count: formulaCount }) }}</span>
      <span class="flex-1" />
      <span>{{ $t("spreadsheets.markdown_table") }}</span>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import type { ComponentPublicInstance } from 'vue'
import { evaluateGrid } from '~/utils/spreadsheetFormula'
import {
  cellLabel,
  columnLabel,
  countFormulas,
  createEmptyGrid,
  parseMarkdownTable,
  serializeMarkdownTable,
  type SpreadsheetGrid,
} from '~/utils/spreadsheetTable'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const MAX_HISTORY = 50

const gridRef = ref<HTMLElement>()
const grid = ref<SpreadsheetGrid>(createEmptyGrid())
const active = reactive({ row: 0, col: 0 })
const isEditing = ref(false)
const editValue = ref('')
const editInput = ref<HTMLInputElement | null>(null)
const formulaDraft = ref('')
const showMarkdown = ref(false)
const undoStack = ref<SpreadsheetGrid[]>([])
const redoStack = ref<SpreadsheetGrid[]>([])

let lastMarkdown = ''

const rows = computed(() => grid.value.length)
const columns = computed(() => grid.value[0]?.length ?? 0)
const columnLabels = computed(() =>
  Array.from({ length: columns.value }, (_, index) => columnLabel(index)),
)
const activeCellLabel = computed(() => cellLabel(active.row, active.col))
const currentRaw = computed(() => grid.value[active.row]?.[active.col] ?? '')
const displayGrid = computed(() => evaluateGrid(grid.value))
const markdown = computed(() => serializeMarkdownTable(grid.value))
const formulaCount = computed(() => countFormulas(grid.value))

const snapshot = (): SpreadsheetGrid => grid.value.map(row => [...row])

const load = (value: string) => {
  if (value === lastMarkdown) return

  const parsed = parseMarkdownTable(value)
  grid.value = parsed ?? createEmptyGrid()
  active.row = Math.min(active.row, grid.value.length - 1)
  active.col = Math.min(active.col, columns.value - 1)
  formulaDraft.value = currentRaw.value
  lastMarkdown = value
}

watch(() => props.modelValue, load, { immediate: true })

const emitChange = () => {
  lastMarkdown = markdown.value
  emit('update:modelValue', lastMarkdown)
  formulaDraft.value = currentRaw.value
  void nextTick(scrollActiveIntoView)
}

const pushHistory = () => {
  undoStack.value = [...undoStack.value, snapshot()].slice(-MAX_HISTORY)
  redoStack.value = []
}

const setCell = (row: number, col: number, value: string, record = true) => {
  if ((grid.value[row]?.[col] ?? '') === value) return

  if (record) pushHistory()
  grid.value[row]![col] = value
  emitChange()
}

const clearCell = () => setCell(active.row, active.col, '')

const isNumericCell = (row: number, col: number) => {
  const value = displayGrid.value[row]?.[col] ?? ''
  return value !== '' && !Number.isNaN(Number(value))
}

const isEditingCell = (row: number, col: number) =>
  isEditing.value && active.row === row && active.col === col

const setEditInput = (element: Element | ComponentPublicInstance | null) => {
  editInput.value = element instanceof HTMLInputElement ? element : null
}

const scrollActiveIntoView = () => {
  const cell = gridRef.value?.querySelector<HTMLElement>(
    `[data-cell="${activeCellLabel.value}"]`,
  )

  cell?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

const focusGrid = () => {
  gridRef.value?.focus({ preventScroll: true })
}

const moveTo = (row: number, col: number) => {
  active.row = Math.min(Math.max(row, 0), Math.max(0, rows.value - 1))
  active.col = Math.min(Math.max(col, 0), Math.max(0, columns.value - 1))
  formulaDraft.value = currentRaw.value
  void nextTick(scrollActiveIntoView)
}

const moveBy = (rowDelta: number, colDelta: number) =>
  moveTo(active.row + rowDelta, active.col + colDelta)

const selectCell = (row: number, col: number) => {
  if (isEditing.value) commitEdit()

  active.row = row
  active.col = col
  formulaDraft.value = currentRaw.value
  focusGrid()
  void nextTick(scrollActiveIntoView)
}

const startEdit = (initial?: string) => {
  if (isEditing.value) return

  isEditing.value = true
  editValue.value = initial ?? currentRaw.value
  formulaDraft.value = editValue.value

  void nextTick(() => {
    editInput.value?.focus()

    if (initial === undefined) editInput.value?.select()
    else editInput.value?.setSelectionRange(editValue.value.length, editValue.value.length)
  })
}

const commitEdit = (direction?: 'down' | 'right') => {
  if (!isEditing.value) return

  const value = editValue.value.trim()
  isEditing.value = false

  if (value !== currentRaw.value) setCell(active.row, active.col, value)
  else formulaDraft.value = currentRaw.value

  if (direction === 'down') moveBy(1, 0)
  else if (direction === 'right') moveBy(0, 1)

  focusGrid()
}

const cancelEdit = () => {
  isEditing.value = false
  formulaDraft.value = currentRaw.value
  focusGrid()
}

const commitFormula = () => {
  const value = formulaDraft.value.trim()

  if (value !== currentRaw.value) setCell(active.row, active.col, value)
  else formulaDraft.value = currentRaw.value
}

const cancelFormula = () => {
  formulaDraft.value = currentRaw.value
  focusGrid()
}

const undo = () => {
  const previous = undoStack.value.at(-1)
  if (!previous) return

  undoStack.value = undoStack.value.slice(0, -1)
  redoStack.value = [...redoStack.value, snapshot()]

  grid.value = previous
  active.row = Math.min(active.row, rows.value - 1)
  active.col = Math.min(active.col, columns.value - 1)
  emitChange()
}

const redo = () => {
  const next = redoStack.value.at(-1)
  if (!next) return

  redoStack.value = redoStack.value.slice(0, -1)
  undoStack.value = [...undoStack.value, snapshot()]

  grid.value = next
  active.row = Math.min(active.row, rows.value - 1)
  active.col = Math.min(active.col, columns.value - 1)
  emitChange()
}

const growTo = (minRows: number, minCols: number) => {
  while (grid.value.length < minRows) {
    grid.value.push(Array.from({ length: columns.value }, () => ''))
  }

  const missing = minCols - columns.value
  if (missing > 0) {
    grid.value = grid.value.map(row => [
      ...row,
      ...Array.from({ length: missing }, () => ''),
    ])
  }
}

const addRow = () => {
  pushHistory()
  grid.value.push(Array.from({ length: columns.value }, () => ''))
  emitChange()
}

const addColumn = () => {
  pushHistory()
  grid.value = grid.value.map(row => [...row, ''])
  emitChange()
}

const deleteRow = () => {
  if (rows.value <= 1) return

  pushHistory()
  grid.value.splice(active.row, 1)
  active.row = Math.min(active.row, rows.value - 1)
  emitChange()
}

const deleteColumn = () => {
  if (columns.value <= 1) return

  pushHistory()
  const column = active.col
  grid.value = grid.value.map(row => row.filter((_, index) => index !== column))
  active.col = Math.min(active.col, columns.value - 1)
  emitChange()
}

const copyCell = async () => {
  try {
    await navigator.clipboard.writeText(currentRaw.value)
  }
  catch {
    // Clipboard access can be denied; the grid still works.
  }
}

const copyMarkdown = async () => {
  try {
    await navigator.clipboard.writeText(markdown.value)
  }
  catch {
    // Clipboard access can be denied.
  }
}

const onPaste = (event: ClipboardEvent) => {
  if (isEditing.value) return

  const text = event.clipboardData?.getData('text/plain') ?? ''
  if (!text) return

  event.preventDefault()

  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
  if (lines.at(-1) === '') lines.pop()

  const values = lines.map(line => line.split('\t'))
  if (values.length === 0) return

  pushHistory()

  const height = values.length
  const width = Math.max(...values.map(line => line.length))

  growTo(active.row + height, active.col + width)

  values.forEach((line, rowOffset) => {
    line.forEach((value, colOffset) => {
      grid.value[active.row + rowOffset]![active.col + colOffset] = value.trim()
    })
  })

  emitChange()
}

const onKeyDown = (event: KeyboardEvent) => {
  if (isEditing.value) return
  if (
    event.target instanceof HTMLElement
    && event.target.closest('input, textarea, [contenteditable="true"]')
  ) {
    return
  }

  const meta = event.metaKey || event.ctrlKey
  const key = event.key
  const lower = key.toLowerCase()

  if (meta) {
    if (lower === 'z' || lower === 'y') {
      event.preventDefault()

      if (lower === 'z' && !event.shiftKey) undo()
      else redo()

      return
    }

    if (lower === 'c') {
      event.preventDefault()
      void copyCell()
      return
    }

    return
  }

  switch (key) {
    case 'ArrowUp':
      event.preventDefault()
      moveBy(-1, 0)
      break
    case 'ArrowDown':
      event.preventDefault()
      moveBy(1, 0)
      break
    case 'ArrowLeft':
      event.preventDefault()
      moveBy(0, -1)
      break
    case 'ArrowRight':
      event.preventDefault()
      moveBy(0, 1)
      break
    case 'Tab':
      event.preventDefault()
      moveBy(0, event.shiftKey ? -1 : 1)
      break
    case 'Enter':
    case 'F2':
      event.preventDefault()
      startEdit()
      break
    case 'Delete':
    case 'Backspace':
      event.preventDefault()
      clearCell()
      break
    case 'PageUp':
      event.preventDefault()
      moveBy(-10, 0)
      break
    case 'PageDown':
      event.preventDefault()
      moveBy(10, 0)
      break
    default:
      if (key.length === 1 && !event.altKey) {
        event.preventDefault()
        startEdit(key)
      }
  }
}
</script>

<style scoped>
.spreadsheet-grid {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
  background: var(--ui-bg);
}

.sheet-toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--ui-border);
  padding: 4px 8px;
}

.sheet-tool-button {
  border-radius: 6px;
  color: var(--ui-text-muted);
}

.sheet-tool-button:hover {
  background: var(--ui-bg-muted);
}

.sheet-tool-button.is-active {
  background: var(--ui-bg-muted);
  color: var(--ui-primary);
}

.sheet-toolbar-divider {
  width: 1px;
  height: 1.25rem;
  margin: 0 4px;
  background: var(--ui-border);
}

.sheet-formula {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid var(--ui-border);
  padding: 6px 12px;
}

.sheet-ref {
  flex: none;
  min-width: 3.25rem;
  border: 1px solid var(--ui-border);
  border-radius: 4px;
  padding: 2px 8px;
  color: var(--ui-text-muted);
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
}

.sheet-fx {
  flex: none;
  color: var(--ui-text-muted);
  font-size: 0.75rem;
  font-style: italic;
}

.sheet-formula-input {
  min-width: 0;
  flex: 1;
  background: transparent;
  color: var(--ui-text);
  font-size: 0.8125rem;
  outline: none;
}

.sheet-markdown {
  display: flex;
  max-height: 38%;
  flex: none;
  flex-direction: column;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg-muted);
}

.sheet-markdown-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px 4px 12px;
  color: var(--ui-text-muted);
  font-size: 0.75rem;
}

.sheet-markdown-body {
  overflow: auto;
  padding: 8px 12px 12px;
  color: var(--ui-text);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.75rem;
  line-height: 1.5;
  white-space: pre;
}

.sheet-scroll {
  min-height: 0;
  flex: 1;
  overflow: auto;
  outline: none;
  background: var(--ui-bg);
}

.sheet-table {
  width: max-content;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  font-size: 0.8125rem;
}

.sheet-col-corner {
  width: 2.75rem;
}

.sheet-col-cell {
  width: 6.5rem;
}

.sheet-corner,
.sheet-col-header,
.sheet-row-header {
  background: var(--ui-bg-muted);
  color: var(--ui-text-muted);
  font-weight: 600;
  user-select: none;
}

.sheet-corner {
  position: sticky;
  top: 0;
  left: 0;
  z-index: 30;
  height: 1.75rem;
  border-right: 1px solid var(--ui-border);
  border-bottom: 1px solid var(--ui-border);
}

.sheet-col-header {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 1.75rem;
  border-right: 1px solid var(--ui-border);
  border-bottom: 1px solid var(--ui-border);
  font-size: 0.6875rem;
  text-align: center;
}

.sheet-row-header {
  position: sticky;
  left: 0;
  z-index: 10;
  height: 1.75rem;
  border-right: 1px solid var(--ui-border);
  border-bottom: 1px solid var(--ui-border);
  font-size: 0.6875rem;
  text-align: center;
}

.sheet-col-header.is-active,
.sheet-row-header.is-active {
  background: #dbeafe;
  color: #1d4ed8;
}

.sheet-cell {
  position: relative;
  height: 1.75rem;
  overflow: hidden;
  border-right: 1px solid var(--ui-border);
  border-bottom: 1px solid var(--ui-border);
  padding: 0 6px;
  color: var(--ui-text);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sheet-cell.is-number {
  text-align: right;
}

.sheet-cell:hover {
  background: var(--ui-bg-muted);
}

.sheet-cell.is-active {
  z-index: 5;
  box-shadow: inset 0 0 0 2px var(--ui-primary);
}

.sheet-cell-value {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sheet-cell-input {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 2px solid var(--ui-primary);
  background: var(--ui-bg);
  padding: 0 5px;
  color: var(--ui-text);
  font: inherit;
  outline: none;
}

.sheet-status {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  border-top: 1px solid var(--ui-border);
  background: var(--ui-bg);
  padding: 4px 12px;
  color: var(--ui-text-muted);
  font-size: 0.6875rem;
}

.sheet-status-ref {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.dark .sheet-col-header.is-active,
.dark .sheet-row-header.is-active {
  background: #1e3a8a;
  color: #dbeafe;
}
</style>
