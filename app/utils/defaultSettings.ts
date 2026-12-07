export const DEFAULT_FULL_NAME_STORAGE_KEY = 'default-full-name'
export const DEFAULT_PAPER_SIZE_STORAGE_KEY = 'default-paper-size'
export const NAVIGATION_COLLAPSED_STORAGE_KEY = 'navigation-collapsed'

export const DEFAULT_PAPER_SIZE = 'A4'

export const getDefaultPaperSize = (): string => {
  return localStorage.getItem(DEFAULT_PAPER_SIZE_STORAGE_KEY) || DEFAULT_PAPER_SIZE
}

export const setDefaultPaperSize = (size: string): void => {
  localStorage.setItem(DEFAULT_PAPER_SIZE_STORAGE_KEY, size)
}
