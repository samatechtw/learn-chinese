<template>
  <div ref="trigger" class="select">
    <input
      v-show="open"
      ref="search"
      v-model="query"
      type="search"
      role="combobox"
      aria-autocomplete="list"
      :aria-label="label"
      :placeholder="ts('lists.search')"
      :aria-expanded="open"
      :aria-controls="id"
      :aria-activedescendant="active ? optionId(active) : undefined"
      @keydown.stop="onKey"
      @blur="close"
    />
    <button
      v-show="!open"
      type="button"
      role="combobox"
      :aria-label="label"
      :aria-expanded="open"
      :aria-controls="open ? id : undefined"
      :disabled="!items.length"
      @click="show"
      @keydown.stop="onKey"
    >
      <span>{{ selected?.name ?? label }}</span>
      <small v-if="selected">
        <span v-if="hint" class="hint">{{ hint }}</span>
        {{ selected.count }}
      </small>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="m3 6 5 5 5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <div
      v-if="open"
      :id="id"
      ref="menu"
      role="listbox"
      :aria-label="label"
      :style="floatingStyles"
      @mousedown.prevent
    >
      <div v-if="!items.length" class="label" role="status">
        {{ ts('lists.no_matches') }}
      </div>
      <div
        v-for="group in filtered"
        :key="group.label"
        role="group"
        :aria-label="group.label"
      >
        <div class="label">{{ group.label }}</div>
        <div
          v-for="item in group.items"
          :id="optionId(item.id)"
          :key="item.id"
          role="option"
          :aria-selected="item.id === selected?.id"
          :class="{ active: active === item.id }"
          @pointermove="active = item.id"
          @click="pick(item)"
        >
          {{ item.name }}
          <small>{{ item.count }}</small>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends { id: string; name: string; count: number }">
import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/vue'
import { ts } from '@frontend/i18n'
import { computed, nextTick, ref, useId, watch } from 'vue'

const { groups, selected } = defineProps<{
  groups: { label: string; items: T[] }[]
  selected?: T
  hint?: string
  label: string
}>()
const emit = defineEmits<{ select: [item: T] }>()
const query = ref('')
const filtered = computed(() => {
  const text = query.value.trim().toLowerCase()
  if (!text) return groups
  return groups
    .map(({ label, items }) => ({
      label,
      items: items.filter((item) => item.name.toLowerCase().includes(text)),
    }))
    .filter((group) => group.items.length)
})
const items = computed(() => filtered.value.flatMap((group) => group.items))
const id = useId()
const optionId = (value: string) => id + '-' + encodeURIComponent(value)
const trigger = ref<HTMLElement>()
const search = ref<HTMLInputElement>()
const menu = ref<HTMLElement>()
const active = ref('')
const open = ref(false)
const { floatingStyles, isPositioned } = useFloating(trigger, menu, {
  open,
  placement: 'bottom-start',
  whileElementsMounted: autoUpdate,
  middleware: [
    offset(6),
    flip(),
    shift({ padding: 8 }),
    size({
      padding: 8,
      apply({ availableHeight, rects, elements }) {
        Object.assign(elements.floating.style, {
          width: rects.reference.width + 'px',
          maxHeight: Math.min(320, availableHeight) + 'px',
        })
      },
    }),
  ],
})

function reveal() {
  const list = menu.value
  const option = document.getElementById(optionId(active.value))
  if (!list || !option) return
  const bottom = option.offsetTop + option.offsetHeight
  if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop
  else if (bottom > list.scrollTop + list.clientHeight)
    list.scrollTop = bottom - list.clientHeight
}
watch(isPositioned, (ready) => {
  if (ready) reveal()
})
watch(query, () => {
  active.value = items.value[0]?.id ?? ''
  if (menu.value) menu.value.scrollTop = 0
})
function show() {
  active.value = selected?.id ?? items.value[0].id
  open.value = true
  nextTick(() => search.value?.focus())
}
function close() {
  open.value = false
  query.value = ''
}
function pick(item: T) {
  close()
  if (item.id !== selected?.id) emit('select', item)
}
function onKey(event: KeyboardEvent) {
  if (event.isComposing) return
  const key = event.key
  if (open.value && key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(key)) return
  if (open.value && (key === ' ' || (query.value && ['Home', 'End'].includes(key))))
    return
  event.preventDefault()
  const options = items.value
  if (!options.length) return
  if (!open.value) {
    show()
    if (key !== 'Home' && key !== 'End') return
  }
  const index = options.findIndex((item) => item.id === active.value)
  if (key === 'Enter' || key === ' ') {
    if (index >= 0) pick(options[index])
    return
  }
  const last = options.length - 1
  const next =
    key === 'Home' ? 0 : key === 'End' ? last : index + (key === 'ArrowDown' ? 1 : -1)
  active.value = options[Math.max(0, Math.min(next, last))].id
  reveal()
}
</script>

<style scoped lang="postcss">
@import '@theme/css/defines.postcss';

.select {
  container-type: inline-size;
  min-width: 0;
  position: relative;
}
input {
  width: 100%;
}
button,
[role='option'] {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 14px;
  border-radius: 9px;
  cursor: pointer;
  color: $text-navy;
  font: inherit;
  text-align: left;
}
button {
  border: 1px solid #cad9e7;
  background: white;
  &:hover,
  &[aria-expanded='true'] {
    border-color: #3282b8;
  }
  span {
    @mixin truncate;
  }
}
@media (max-width: 440px) {
  button {
    gap: 6px;
    padding-inline: 10px 12px;
  }
}
@container (max-width: 220px) {
  button small {
    display: none;
  }
}
.hint {
  margin-right: 6px;
  color: #64748b;
}
small {
  flex: none;
  margin-left: auto;
  color: #506985;
  font-variant-numeric: tabular-nums;
}
svg {
  @mixin size 16px;
  flex: none;
  color: $blue;
}
span + svg {
  margin-left: auto;
}
[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
[role='listbox'] {
  min-width: min(230px, 100vw - 16px);
  z-index: 1000;
  overflow: auto;
  overscroll-behavior: contain;
  background: white;
  padding: 5px;
  border: 1px solid #cad9e7;
  border-radius: 12px;
  box-shadow: 0 8px 24px #18345220;
}
.label {
  @mixin title 12px;
  color: #506985;
  padding: 8px 10px 4px;
}
[role='option'] {
  padding: 10px;
  overflow-wrap: anywhere;
  &.active {
    background: #ebf4ff;
  }
  &::after {
    content: '✓';
    visibility: hidden;
  }
  &[aria-selected='true'] {
    color: #13548b;
    font-weight: 700;
    &::after {
      visibility: visible;
    }
  }
}
</style>
