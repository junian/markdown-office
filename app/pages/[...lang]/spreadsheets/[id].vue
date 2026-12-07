<template>
  <div class="edit-page spreadsheets-edit-page sidebar-layout flex flex-col">
    <MainSidebar default-collapsed />

    <div class="workspace size-full overflow-hidden flex flex-1 flex-col pb-2">
      <header class="spreadsheet-toolbar">
        <div class="spreadsheet-toolbar-brand">
          <span class="circle size-8 shrink-0 bg-[#2563eb] text-white">
            <UIcon
              name="i-material-symbols:table"
              class="text-lg"
            />
          </span>
          <Editable
            v-if="spreadsheet"
            id="spreadsheets-rename"
            class="min-w-28 max-w-full flex-1 overflow-hidden text-sm md:text-base"
            :default="spreadsheet.name"
            :on-value-commit="rename"
            text-align="left"
            icon-position="left"
          />
          <span
            v-if="spreadsheet"
            class="spreadsheet-count-badge max-sm:hidden"
          >
            {{ dimensions.rows }} × {{ dimensions.columns }}
          </span>
        </div>

        <div class="spreadsheet-toolbar-actions">
          <UButton
            variant="ghost"
            class="round-btn"
            icon="i-ri:markdown-fill"
            :aria-label="$t('spreadsheets.export_md')"
            :title="$t('spreadsheets.export_md')"
            @click="exportMarkdown"
          />
          <UButton
            variant="ghost"
            class="round-btn"
            icon="i-ic:baseline-save"
            :aria-label="$t('resumes.save')"
            :title="$t('resumes.save')"
            @click="save"
          />
        </div>
      </header>

      <SpreadsheetGrid
        v-if="isLoaded"
        v-model="markdown"
        class="min-h-0 flex-1"
      />
      <div
        v-else
        class="flex-center flex-1 gap-2 text-light-c"
      >
        <UIcon
          name="i-mdi:loading"
          class="animate-spin text-2xl"
        />
        {{ $t("spreadsheets.loading") }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { debounce } from 'ts-debounce'
import { downloadFile } from '~/libs/utils'
import { useShortcuts } from '~/libs/vue-shortcuts'
import { siteConfig } from '~~/configs/siteConfig'
import { parseMarkdownTable } from '~/utils/spreadsheetTable'
import type { SpreadsheetStorageItem } from '~/types'

const route = useRoute()
const localePath = useLocalePath()

const spreadsheet = ref<SpreadsheetStorageItem | null>(null)
const markdown = ref('')
const isLoaded = ref(false)

const spreadsheetId = computed(() => String(route.params.id))
const dimensions = computed(() => {
  const table = parseMarkdownTable(markdown.value)

  return {
    rows: table?.length ?? 0,
    columns: table?.[0]?.length ?? 0,
  }
})

const persist = async (showToast = false) => {
  if (!spreadsheet.value) return

  await saveSpreadsheet(
    spreadsheetId.value,
    {
      name: spreadsheet.value.name,
      markdown: markdown.value,
      update: new Date().getTime().toString(),
    },
    showToast,
  )
}

const save = () => persist(true)

const persistSoon = debounce(() => persist(false), 700)

watch(markdown, () => {
  if (isLoaded.value) void persistSoon()
})

const rename = (name: string) => {
  if (!spreadsheet.value) return
  spreadsheet.value.name = name
  void persist(true)
}

const exportMarkdown = () => {
  const name = (spreadsheet.value?.name ?? 'spreadsheet').trim().replace(/\s+/g, '_')
  downloadFile(`${name || 'spreadsheet'}.md`, markdown.value)
}

useShortcuts('ctrl+s', save)

onMounted(async () => {
  const storage = await getSpreadsheetStorage()
  const item = storage?.[spreadsheetId.value]

  if (!item) {
    await navigateTo(localePath('/spreadsheets'))
    return
  }

  spreadsheet.value = item
  markdown.value = item.markdown
  isLoaded.value = true
})

onBeforeUnmount(() => {
  persistSoon.cancel()
  if (spreadsheet.value) void persist(false)
})

useHead(() => ({
  title: spreadsheet.value
    ? `${spreadsheet.value.name} — ${siteConfig.name}`
    : undefined,
}))
</script>

<style scoped>
.spreadsheet-toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--ui-border);
  background: var(--ui-bg);
  padding: 8px 12px;
}

.spreadsheet-toolbar-brand {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 8px;
}

.spreadsheet-toolbar-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.spreadsheet-count-badge {
  flex: none;
  border-radius: 999px;
  background: var(--ui-bg-muted);
  padding: 2px 8px;
  color: var(--ui-text-muted);
  font-size: 0.6875rem;
  font-weight: 600;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .spreadsheet-toolbar-actions {
    flex-basis: 100%;
    justify-content: flex-end;
  }
}
</style>
