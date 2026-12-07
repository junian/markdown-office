export const useAppToast = () => {
  const toast = useToast()
  const { t } = useNuxtApp().$i18n

  const save = () => {
    toast.add({
      description: t('notification.save'),
      color: 'success',
    })
  }

  const switchResume = (msg: string) => {
    toast.add({
      description: t('notification.switch', { msg }),
      color: 'info',
    })
  }

  const deleteResume = (msg: string) => {
    toast.add({
      description: t('notification.delete', { msg }),
      color: 'error',
    })
  }

  const newResume = () => {
    toast.add({
      description: t('notification.new'),
      color: 'success',
    })
  }

  const switchSlides = (msg: string) => {
    toast.add({
      description: t('notification.slide_switch', { msg }),
      color: 'info',
    })
  }

  const deleteSlides = (msg: string) => {
    toast.add({
      description: t('notification.slide_delete', { msg }),
      color: 'error',
    })
  }

  const newSlides = () => {
    toast.add({
      description: t('notification.slide_new'),
      color: 'success',
    })
  }

  const duplicateSlides = (msg: string, newName: string) => {
    toast.add({
      description: t('notification.slide_duplicate', {
        old: msg,
        new: newName,
      }),
      color: 'success',
    })
  }

  const switchSpreadsheet = (msg: string) => {
    toast.add({
      description: t('notification.spreadsheet_switch', { msg }),
      color: 'info',
    })
  }

  const deleteSpreadsheetToast = (msg: string) => {
    toast.add({
      description: t('notification.spreadsheet_delete', { msg }),
      color: 'error',
    })
  }

  const newSpreadsheet = () => {
    toast.add({
      description: t('notification.spreadsheet_new'),
      color: 'success',
    })
  }

  const duplicateSpreadsheet = (msg: string, newName: string) => {
    toast.add({
      description: t('notification.spreadsheet_duplicate', {
        old: msg,
        new: newName,
      }),
      color: 'success',
    })
  }

  const duplicate = (msg: string, newName: string) => {
    toast.add({
      description: t('notification.duplicate', {
        old: msg,
        new: newName,
      }),
      color: 'success',
    })
  }

  const correct = (msg: true | number) => {
    if (msg === true) {
      toast.add({
        description: t('notification.correct.no'),
        color: 'info',
      })
    }
    else {
      toast.add({
        description: t('notification.correct.yes', { num: msg }),
        color: 'success',
      })
    }
  }

  const migrateIconify = (count: number) => {
    toast.add({
      description: t(
        count > 0
          ? 'notification.iconify_migration.yes'
          : 'notification.iconify_migration.no',
        { count },
      ),
      color: count > 0 ? 'success' : 'info',
    })
  }

  const importLoaded = (filename: string) => {
    toast.add({
      description: t('notification.import.loaded', { filename }),
      color: 'success',
    })
  }

  const uploadImage = (msg: string) => {
    toast.add({
      description: t('images.uploaded', { msg }),
      color: 'success',
    })
  }

  const deleteImage = (msg: string) => {
    toast.add({
      description: t('images.deleted', { msg }),
      color: 'error',
    })
  }

  const copyImageUrl = () => {
    toast.add({
      description: t('images.copied'),
      color: 'success',
    })
  }

  return {
    save,
    switch: switchResume,
    delete: deleteResume,
    new: newResume,
    duplicate,
    switchSlides,
    deleteSlides,
    newSlides,
    duplicateSlides,
    switchSpreadsheet,
    deleteSpreadsheet: deleteSpreadsheetToast,
    newSpreadsheet,
    duplicateSpreadsheet,
    correct,
    migrateIconify,
    importLoaded,
    uploadImage,
    deleteImage,
    copyImageUrl,
  }
}
