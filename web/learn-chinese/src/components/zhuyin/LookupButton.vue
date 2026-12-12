<template>
  <button
    type="button"
    class="look-up"
    data-lookup
    :aria-label="label"
    :title="label"
    :aria-expanded="expanded"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M10.5 3a7.5 7.5 0 1 1-4.95 13.05l-2.4 2.4a1 1 0 0 1-1.4-1.43l2.36-2.36A7.5 7.5 0 0 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11z"
      />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ts } from '@frontend/i18n'

const props = defineProps<{ word: string; expanded: boolean }>()
const label = computed(() => `${ts('zhuyin.look_up')} ${props.word}`)
</script>

<style scoped>
svg {
  width: 13px;
  height: 13px;
  fill: currentColor;
}
</style>
