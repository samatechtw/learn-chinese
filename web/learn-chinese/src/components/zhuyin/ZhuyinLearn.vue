<template>
  <div class="learn-wrap">
    <div class="zhuyin-learn container f-col">
      <PageNav
        :nav="
          getLanguageBreadcrumbs('chinese', { name: 'ZhuyinLearn', label: ts('learn')! })
        "
      />
      <div class="heading">
        <h1 class="hero-title">
          {{ ts('zhuyin.symbols') }}
        </h1>
        <div class="options f-col">
          <Checkbox
            :item="{
              label: ts('zhuyin.pinyin'),
              checked: store.misc.showPinyin.value,
            }"
            @checked="store.misc.setShowPinyin($event)"
          />
        </div>
      </div>
      <div ref="composer" class="composer">
        <div class="reading-box">
          <div class="reading mirror" lang="zh-Bopo" aria-hidden="true">
            <span>{{ input.slice(0, active?.start ?? input.length) }}</span><mark
              v-if="active"
              >{{ input.slice(active.start, active.end) }}</mark
            ><span v-if="active">{{ input.slice(active.end) }}</span
            >{{ '​' }}
          </div>
          <div v-if="!input && !composing" class="placeholder" aria-hidden="true">
            {{ ts('zhuyin.preview') }}
          </div>
          <textarea
            ref="field"
            class="reading"
            lang="zh-Bopo"
            :value="input"
            rows="1"
            :aria-label="ts('zhuyin.reading')"
            aria-describedby="reading-hint"
            autocomplete="off"
            spellcheck="false"
            @beforeinput="beforeInput"
            @input="onInput"
            @compositionstart="composing = true"
            @compositionend="endComposition"
            @click="followCaret"
            @keyup="followCaret"
          />
        </div>
        <!-- Both rows keep their height in every state, so nothing below moves. -->
        <div
          class="tray"
          :class="{ paged: hasPages }"
          :style="{ '--page-size': pageSize }"
        >
          <template v-if="active">
            <div class="matches">
              <div
                ref="strip"
                class="segments"
                @scroll="closeSegmentLookup"
                lang="zh-Hant"
              >
                <div
                  v-if="groups.length === 1 && !active.match && candidates.length"
                  class="status partial"
                >
                  {{ ts('zhuyin.completions') }}
                </div>
                <div v-else class="segments-inner">
                  <template v-for="(group, i) in groups" :key="group.start">
                    {{ input.slice(groups[i - 1]?.end ?? 0, group.start).trim() }}
                    <div class="segment-card">
                      <button
                        type="button"
                        class="segment"
                        :aria-pressed="group === active"
                        @click="inspect(group.end)"
                      >
                        <span v-for="(pair, j) in pairs(group)" :key="j">
                          <small
                            v-if="store.misc.showPinyin.value && group.word"
                            lang="zh-Latn-pinyin"
                            >{{ zhuyinToPinyin(pair.reading) }}</small
                          >
                          {{ pair.word }}
                        </span>
                      </button>
                      <LookupButton
                        v-if="group.match"
                        :word="group.match.word"
                        :expanded="lookup?.segment === group.start"
                        @click="lookUp(group.match, $event, group.start)"
                      />
                    </div>
                  </template>
                  {{ input.slice(groups[groups.length - 1].end).trim() }}
                </div>
              </div>
              <button
                v-if="active.match?.reading.includes(' ')"
                type="button"
                class="split"
                @click="splitWord"
              >
                {{ ts('zhuyin.split') }}
              </button>
            </div>
            <div
              v-if="candidates.length"
              class="candidates"
              role="group"
              :aria-label="ts('zhuyin.suggestions')"
            >
              <button
                v-if="hasPages"
                type="button"
                class="page-key previous"
                :aria-label="ts('zhuyin.previous_candidates')"
                :disabled="page === 0"
                @click="page--"
              >
                <ArrowShort color="currentColor" />
              </button>
              <div
                v-for="entry in candidates.slice(page * pageSize, (page + 1) * pageSize)"
                :key="entry.word + entry.reading"
                class="option"
                :class="{ looking: lookingAtCandidate(entry) }"
              >
                <button
                  type="button"
                  class="candidate"
                  :aria-pressed="same(active.choice, entry)"
                  @click="same(active.choice, entry) ? reopen() : choose(entry)"
                >
                  <span class="word" lang="zh-Hant">{{ entry.word }}</span>
                  <small lang="zh-Bopo">{{ entry.reading }}</small>
                  <small v-if="store.misc.showPinyin.value" lang="zh-Latn-pinyin">{{
                    zhuyinToPinyin(entry.reading)
                  }}</small>
                </button>
                <LookupButton
                  :word="entry.word"
                  :expanded="lookingAtCandidate(entry)"
                  @click="lookUp(entry, $event)"
                />
              </div>

              <button
                v-if="hasPages"
                type="button"
                class="page-key"
                :aria-label="ts('zhuyin.next_candidates')"
                :disabled="(page + 1) * pageSize >= candidates.length"
                @click="page++"
              >
                <ArrowShort color="currentColor" />
              </button>
            </div>
            <p v-else class="status">{{ ts('zhuyin.no_match') }}</p>
          </template>
          <div v-else class="status fill" role="status">
            <template v-if="failed">
              {{ ts('zhuyin.dictionary_error') }}
              <button type="button" class="retry" @click="load">
                {{ ts('zhuyin.retry') }}
              </button>
            </template>
            <template v-else-if="!input">
              {{ ts('zhuyin.empty') }}
              <div class="examples">
                <button
                  v-for="example in examples"
                  :key="example.text"
                  type="button"
                  @click="tryExample(example.text)"
                >
                  <span lang="zh-Hant">{{ example.text }}</span>
                  <small>{{ ts(example.label) }}</small>
                </button>
              </div>
            </template>
            <template v-else>
              {{ ts(dictionary ? 'zhuyin.no_match' : 'zhuyin.loading_dictionary') }}
            </template>
          </div>
        </div>
        <Transition name="pop">
          <CharacterLookup
            v-if="lookup"
            :word="lookup.entry.word"
            :reading="lookup.entry.reading"
            :chosen="lookup.segment !== undefined || same(active?.choice, lookup.entry)"
            :x="lookup.x"
            :y="lookup.y"
            @close="lookup = undefined"
            @choose="choose(lookup.entry)"
            @full="openFull(lookup.entry.word)"
          />
        </Transition>
      </div>
      <MoeDictionaryModal ref="fullEntry" hide-trigger />
      <ZhuyinKeyboard
        class="zh-keyboard"
        :showPinyin="store.misc.showPinyin.value"
        :highlight="active && input.slice(active.start, active.end)"
        @press="
          (key, event) =>
            key === 'Escape' && lookup && event ? closeLookup() : selectKey(key, event)
        "
      >
        <button
          type="button"
          class="edit-key space"
          @mousedown.prevent
          @click="selectKey(' ')"
        >
          {{ ts('zhuyin.space') }}
        </button>
        <button
          type="button"
          class="edit-key"
          :disabled="!input"
          @mousedown.prevent
          @click="selectKey('Backspace')"
        >
          {{ ts('zhuyin.backspace') }}
        </button>
        <button
          type="button"
          class="edit-key"
          :disabled="!input"
          @mousedown.prevent
          @click="selectKey('Escape')"
        >
          {{ ts('zhuyin.clear') }}
        </button>
      </ZhuyinKeyboard>
      <p id="reading-hint">{{ ts('zhuyin.syllables') }}</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowShort } from '@frontend/components/svg'
