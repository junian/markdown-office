<template>
  <div class="spreadsheets-page sidebar-layout">
    <MainSidebar />

    <main class="max-w-306 mx-auto px-5 py-12 md:px-10 md:py-16 text-dark-c">
      <div class="flex flex-col gap-4 mb-10 sm:flex-row sm:items-center sm:justify-between">
        <div class="hstack gap-3">
          <span class="circle size-10 shrink-0 bg-brand text-white">
            <UIcon
              name="i-material-symbols:table"
              class="text-xl"
            />
          </span>
          <div>
            <h1 class="text-3xl font-bold">
              {{ $t("spreadsheets.title") }}
            </h1>
            <p class="mt-1 text-sm text-light-c">
              {{ $t("spreadsheets.description") }}
            </p>
          </div>
        </div>
      </div>

      <div class="grid justify-between gap-x-3 gap-y-8 grid-cols-[repeat(auto-fill,18rem)]">
        <NewSpreadsheet />
        <SpreadsheetItem
          v-for="spreadsheet in list"
          :key="spreadsheet.id"
          :spreadsheet="spreadsheet"
          @update="loadSpreadsheets"
        />
      </div>
    </main>
  </div>
</template>

<script lang="ts" setup>
import type { SpreadsheetListItem } from '~/types'

const list = ref<SpreadsheetListItem[]>()

const loadSpreadsheets = async () => {
  list.value = await getSpreadsheetList()
}

onMounted(loadSpreadsheets)
</script>
