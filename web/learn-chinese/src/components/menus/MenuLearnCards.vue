<template>
  <div class="card learn-card">
    <div class="learn-top">
      <span class="section-label">{{ title }}</span>
      <span class="learn-count">{{ index + 1 }} / {{ terms.length }}</span>
    </div>
    <MenuTermCard
      v-if="term"
      :key="term.id"
      class="learn-term"
      :menu="menu"
      :term="term"
      large
      auto-play
    />
    <div class="button-row">
      <button
        type="button"
        class="secondary-btn"
        :disabled="index === 0"
        @click="index -= 1"
      >
        ← Back
      </button>
      <button
        v-if="index < terms.length - 1"
        type="button"
        class="start-btn"
        @click="index += 1"
      >
        Next →
      </button>
      <button v-else type="button" class="start-btn" @click="emit('done')">
        {{ doneLabel }}
      </button>
    </div>
    <button
      v-if="index < terms.length - 1"
      type="button"
      class="skip-btn"
      @click="emit('done')"
    >
      Skip to practice
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { IMenu, IMenuTerm } from '@learn-chinese/types'
import MenuTermCard from './MenuTermCard.vue'

// Learn cards, one at a time: each is spoken as it appears (respecting the audio
// toggle) and reported as seen.
const props = defineProps<{
  menu: IMenu
  terms: IMenuTerm[]
  title: string
  doneLabel: string
}>()

const emit = defineEmits<{
  (e: 'seen', termId: string): void
  (e: 'done'): void
}>()

const index = ref(0)
const term = computed(() => props.terms[index.value])

watch(
  term,
  (current) => {
    if (current) emit('seen', current.id)
  },
  { immediate: true },
)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.learn-card {
  gap: 18px;
}
.learn-top {
  width: 100%;
  max-width: 520px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.learn-count {
  @mixin title-regular 13px;
  color: $text2;
}
.learn-term {
  width: 100%;
  max-width: 520px;
  text-align: left;
}
.secondary-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