import { Checkbox, PageNav } from '@frontend/components/widgets'
import { splitChoice, type Candidate } from '@learn-chinese/util/zhuyin/dictionary'
import { useZhuyinComposer } from './use-zhuyin-composer'
import { ts } from '@frontend/i18n'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { store } from '@learn-chinese/store'
import { ZhuyinKeyboard } from '@learn-chinese/components/widgets'
import { zhuyinToPinyin } from '@learn-chinese/util/zhuyin'
import MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'
import LookupButton from './LookupButton.vue'
import CharacterLookup from './CharacterLookup.vue'

const {
  field,
  input,
  composing,
  groups,
  active,
  dictionary,
  failed,
  load,
  tryExample,
  inspect,
  splitWord,
  followCaret,
  beforeInput,
  onInput,
  endComposition,
  selectKey,
  choose,
  reopen,
} = useZhuyinComposer()
const composer = ref<HTMLElement>()
const strip = ref<HTMLElement>()
const fullEntry = ref<InstanceType<typeof MoeDictionaryModal>>()
const examples = [
  { text: 'ㄋㄧˇ', label: 'zhuyin.homophones' },
  { text: '媽 麻 馬 罵', label: 'zhuyin.tones' },
  { text: '銀行，行人', label: 'zhuyin.context' },
]
const narrow = window.matchMedia('(max-width: 600px)')
const pageSize = ref(narrow.matches ? 3 : 6)
const page = ref(0)
function resizePage() {
  pageSize.value = narrow.matches ? 3 : 6
}
onMounted(() => narrow.addEventListener('change', resizePage))
onUnmounted(() => narrow.removeEventListener('change', resizePage))
function pairs(group: (typeof groups.value)[number]) {
  if (!group.match) return [{ reading: '', word: '…' }]
  return splitChoice({ ...group.match, start: group.start })
}
const candidates = computed(() => {
  const group = active.value
  if (!group) return []
  const chosen = group.choice
  return chosen ? [chosen, ...group.words.filter((w) => !same(chosen, w))] : group.words
})
const hasPages = computed(() => candidates.value.length > pageSize.value)
watch([active, pageSize], () => {
  page.value = 0
})

