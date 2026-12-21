<template>
  <main>
    <div class="container" :class="{ browsing: managing && !draft }">
      <PageNav
        :nav="
          getLanguageBreadcrumbs('chinese', {
            name: 'ZhuyinTyping',
            label: ts(managing ? 'lists.title' : 'typing')!,
          })
        "
      />
      <h1>{{ title }}</h1>
      <section class="lists">
        <fieldset :disabled="saving">
          <div v-if="!draft" class="actions">
            <GroupedSelect
              class="list-picker"
              :selected="selected"
              :hint="listHint"
              :label="ts('lists.title')!"
              :groups="groups"
              @select="selectList"
            />
            <button v-if="!managing" @click="manage(true)">
              {{ ts('lists.title') }}
            </button>
            <template v-else-if="loggedIn">
              <button
                v-if="selected?.mine"
                :disabled="!words.length"
                @click="edit('edit')"
              >
                {{ ts('lists.edit') }}
              </button>
              <button :disabled="!words.length" @click="edit('copy')">
                {{
                  picked.size
                    ? ts('lists.copy_selected') + ' (' + picked.size + ')'
                    : ts('lists.copy')!
                }}
              </button>
              <button @click="edit('new')">{{ ts('lists.new_list') }}</button>
            </template>
          </div>
          <p v-if="error" role="alert">
            {{ error }}
            <button v-if="!draft" @click="load()">{{ ts('zhuyin.retry') }}</button>
          </p>
          <WordListEditor
            v-if="draft"
            :initial="draft"
            :editing="editing"
            :groups="groups"
            :read-list="readList"
            @cancel="cancel"
            @save="save"
            @remove="save()"
          />
          <template v-else-if="managing">
            <p v-if="!loggedIn">
              <router-link class="login" :to="authLink('Login', route)">
                {{ ts('auth.login') }}
              </router-link>
              {{ ts('lists.login_hint') }}
            </p>
            <div v-if="words.length" class="actions">
              <input
                v-model="filter"
                type="search"
                :placeholder="ts('lists.find')"
                :aria-label="ts('lists.find')"
              />
              <button class="primary" @click="manage(false)">
                {{ ts('lists.practice') }}
              </button>
            </div>
            <p v-if="filter && !visible.length">{{ ts('lists.no_matches') }}</p>
            <div class="rows" :key="selected?.id">
              <div v-for="item in visible" :key="item.word" class="word">
                <label
                  ><input
                    v-if="loggedIn"
                    v-model="picked"
                    type="checkbox"
                    :value="item.word"
                  />
                  <strong lang="zh-Hant">{{ item.word }}</strong></label
                >
                <span class="reading" :class="{ long: [...item.word].length >= 4 }">
                  <span>{{ item.reading }}</span>
                  <small>{{ zhuyinToPinyin(item.reading) }}</small>
                </span>
                <span>{{ item.meaning }}</span>
              </div>
            </div>
          </template>
        </fieldset>
      </section>
      <ZhuyinTyping v-if="!managing && words.length" :key="selected?.id" :words="words" />
      <p v-if="!words.length && !error && !draft">{{ ts('lists.loading') }}</p>
    </div>
  </main>
</template>
<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { rootApi } from '@frontend/api'
import { authLink, loggedIn } from '@frontend/features'
import { ts } from '@frontend/i18n'
import { GroupedSelect, PageNav } from '@frontend/components/widgets'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { store } from '@learn-chinese/store'
import {
  filterWords,
  type ListSummary,
  type Word,
  type WordList,
} from '@learn-chinese/util/word-lists'
import { zhuyinToPinyin } from '@learn-chinese/util/zhuyin'
import WordListEditor from '../components/lists/WordListEditor.vue'
import ZhuyinTyping from '../components/zhuyin/typing/ZhuyinTyping.vue'

