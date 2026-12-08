<template>
  <span
    v-if="siteConfig.beta"
    class="beta-badge"
    :title="$t('beta.description')"
  >Beta</span>
</template>

<script lang="ts" setup>
import { siteConfig } from '~~/configs/siteConfig'
</script>

<style scoped>
.beta-badge {
  display: inline-flex;
  flex: none;
  align-items: center;
  border: 1px solid #fbbf24;
  border-radius: 9999px;
  background: #fef3c7;
  padding: 1px 4px;
  vertical-align: middle;
  color: #b45309;
  font-size: 0.5rem;
  font-weight: 700;
  line-height: 0.875rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.dark .beta-badge {
  border-color: #d97706;
  background: #451a03;
  color: #fcd34d;
}
</style>