function same(a: Candidate | undefined, b: Candidate) {
  return a?.word === b.word && a.reading === b.reading
}

// Keep the segment being edited in view when the line is longer than the page.
watch(active, async () => {
  await nextTick()
  const row = strip.value
  const el = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
  if (row && el && row.scrollWidth > row.clientWidth)
    row.scrollTo({
      left:
        row.scrollLeft +
        el.getBoundingClientRect().left -
        row.getBoundingClientRect().left -
        (row.clientWidth - el.offsetWidth) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
})

const lookup = ref<{ entry: Candidate; segment?: number; x: number; y: number }>()
function lookingAtCandidate(entry: Candidate) {
  return lookup.value?.segment === undefined && same(lookup.value?.entry, entry)
}
function closeSegmentLookup() {
  if (lookup.value?.segment !== undefined) closeLookup()
}
function lookUp(entry: Candidate, event: MouseEvent, segment?: number) {
  const box = composer.value
  const card = (event.currentTarget as HTMLElement).parentElement
  if (
    !box ||
    !card ||
    (lookup.value?.segment === segment && same(lookup.value?.entry, entry))
  ) {
    lookup.value = undefined
    return
  }
  const from = box.getBoundingClientRect()
  const at = card.getBoundingClientRect()
  lookup.value = {
    entry,
    segment,
    x: at.left + at.width / 2 - from.left,
    y: at.bottom - from.top,
  }
}
function closeLookup() {
  lookup.value = undefined
}
watch([input, active, page, pageSize], closeLookup)
onMounted(() => window.addEventListener('resize', closeLookup))
onUnmounted(() => window.removeEventListener('resize', closeLookup))

function openFull(word: string) {
  closeLookup()
  fullEntry.value?.open(word)
}
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

$segment-height: 56px;
$card-height: 80px;
$mark: #d3eaf8;

.learn-wrap {
  background: $page-background;
}
.hero-title {
  @mixin title 32px;
  margin: 0;
}
.zhuyin-learn {
  min-height: calc(100vh - $header-height);
  padding-top: calc($header-height + 12px);
  padding-bottom: 100px;
  align-items: center;
}
.heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(100%, 760px);
  margin-top: 6px;
}
.composer {
  position: relative;
  width: min(100%, 760px);
  margin-top: 12px;
}
.reading-box {
  position: relative;
  border: 1px solid rgba(50, 130, 184, 0.35);
  border-radius: 10px;
  background: white;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
  &:focus-within {
    border-color: rgba(50, 130, 184, 0.7);
    box-shadow: 0 0 0 3px rgba(50, 130, 184, 0.22);
  }
}
.reading {
  @mixin title-regular 32px;
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 8px 12px;
  border: 0;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: keep-all;
  overflow-wrap: anywhere;
  text-align: center;
}
.mirror {
  color: transparent;
  pointer-events: none;
  mark {
    color: transparent;
    background: $mark;
    border-radius: 4px;
  }
}
.placeholder {
  @mixin title-regular 20px;
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: #6b8597;
  pointer-events: none;
}
textarea.reading {
  position: absolute;
  inset: 0;
  height: 100%;
  resize: none;
  overflow: hidden;
  color: $color2;
  background: transparent;
  border-radius: inherit;
  /* .reading-box draws the focus ring */
  outline: none;
}
.tray {
  height: calc($segment-height + $card-height + 16px);
  padding-top: 8px;
  box-sizing: content-box;
  text-align: center;
  button {
    @mixin title-regular 20px;
    color: $color2;
    border: 1px solid transparent;
    background: $color5;
    border-radius: 8px;
    cursor: pointer;
  }
}
.status {
  @mixin title-regular 16px;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  height: $card-height;
  margin: 8px 0 0;
  color: #456273;
  &.partial {
    height: 100%;
    margin: auto;
  }
  &.fill {
    height: 100%;
    margin: 0;
  }
  .retry {
    padding: 4px 12px;
    font-size: 14px;
    background: white;
  }
}
.examples {
  display: flex;
  gap: 8px;
  button {
    display: grid;
    gap: 4px;
    padding: 8px 16px;
    &:hover {
      background: white;
    }
  }
  small {
    font-size: 14px;
  }
}
.tray .split {
  align-self: center;
  flex: none;
  font-size: 14px;
  padding: 8px;
  &:hover {
    background: white;
  }
}
.matches {
  display: flex;
  justify-content: center;
  gap: 6px;
}
.segments {
  position: relative;
  display: flex;
  height: $segment-height;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
}
.segments-inner {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  /* auto margins centre a short line and still let a long one scroll from its start */
  margin: 0 auto;
  white-space: nowrap;
}
.segment-card {
  position: relative;
  height: 100%;
}
.tray .segment {
  display: inline-flex;
  flex: none;
  gap: 5px;
  height: 100%;
  padding: 0 8px;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
  &:has(+ .look-up) {
    padding-right: 28px;
  }
  span {
    display: grid;
    justify-items: center;
    align-content: center;
  }
  small {
    font-size: 14px;
  }
  &:hover {
    background: white;
  }
  &[aria-pressed='true'] {
    background: $mark;
    border-color: rgba(50, 130, 184, 0.45);
  }
}
.candidates {
  display: flex;
  justify-content: center;
  gap: 4px;
  height: $card-height;
  margin-top: 8px;
}
.paged .candidates {
  max-width: 620px;
  margin-inline: auto;
  display: grid;
  grid-template-columns: 30px repeat(var(--page-size), minmax(0, 1fr)) 30px;
}
.option {
  position: relative;
  min-width: 0;
  max-width: 100%;
  animation: option-in 0.18s ease-out;
}
.tray:where(:not(.paged)) .candidate {
  min-width: min(86px, 25vw);
}
@keyframes option-in {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
}
.tray .candidate {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1px;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 4px 6px;
  grid-template-columns: minmax(0, 1fr);
  line-height: 1.2;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    box-shadow 0.15s ease;
  span,
  small {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .word {
    padding-inline: 18px;
    box-sizing: border-box;
    font-size: 24px;
  }
  small {
    font-size: 13px;
  }
  &:hover {
    background: white;
  }
  &[aria-pressed='true'] {
    background: white;
    border-color: $color3;
    box-shadow: 0 4px 12px rgba(15, 76, 117, 0.12);
  }
}
.looking .candidate {
  background: white;
  border-color: rgba(50, 130, 184, 0.45);
}
.tray .look-up {
  position: absolute;
  top: 3px;
  right: 3px;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  opacity: 0.4;
  transition:
    opacity 0.15s ease,
    background-color 0.15s ease;
}
.segment-card:hover .look-up,
.option:hover .look-up,
.tray .look-up:focus-visible {
  opacity: 0.75;
}
.tray .look-up:hover,
.tray .look-up[aria-expanded='true'] {
  opacity: 1;
  background: $mark;
}
.tray .page-key {
  display: grid;
  place-items: center;
  align-self: center;
  width: 30px;
  height: 40px;
  flex: none;
  padding: 0;
  background: transparent;
  &.previous svg {
    transform: rotate(180deg);
  }
  &:hover:enabled {
    background: white;
  }
  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
}
.paged .page-key:last-child {
  grid-column: -2;
}
.pop-enter-active,
.pop-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.94);
}
.zh-keyboard {
  margin-top: 12px;
}
.space {
  width: clamp(70px, 20vw, 180px);
}
#reading-hint {
  margin: 14px 0 0;
  text-align: center;
  color: $color2;
  @mixin title-regular 14px;
}
@media (max-width: 600px) {
  .hero-title {
    font-size: 22px;
  }
  .examples {
    gap: 4px;
    button {
      font-size: 16px;
      padding: 8px 5px;
    }
    small {
      font-size: 12px;
    }
  }
  .tray .split {
    max-width: 74px;
  }
  .tray .candidate .word {
    padding-inline: 0;
    font-size: 20px;
  }
  .reading {
    font-size: 26px;
  }
  .placeholder {
    font-size: 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .option {
    animation: none;
  }
  .pop-enter-active,
  .pop-leave-active {
    transition: none;
  }
}
</style>