const route = useRoute()
const router = useRouter()
const mode = computed(() => route.query.lists)
const editing = computed(() => mode.value === 'edit')
const managing = computed(() => {
  const value = mode.value
  return typeof value === 'string' && ['open', 'new', 'edit', 'copy'].includes(value)
})
const title = computed(() => {
  if (draft.value) return ts(editing.value ? 'lists.edit' : 'lists.new_list')
  return ts(managing.value ? 'lists.title' : 'zhuyin.practice')
})
function manage(open: boolean) {
  router.push({ name: 'ZhuyinTyping', query: open ? { lists: 'open' } : {} })
}
const api = 'word-lists'
const lists = ref<ListSummary[]>([])
const selected = ref<ListSummary>()
const words = ref<Word[]>([])
const filter = ref('')
const visible = computed(() => filterWords(words.value, filter.value))
const picked = ref(new Set<string>())
const listHint = computed(() => {
  const list = selected.value
  if (!list) return
  return ts(
    list.builtin ? 'lists.builtin' : list.public ? 'lists.shared' : 'lists.private',
  )
})
const saving = ref(false)
const error = ref('')
const groups = computed(() =>
  [
    { label: ts('lists.builtin')!, items: lists.value.filter((l) => l.builtin) },
    { label: ts('lists.mine')!, items: lists.value.filter((l) => l.mine) },
    {
      label: ts('lists.others')!,
      items: lists.value.filter((l) => !l.mine && !l.builtin),
    },
  ].filter((g) => g.items.length),
)
let revision = 0
async function load(id = store.typing.typingOptions.value.listId) {
  const request = ++revision
  error.value = ''
  lists.value = []
  words.value = []
  selected.value = undefined
  try {
    const { data } = await rootApi.request<Pick<ListSummary, 'name' | 'count'>[]>({
      url: api + '/builtins',
      method: 'GET',
    })
    if (request !== revision) return
    const items: ListSummary[] = data.map((l) => ({
      ...l,
      id: l.name,
      mine: false,
      public: true,
      builtin: true,
    }))
    if (loggedIn.value) {
      try {
        const extra = await rootApi.authRequest<ListSummary[]>({
          url: api,
          method: 'GET',
        })
        items.push(...extra.data)
      } catch {
        if (request === revision) error.value = ts('lists.personal_error')!
      }
    }
    if (request !== revision) return
    lists.value = items
    const source = items.find((l) => l.id === route.query.list)
    if ((editing.value && !source?.mine) || (mode.value === 'copy' && !source)) {
      await router.replace({ query: { lists: 'open' } })
      if (request !== revision) return
    }
    await choose(source ?? items.find((l) => l.id === id) ?? items[0])
  } catch {
    if (request === revision) error.value = ts('lists.load_error')!
  }
}
function selectList(item: ListSummary) {
  error.value = ''
  void choose(item)
}
async function readList(item: ListSummary) {
  if (item.builtin) {
    const { data } = await rootApi.request<Word[]>({
      url: api + '/builtins/' + encodeURIComponent(item.id),
      method: 'GET',
    })
    return data
  }
  const { data } = await rootApi.authRequest<Word[]>({
    url: api + '/' + item.id,
    method: 'GET',
  })
  return data
}
async function choose(item: ListSummary) {
  const request = ++revision
  filter.value = ''
  picked.value.clear()
  selected.value = item
  words.value = []
  try {
    const data = await readList(item)
    if (request !== revision) return
    const previous = store.typing.state.value
    const keys = new Set(data.map((w) => w.word))
    if (
      store.typing.typingOptions.value.listId !== item.id ||
      previous?.characters.some((w) => !keys.has(w)) ||
      (previous && previous.characters.length !== keys.size) ||
      (store.typing.typingOptions.value.order === 'list' &&
        previous?.characters.some((word, i) => word !== data[i]?.word))
    ) {
      store.typing.clearTyping()
    }
    store.typing.setTypingOptions({ listId: item.id })
    words.value = data
  } catch {
    if (request === revision) error.value = ts('lists.read_error')!
  }
}
function edit(mode: 'edit' | 'new' | 'copy') {
  router.push({
    query: { lists: mode, list: mode === 'new' ? undefined : selected.value?.id },
    state: { selection: mode === 'copy' ? [...picked.value] : [] },
  })
}
const draft = computed<WordList | undefined>(() => {
  if (!loggedIn.value) return
  if (mode.value === 'new') return { name: '', public: false, words: [] }
  const list = selected.value
  if (!list || list.id !== route.query.list || !words.value.length) return
  if (editing.value && list.mine) {
    return { name: list.name, public: list.public, words: words.value }
  }
  if (mode.value !== 'copy') return
  const selection = router.options.history.state.selection
  const keys = new Set(Array.isArray(selection) ? selection : [])
  return {
    name: list.name.slice(0, 75) + ' copy',
    public: false,
    words: keys.size ? words.value.filter((w) => keys.has(w.word)) : words.value,
  }
})
function cancel() {
  const manager = { query: { lists: 'open' } }
  if (router.options.history.state.back === router.resolve(manager).fullPath) {
    router.back()
  } else {
    router.replace(manager)
  }
}
async function save(list?: WordList) {
  saving.value = true
  error.value = ''
  const request = revision
  try {
    const { data } = await rootApi.authRequest<string>({
      url: editing.value ? api + '/' + selected.value!.id : api,
      method: !list ? 'DELETE' : editing.value ? 'PUT' : 'POST',
      data: list ? { ...list } : undefined,
    })
    if (request !== revision) return
    store.typing.clearTyping()
    await router.replace({ query: { lists: 'open' } })
    await load(list ? data : '')
  } catch {
    if (request === revision) error.value = ts('lists.save_error')!
  } finally {
    saving.value = false
  }
}
watch(loggedIn, () => load(), { immediate: true })
watch([mode, () => route.query.list], () => {
  error.value = ''
  const source = lists.value.find((list) => list.id === route.query.list)
  if (source && source !== selected.value) void choose(source)
})
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
main {
  background: $page-background;
  color: #183452;
}
.container {
  padding-top: calc($header-height + 24px);
  padding-bottom: 84px;
  min-height: 95vh;
  max-width: 900px;
  display: flex;
  align-items: center;
  flex-direction: column;
}
h1 {
  @mixin title 32px;
  margin: 12px 0 18px;
}
.lists {
  @mixin title-regular 15px;
  width: 100%;
  max-width: 690px;
  background: white;
  border-radius: 18px;
  padding: 16px;
  border: 1px solid #dce5ef;
}
.lists :deep(fieldset) {
  padding: 0;
  border: none;
  min-width: 0;
  margin: 0;
}
.lists :deep(.actions) {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.lists :deep(.actions:not(:first-child)),
.lists :deep(.rows),
.lists :deep(textarea),
.lists :deep(p) {
  margin-top: 14px;
}
.lists :deep(:is(input:not([type='checkbox']), textarea, button:not([role]))) {
  min-width: 0;
  padding: 10px;
  border: 1px solid #cad9e7;
  border-radius: 9px;
  background: #fff;
  color: inherit;
  font: inherit;
}
.login {
  color: #13548b;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.reading {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 10px;

  small {
    font-size: 13px;
    color: #506985;
  }
  &.long small {
    flex-basis: 100%;
  }
}
.lists :deep(.list-picker),
.lists :deep(.actions input:not([type='checkbox'])) {
  flex: 1 1 140px;
}
.lists :deep(textarea) {
  width: 100%;
  resize: vertical;
}
.lists :deep(button:not([role])) {
  color: #13548b;
  cursor: pointer;
  font-weight: 600;
}
.lists :deep(button:not([role], .primary):hover) {
  background: #ebf4ff;
}
.lists :deep(button.primary) {
  background: #165d96;
  color: white;
}
.lists :deep(button:disabled) {
  opacity: 0.5;
  cursor: default;
}
.lists :deep(.danger),
.lists :deep([role='alert']) {
  color: #ae2632;
}
.lists :deep(.rows) {
  overflow: auto;
  overflow-anchor: none;
}
.lists :deep(.editor .rows) {
  max-height: 45vh;
}
.browsing {
  min-height: 100dvh;
  padding-bottom: 18px;

  .lists {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  fieldset {
    display: contents;
  }
  p {
    margin-bottom: 0;
  }
  .rows {
    flex: 1 0 0px;
    min-height: min(52dvh, 270px);
  }
}
@media (max-height: 720px) {
  .browsing {
    padding-top: calc($header-height + 12px);

    h1 {
      margin: 6px 0 12px;
    }
  }
}
.lists :deep(.word) {
  display: grid;
  grid-template-columns: 1fr 2fr 1.6fr;
  align-items: center;
  gap: 6px;
  border-top: 1px solid #e3ecf5;
  padding: 8px 0;
  overflow-wrap: anywhere;
}
.lists :deep(label) {
  display: flex;
  align-items: center;
  gap: 8px;
}
.lists :deep(label:has(input[type='checkbox'])) {
  cursor: pointer;
}
.word label:has(input) {
  padding-left: 4px;
}
.lists :deep(input[type='checkbox']) {
  appearance: none;
  flex: none;
  @mixin size 18px;
  margin: 0;
  border: 1.5px solid #9ab3cc;
  border-radius: 5px;
  display: grid;
  place-items: center;
  cursor: pointer;

  &:checked {
    background: #165d96;
    border-color: #165d96;
    &::after {
      content: '';
      width: 5px;
      height: 9px;
      border: solid white;
      border-width: 0 2px 2px 0;
      transform: translateY(-1px) rotate(45deg);
    }
  }
  &:focus-visible {
    outline: 2px solid #3282b8;
    outline-offset: 1px;
  }
}
.lists :deep(.editor .word) {
  grid-template-columns: auto 1fr 1.4fr 1.6fr auto;
}
.lists :deep(.editor button.grip) {
  display: grid;
  place-items: center;
  padding: 10px 6px;
  border: none;
  color: #506985;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.lists :deep(.rows:has(.moving)) {
  cursor: grabbing;
  user-select: none;
}
@media (prefers-reduced-motion: no-preference) {
  .lists :deep(.rows:has(.moving) .word:not(.moving)) {
    transition: transform 160ms ease;
  }
}
.lists :deep(.shiftUp) {
  transform: translateY(-100%);
}
.lists :deep(.shiftDown) {
  transform: translateY(100%);
}
.lists :deep(.moving) {
  position: relative;
  z-index: 1;
  pointer-events: none;
  background: #e5f3ff;
  box-shadow: 0 4px 12px #18345230;
  border-radius: 9px;
}

.lists :deep(.invalid) {
  background: #ffe6e6;
}
@media (max-width: 540px) {
  .lists {
    padding: 12px;
  }
  .lists :deep(.actions input[type='search']),
  .lists :deep(.list-picker) {
    flex-basis: 100%;
  }
  .container {
    padding-left: 16px;
    padding-right: 16px;
  }
  .lists :deep(.word) {
    grid-template-columns: 1fr 2fr;
  }
  .word > :nth-child(3) {
    grid-column: 1/3;
  }
  .lists :deep(.editor .word) {
    grid-template-columns: auto 1fr 1.5fr auto;
  }
  .lists :deep(.editor .word input:nth-of-type(3)) {
    grid-column: 2/4;
  }
  .lists :deep(.editor button.grip) {
    grid-row: 1/3;
    align-self: stretch;
    width: 36px;
    padding: 0;
  }
  .lists :deep(.editor .remove) {
    min-height: 44px;
    grid-column: 4;
    grid-row: 1/3;
  }
}
</style>
