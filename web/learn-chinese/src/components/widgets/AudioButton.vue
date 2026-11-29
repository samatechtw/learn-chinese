<template>
  <button
    type="button"
    class="audio-btn"
    :class="[size, { playing, labeled: !!label }]"
    :title="title ?? `Play ${spoken}`"
    :aria-label="title ?? `Play ${spoken}`"
    :disabled="playing"
    @click.stop="play"
    @keydown.enter.stop
    @keydown.space.stop
  >
    <Spinner v-if="playing" :size="size === 'lg' ? 9 : 6" color="currentColor" />
    <Sound v-else class="audio-icon" color="currentColor" />
    <span v-if="label" class="audio-label">{{ label }}</span>
  </button>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Sound } from '@frontend/components/svg'
import { Spinner } from '@frontend/components/widgets'
import { stripAudioMarkup } from '@learn-chinese/util/menus/menu-audio'
import { playChineseAudio, sayChineseText } from '@learn-chinese/util/speech'

// A 🔊 button for Chinese text. `text` may be several fragments played in order.
// With `autoPlay`, it also plays when mounted and whenever `text` changes, which
// respects the user's audio toggle; clicking always plays.
const props = withDefaults(
  defineProps<{
    text: string | string[]
    label?: string
    title?: string
    size?: 'sm' | 'md' | 'lg'
    autoPlay?: boolean
  }>(),
  {
    label: undefined,
    title: undefined,
    size: 'md',
  },
)

const playing = ref(false)

const spoken = computed(() =>
  Array.isArray(props.text) ? props.text.join('') : props.text,
)

const run = async (speak: typeof playChineseAudio) => {
  if (playing.value) {
    return
  }
  playing.value = true
  try {
    await speak(props.text)
  } finally {
    playing.value = false
  }
}

const play = () => run(playChineseAudio)

onMounted(() => {
  if (props.autoPlay) {
    run(sayChineseText)
  }
})

watch(spoken, () => {
  if (props.autoPlay) {
    run(sayChineseText)
  }
})

defineExpose({ play })
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.audio-icon {
  width: 18px;
  height: 18px;
  display: block;
}
.audio-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 999px;
  border: 1px solid var(--accent-line);
  background: rgba(255, 255, 255, 0.7);
  color: var(--accent);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease,
    box-shadow 0.15s ease;
  &:disabled {
    cursor: default;
  }
  &:hover:not(:disabled) {
    background: white;
    transform: translateY(-1px);
    box-shadow: 0 6px 14px var(--accent-glow);
  }
  &.playing {
    background: white;
  }
  &.sm {
    width: 28px;
    height: 28px;
    .audio-icon {
      width: 15px;
      height: 15px;
    }
  }
  &.lg {
    width: 56px;
    height: 56px;
    background: var(--accent-soft);
    .audio-icon {
      width: 26px;
      height: 26px;
    }
  }
  &.labeled {
    width: auto;
    padding: 0 18px;
  }
  &.lg.labeled {
    padding: 0 28px;
    border-radius: 14px;
  }
}
.audio-label {
  @mixin title 15px;
  color: var(--accent-deep);
}
</style>
