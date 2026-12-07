import * as localForage from 'localforage'
import { copy, isClient, storageToList } from '~/libs/utils'
import { DEFAULT_SPREADSHEET_NAME } from '~/utils/constants/spreadsheets'
import { createEmptyGrid, serializeMarkdownTable } from '~/utils/spreadsheetTable'
import type {
  SpreadsheetListItem,
  SpreadsheetStorage,
  SpreadsheetStorageItem,
} from '~/types'

const WITH_MARKDOWN_SPREADSHEETS_KEY = 'WITH_MARKDOWN_spreadsheets'

export const clearSpreadsheetStorage = () =>
  localForage.removeItem(WITH_MARKDOWN_SPREADSHEETS_KEY)

export const getSpreadsheetStorage = async () =>
  isClient ? localForage.getItem<SpreadsheetStorage>(WITH_MARKDOWN_SPREADSHEETS_KEY) : null

export const getSpreadsheetList = async (): Promise<SpreadsheetListItem[]> => {
  const storage = (await getSpreadsheetStorage()) || {}
  return storageToList(storage)
    .sort((a, b) => (b.update || b.id).localeCompare(a.update || a.id))
}

export const saveSpreadsheet = async (
  id: string,
  spreadsheet: SpreadsheetStorageItem,
  showToast = true,
) => {
  const storage = (await getSpreadsheetStorage()) || {}
  storage[id] = spreadsheet

  await localForage.setItem(WITH_MARKDOWN_SPREADSHEETS_KEY, storage)

  if (showToast) {
    const toast = useAppToast()
    toast.save()
  }
}

export const createSpreadsheet = async () => {
  const toast = useAppToast()
  const id = new Date().getTime().toString()

  await saveSpreadsheet(
    id,
    {
      name: DEFAULT_SPREADSHEET_NAME,
      markdown: serializeMarkdownTable(createEmptyGrid()),
      update: id,
    },
    false,
  )

  toast.newSpreadsheet()
  return id
}

export const deleteSpreadsheet = async (id: string) => {
  const toast = useAppToast()
  const storage = await getSpreadsheetStorage()
  const item = storage?.[id]

  if (storage && item) {
    const { name } = item
    const { [id]: _removed, ...remaining } = storage

    await localForage.setItem(WITH_MARKDOWN_SPREADSHEETS_KEY, remaining)
    toast.deleteSpreadsheet(name)
  }
}

const nextCopyName = (storage: SpreadsheetStorage, baseName: string) => {
  const escapedBaseName = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const copyRegex = new RegExp(`^${escapedBaseName} copy (\\d+)$`, 'i')
  let maxCopyNumber = 0

  for (const item of Object.values(storage)) {
    const match = copyRegex.exec(item.name)
    if (match) maxCopyNumber = Math.max(maxCopyNumber, Number.parseInt(match[1]!, 10))
  }

  return `${baseName} copy ${maxCopyNumber + 1}`
}

export const duplicateSpreadsheet = async (id: string) => {
  const toast = useAppToast()
  const storage = await getSpreadsheetStorage()
  const existing = storage?.[id]

  if (storage && existing) {
    const spreadsheet: SpreadsheetStorageItem = copy(existing)
    const newId = new Date().getTime().toString()
    const originalName = spreadsheet.name
    const baseName = originalName.replace(/ copy \d+$/i, '')

    spreadsheet.name = nextCopyName(storage, baseName)
    spreadsheet.update = newId
    storage[newId] = spreadsheet

    await localForage.setItem(WITH_MARKDOWN_SPREADSHEETS_KEY, storage)
    toast.duplicateSpreadsheet(originalName, spreadsheet.name)
  }
}

export const renameSpreadsheet = async (id: string, name: string) => {
  const storage = (await getSpreadsheetStorage()) || {}
  const item = storage[id]

  if (item) {
    item.name = name
    await localForage.setItem(WITH_MARKDOWN_SPREADSHEETS_KEY, storage)

    const toast = useAppToast()
    toast.save()
  }
}
