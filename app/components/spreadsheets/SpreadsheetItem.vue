<template>
  <div class="w-72">
    <div class="group relative">
      <ULink
        raw
        class="spreadsheet-card"
        :to="`/spreadsheets/${spreadsheet.id}`"
      >
        <span class="spreadsheet-card-badge">SHEET</span>
        <span class="spreadsheet-card-icon">
          <UIcon name="i-material-symbols:table" />
        </span>
        <span class="spreadsheet-card-title">{{ spreadsheet.name }}</span>
        <span class="spreadsheet-card-meta">
          {{ dimensions.rows }} × {{ dimensions.columns }}
          <span class="spreadsheet-card-dot">·</span>
          {{ $t("spreadsheets.markdown_table") }}
        </span>
      </ULink>

      <SpreadsheetOptions
        class="z-20 hidden group-hover:block"
        :spreadsheet="spreadsheet"
        @update="emit('update')"
      />
    </div>

    <div class="mt-2 w-64 space-y-0.5">
      <Editable
        :id="`spreadsheets-rename-${spreadsheet.id}`"
        class="w-full text-sm text-dark-c"
        :default="spreadsheet.name"
        :on-value-commit="rename"
        text-align="left"
        icon-position="left"
      />
      <div class="hstack gap-1.5 text-xs text-lighter-c">
        <UIcon name="i-ic:round-update" />
        {{ updated }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { parseMarkdownTable } from '~/utils/spreadsheetTable'
import type { SpreadsheetListItem } from '~/types'

const props = defineProps<{
  spreadsheet: SpreadsheetListItem
}>()

const emit = defineEmits<{
  (e: 'update'): void
}>()

const dimensions = computed(() => {
  const table = parseMarkdownTable(props.spreadsheet.markdown)

  return {
    rows: table?.length ?? 0,
    columns: table?.[0]?.length ?? 0,
  }
})

const rename = async (text: string) => {
  await renameSpreadsheet(props.spreadsheet.id, text)
  emit('update')
}

const updated = computed(() => {
  const date = new Date(Number.parseInt(props.spreadsheet.update))
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
})
</script>
