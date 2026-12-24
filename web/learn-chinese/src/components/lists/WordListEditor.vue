<template>
  <div class="editor">
    <div class="actions">
      <input
        v-model="name"
        maxlength="80"
        :aria-label="ts('lists.name')"
        :placeholder="ts('lists.name')"
      />
      <label><input v-model="shared" type="checkbox" /> {{ ts('lists.share') }}</label>
    </div>
    <fieldset class="actions" :disabled="busy">
      <GroupedSelect
        class="list-picker"
        :groups="groups"
        :selected="source"
        :label="ts('lists.source')!"
        @select="source = $event"
      />
      <template v-if="source">
        <label v-if="words.length">
          <input v-model="replace" type="checkbox" />
          {{ ts('lists.replace') }}
        </label>
        <button @click="add(source)">
          {{
            ts(
              !words.length
                ? 'lists.load'
                : replace
                  ? 'lists.replace_action'
                  : 'lists.append',
            )
          }}
        </button>
      </template>
    </fieldset>
    <textarea
      v-model="text"
      :disabled="busy"
      rows="3"
      :placeholder="ts('lists.paste')"
      :aria-label="ts('lists.input')"
      @keydown.ctrl.enter.prevent="add()"
      @keydown.meta.enter.prevent="add()"
    />
    <small>
      {{ ts('lists.help') }}
      <a href="/zhuyin/meanings.txt" target="_blank" rel="noopener">CC-CEDICT</a>
    </small>
    <div class="actions">
      <button :disabled="busy || !text.trim()" @click="add()">
        {{ ts('lists.add') }}
      </button>
      <button :disabled="busy" @click="file?.click()">{{ ts('lists.file') }}</button>
      <input ref="file" hidden type="file" accept=".txt,.csv,.tsv" @change="importFile" />
      <small role="status">{{ notice }}</small>
    </div>
    <div class="actions">
      <strong
        >{{ words.length }}
        {{ ts(words.length === 1 ? 'lists.entry' : 'lists.entries') }}</strong
      >
      <input
        v-model.trim="filter"
        :placeholder="ts('lists.find')"
        :aria-label="ts('lists.find')"
        type="search"
      />
    </div>
    <p v-if="invalid" role="alert">
      {{ ts('lists.invalid') }}
    </p>
    <p v-if="duplicates.size" role="alert">{{ ts('lists.repeated') }}</p>
    <p v-if="filter && !visible.length">{{ ts('lists.no_matches') }}</p>
    <div
      ref="rows"
      class="rows"
      @pointermove="move"
      @pointerup="drop"
      @lostpointercapture.self="cancel"
      @pointercancel="cancel"
    >
      <div
        v-for="(item, index) in visible"
        :key="item.key"
        :data-index="index"
        class="word"
        :class="{
          invalid: !validWord(item) || duplicates.has(item.word),
          moving: index === from,
          shiftUp: index > from && index <= to,
          shiftDown: index >= to && index < from,
        }"
      >
        <button
          class="grip"
          :aria-label="'Move ' + item.word"
          :title="ts('lists.move')"
          :disabled="busy || visible.length < 2"
          @pointerdown.prevent="start($event, index)"
          @keydown.up.prevent="step(index, -1)"
          @keydown.down.prevent="step(index, 1)"
        >
          <svg
            width="16"
            height="20"
            viewBox="0 0 16 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <g v-for="y in [4, 10, 16]" :key="y">
              <circle cx="5" :cy="y" r="1.6" />
              <circle cx="11" :cy="y" r="1.6" />
            </g>
          </svg>
        </button>
        <input
          v-model.trim="item.word"
          lang="zh-Hant"
          :aria-label="'Word or phrase ' + (index + 1)"
          maxlength="32"
        />
        <input
          v-model.trim="item.reading"
          :aria-label="'Zhuyin for ' + item.word"
          placeholder="Zhuyin"
          maxlength="160"
        />
        <input
          v-model.trim="item.meaning"
          :aria-label="'Meaning of ' + item.word"
          :placeholder="wordMeaning(item) || ts('lists.meaning')"
          :title="wordMeaning(item)"
          maxlength="200"
        />
        <button
          class="remove"
          :aria-label="'Remove ' + item.word"
          @click="words.splice(words.indexOf(item), 1)"
        >
          ×
        </button>
      </div>
    </div>
    <div class="actions">
      <button
        class="primary"
        :disabled="
          busy ||
          duplicates.size > 0 ||
          !name.trim() ||
          name.length > 80 ||
          !words.length ||
          invalid ||
          !!text.trim()
        "
        @click="save"
      >
        {{ ts('lists.save') }}
      </button>
      <button @click="emit('cancel')">{{ ts('cancel') }}</button>
      <button v-if="editing" class="danger" @click="remove">
        {{ ts('lists.delete') }}
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { GroupedSelect } from '@frontend/components/widgets'
import { ts } from '@frontend/i18n'
import { useListDrag } from './use-list-drag'
import {
  collectWords,
  filterWords,
  type ListSummary,
  reorderVisible,
  importWords,
  validWord,
  type Word,
  type WordList,
} from '@learn-chinese/util/word-lists'
import { useWordMeanings, wordMeaning } from '@learn-chinese/util/word-meanings'
const props = defineProps<{
  initial: WordList
  editing: boolean
  groups: { label: string; items: ListSummary[] }[]
  readList: (list: ListSummary) => Promise<Word[]>
}>()
const source = ref<ListSummary>()
const replace = ref(false)
const emit = defineEmits<{ save: [list: WordList]; cancel: []; remove: [] }>()
const name = ref(props.initial.name)
const shared = ref(props.initial.public)
let key = 0
const editable = (word: Word) => ({ ...word, key: key++ })
const words = ref(props.initial.words.map(editable))
const file = ref<HTMLInputElement>()
const text = ref('')
const meaningsReady = useWordMeanings(words)
const filter = ref('')
const busy = ref(false)
const notice = ref('')
const invalid = computed(() => words.value.some((w) => !validWord(w)))
const duplicates = computed(() => {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const { word } of words.value) {
    if (seen.has(word)) repeated.add(word)
    seen.add(word)
  }
  return repeated
})
// Keep a search result in place while its matching text is being edited.
const matches = ref<Set<number>>()
watch([filter, meaningsReady], ([query]) => {
  matches.value = query
    ? new Set(filterWords(words.value, query).map((w) => w.key))
    : undefined
  if (rows.value) rows.value.scrollTop = 0
})
const visible = computed(() => {
  const keys = matches.value
  return keys ? words.value.filter((w) => keys.has(w.key)) : words.value
})
const { rows, from, to, start, move, drop, cancel, step } = useListDrag(
  visible,
  (order) => {
    words.value = reorderVisible(words.value, order)
  },
)

