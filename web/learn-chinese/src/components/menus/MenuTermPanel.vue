<template>
  <Transition name="panel">
    <div v-if="term" class="menu-term-panel" role="dialog" :aria-label="term.zh">
      <button type="button" class="panel-close" aria-label="Close" @click="emit('close')">
        ×
      </button>
      <MenuTermCard :key="term.id" :menu="menu" :term="term" large auto-play />
    </div>
  </Transition>
</template>

<script lang="ts" setup>
import { onMounted, onUnmounted } from 'vue'
import { IMenu, IMenuTerm } from '@learn-chinese/types'
import MenuTermCard from './MenuTermCard.vue'

// Explore mode's popover: a sheet pinned to the bottom of the screen, so the menu
// stays visible and tappable above it. The term's audio plays as it opens.
defineProps<{
  menu: IMenu
  term: IMenuTerm | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => document.removeEventListener('keydown', onKey))
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.menu-term-panel {
  position: fixed;
  left: 50%;
  bottom: 16px;
  z-index: 100;
  width: min(520px, calc(100vw - 24px));
  max-height: 60vh;
  overflow-y: auto;
  transform: translateX(-50%);
  border-radius: 18px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.22);
  :deep(.menu-term-card) {
    border-radius: 18px;
    background: white;
    padding-right: 52px;
  }
}
.panel-close {
  @mixin title-regular 22px;
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
  width: 34px;
  height: 34px;
  line-height: 1;
  color: $text2;
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  &:hover {
    background: var(--accent-soft);
  }
}
.panel-enter-active,
.panel-leave-active {
  transition:
    transform 0.22s ease,
    opacity 0.22s ease;
}
.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translate(-50%, 24px);
}
</style>
