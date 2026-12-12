<template>
  <!-- Dictionary card that hangs off a candidate: `x` / `y` are the bottom centre
       of that candidate inside the positioned parent. -->
  <div
    ref="root"
    class="lookup-layer"
    role="region"
    :aria-label="`${ts('zhuyin.look_up')} ${word}`"
    :style="{ '--x': `${x}px`, top: `${y}px` }"
  >
    <span class="arrow" />
    <div class="panel">
      <header>
        <span class="headword" lang="zh-Hant">{{ word }}</span>
        <span class="readings">
          <span lang="zh-Bopo">{{ reading }}</span>
          <span lang="zh-Latn-pinyin">{{ zhuyinToPinyin(reading) }}</span>
        </span>
        <AudioButton :text="audio" :title="`Play ${word} (${reading})`" size="sm" />
        <button
          v-if="!chosen"
          type="button"
          class="use"
          :aria-label="`${ts('zhuyin.use_character')} ${word}`"
          @click="emit('choose')"
        >
          {{ ts('zhuyin.use_character') }}
        </button>
        <button
          type="button"
          class="close"
          :aria-label="ts('zhuyin.close')"
          @click="emit('close')"
        >
          ×
        </button>
      </header>
      <div :key="word" class="body" :class="{ wide: others.length }">
        <div v-if="loading" class="status"><Spinner :size="10" color="#3282b8" /></div>
        <div v-else-if="!entry" class="status">{{ ts('zhuyin.no_entry') }}</div>
        <template v-else>
          <div v-if="english" lang="en">{{ english }}</div>
          <div v-if="!current">{{ ts('zhuyin.no_reading') }}</div>
          <ol v-if="definitions.length" class="definitions" lang="zh-Hant">
            <li v-for="(definition, i) in definitions" :key="i">
              <span v-if="definition.type" class="type">{{
                cleanMoeText(definition.type)
              }}</span>
              {{ cleanMoeText(definition.f) }}
            </li>
          </ol>
        </template>
      </div>
      <p v-if="others.length" class="others">
        {{ ts('zhuyin.other_readings') }}
        <span v-for="(other, i) in others" :key="i" class="other">
          <span lang="zh-Bopo">{{ other.b }}</span> {{ other.p }}
        </span>
      </p>
      <button type="button" class="full" @click="emit('full')">
        {{ ts('zhuyin.full_entry') }}
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Spinner } from '@frontend/components/widgets'
import { ts } from '@frontend/i18n'
import type { IMoeDictEntry } from '@frontend/types'
import { AudioButton } from '@learn-chinese/components/widgets'
import { cleanMoeText, fetchMoeEntry } from '@learn-chinese/util/moedict'
import { zhuyinToPinyin } from '@learn-chinese/util/zhuyin'

const props = defineProps<{
  word: string
  reading: string
  chosen?: boolean
  x: number
  y: number
}>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'choose'): void
  (e: 'full'): void
}>()

// A character such as 行 can sound different when spoken in isolation.
const audio = computed(() => {
  if (props.reading.includes(' ')) return props.word
  const tone = props.reading.match(/[ˊˇˋ˙]/)?.[0]
  const number = tone ? 'ˊˇˋ˙'.indexOf(tone) + 2 : 1
  return props.word + '[:' + props.reading.replace(/[ˊˇˋ˙]/, '') + number + ']'
})

const root = ref<HTMLElement>()
const entry = ref<IMoeDictEntry>()
const loading = ref(false)

watch(
  () => props.word,
  async (word) => {
    loading.value = true
    entry.value = undefined
    const found = await fetchMoeEntry(word).catch(() => undefined)
    if (word !== props.word) return
    entry.value = found
    loading.value = false
  },
  { immediate: true },
)

const readings = computed(() =>
  (entry.value?.h ?? []).map((h) => ({
    ...h,
    b: cleanMoeText(h.b).replace(/\s+/g, ' ').trim(),
  })),
)
// Show the sense that goes with the reading on the card, when moedict has it.
const current = computed(
  () =>
    readings.value.find((h) => h.b === props.reading) ?? readings.value.find((h) => !h.b),
)
const definitions = computed(() => (current.value?.d ?? []).slice(0, 3))
const others = computed(() => readings.value.filter((h) => h !== current.value && h.b))
const english = computed(() => {
  const translations = entry.value?.translation
  return cleanMoeText((translations?.English ?? translations?.english ?? []).join('; '))
})

function outside(event: PointerEvent) {
  const target = event.target as Element | null
  if (!root.value?.contains(target) && !target?.closest('[data-lookup]')) emit('close')
}
onMounted(() => document.addEventListener('pointerdown', outside))
onUnmounted(() => document.removeEventListener('pointerdown', outside))
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

$line: rgba(50, 130, 184, 0.3);

.lookup-layer {
  --w: min(380px, 100%);
  position: absolute;
  left: 0;
  right: 0;
  z-index: 20;
  padding-top: 9px;
  pointer-events: none;
  transform-origin: var(--x) 0;
}
.arrow {
  position: absolute;
  top: 3px;
  left: var(--x);
  z-index: 1;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  background: white;
  border: 1px solid $line;
  border-right: 0;
  border-bottom: 0;
  border-top-left-radius: 3px;
  transform: rotate(45deg);
  transition: left 0.2s ease;
}
.panel {
  box-sizing: border-box;
  width: var(--w);
  margin-left: clamp(0px, calc(var(--x) - var(--w) / 2), calc(100% - var(--w)));
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 6px 10px;
  padding: 10px 14px;
  background: white;
  border: 1px solid $line;
  border-radius: 14px;
  box-shadow: 0 14px 34px rgba(15, 76, 117, 0.2);
  color: $text1;
  text-align: left;
  pointer-events: auto;
  transition: margin-left 0.2s ease;
}
header {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 10px;
}
.headword {
  @mixin title 30px;
  line-height: 1.2;
  color: $color2;
}
.readings {
  display: grid;
  @mixin title-regular 14px;
  line-height: 1.3;
  color: $color2;
}
.close {
  margin-left: auto;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: none;
  color: $color2;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  &:hover {
    background: $color5;
  }
}
.body {
  max-height: 190px;
  &.wide {
    grid-column: 1 / -1;
    max-height: 160px;
  }
  overflow-y: auto;
  @mixin text 14px;
  line-height: 1.45;
}
.status {
  display: grid;
  place-items: center;
  height: 44px;
  color: $text2;
}
.definitions {
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 4px;
  color: $text2;
}
.type {
  display: inline-block;
  margin-right: 4px;
  padding: 0 5px;
  border-radius: 4px;
  background: $color5;
  color: $color2;
  font-size: 12px;
}
.others {
  margin: 0;
  color: $text2;
  @mixin text 13px;
  line-height: 21px;
}
.other {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  background: $color5;
  color: $color2;
  white-space: nowrap;
}
.use {
  @mixin title-regular 13px;
  cursor: pointer;
  padding: 5px 10px;
  border: 0;
  border-radius: 8px;
  background: $color3;
  color: white;
  &:hover {
    background: $color2;
  }
}
.full {
  @mixin title-regular 12px;
  cursor: pointer;
  line-height: 21px;
  white-space: nowrap;
  padding: 0;
  border: 0;
  background: none;
  color: $color3;
  &:hover {
    text-decoration: underline;
  }
}
</style>