function save() {
  emit('save', {
    name: name.value.trim(),
    public: shared.value,
    words: words.value.map(({ word, reading, meaning }) => ({ word, reading, meaning })),
  })
}

async function add(list?: ListSummary) {
  if (busy.value || (!list && !text.value.trim())) return
  busy.value = true
  notice.value = ts(list ? 'lists.loading' : 'lists.looking_up')!
  try {
    const current = list && replace.value ? [] : words.value
    const { added, duplicates } = list
      ? collectWords(await props.readList(list), current)
      : await importWords(text.value, current)
    if (list) {
      words.value = [...current, ...added.map(editable)]
      source.value = undefined
      replace.value = false
    } else {
      words.value.unshift(...added.map(editable))
      text.value = ''
    }
    if (rows.value) rows.value.scrollTop = 0
    filter.value = ''
    notice.value = added.length + ' ' + ts('lists.added')
    if (duplicates) notice.value += ' · ' + duplicates + ' ' + ts('lists.skipped')
  } catch (e) {
    notice.value =
      e instanceof Error
        ? e.message
        : ts(list ? 'lists.read_error' : 'lists.import_error')!
  } finally {
    busy.value = false
  }
}

async function importFile() {
  const input = file.value!
  const selected = input.files?.[0]
  if (!selected) return
  input.value = ''
  if (selected.size > 2_000_000) {
    notice.value = ts('lists.file_size')!
    return
  }
  try {
    text.value = [text.value, await selected.text()].filter(Boolean).join('\n')
  } catch {
    notice.value = ts('lists.import_error')!
    return
  }
  await add()
}
function remove() {
  if (confirm(ts('lists.confirm_delete')!)) emit('remove')
}
</script>
