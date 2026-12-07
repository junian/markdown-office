<template>
  <div class="absolute right-3 top-3 space-y-2">
    <UButton
      type="button"
      variant="ghost"
      class="action-btn text-white hover:bg-gray-500 flex"
      icon="i-ion:duplicate"
      :title="$t('resumes.duplicate')"
      :aria-label="$t('resumes.duplicate')"
      @click="duplicate"
    />
    <UButton
      type="button"
      variant="ghost"
      class="action-btn text-white hover:bg-gray-500 flex"
      icon="i-material-symbols:delete-outline-rounded"
      :title="$t('resumes.delete')"
      :aria-label="$t('resumes.delete')"
      @click="remove"
    />
  </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
  spreadsheet: { id: string }
}>()

const emit = defineEmits<{
  (e: 'update'): void
}>()

const duplicate = async () => {
  await duplicateSpreadsheet(props.spreadsheet.id)
  emit('update')
}

const remove = async () => {
  await deleteSpreadsheet(props.spreadsheet.id)
  emit('update')
}
</script>
