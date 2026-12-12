<template>
  <div
    class="zhuyin-keyboard f-col"
    :class="{ 'hide-zhuyin': hideZhuyin, 'with-controls': !!$slots.default }"
  >
    <div v-for="(row, index) in keyLayout" :class="`row row${index}`">
      <div
        v-for="key in row"
        :key="key"
        class="key-w"
        :class="{
          pressed: keysDown.has(key),
          highlighted: highlight?.includes(zhuyinSymbols[key]?.s ?? ' '),
          [`k${key}`]: true,
        }"
        @mousedown.prevent="pressKey(key)"
        @mouseup="keysDown.delete(key)"
        @mouseleave="keysDown.delete(key)"
      >
        <div class="key">
          <div class="z">
            {{ key }}
          </div>
          <div v-if="zhuyinSymbols[key]" class="s">
            {{ zhuyinSymbols[key].s }}
          </div>
          <div v-if="showPinyin && zhuyinSymbols[key]" class="p">
            {{ zhuyinSymbols[key].p }}
          </div>
        </div>
      </div>
    </div>
    <div v-if="$slots.default" class="edit-row"><slot /></div>
  </div>
</template>

<script lang="ts" setup>
import { KeyType } from '@frontend/types'
import { zhuyinSymbols } from '@learn-chinese/util/zhuyin'
import { onMounted, onUnmounted, reactive, ref } from 'vue'

const emit = defineEmits<{
  (e: 'press', key: KeyType, event: KeyboardEvent | undefined): void
}>()
defineProps<{
  showPinyin?: boolean
  hideZhuyin?: boolean
  highlight?: string
}>()

const keyLayout: KeyType[][] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
]

const keysDown = reactive(new Set())

const pressKey = (key: KeyType, event?: KeyboardEvent) => {
  keysDown.add(key)
  emit('press', key, event)
}

const handleKeydown = (event: KeyboardEvent) => {
  pressKey(event.key as KeyType, event)
}

const handleKeyup = (event: KeyboardEvent) => {
  keysDown.delete(event.key)
}

onMounted(() => {
  document.addEventListener('keyup', handleKeyup)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keyup', handleKeyup)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

$keysize: 60px;
$marginH: 8px;

.s {
  @mixin title-regular 28px;
  color: #eeeae7;
}
.p {
  @mixin title-regular 16px;
  color: #fffdfa;
  position: absolute;
  left: 2px;
  bottom: -1px;
}
.z {
  @mixin text 16px;
  position: absolute;
  right: 4px;
  top: -1px;
  color: #c6def1;
}
.zhuyin-keyboard {
  width: 100%;
  align-items: center;
  &.hide-zhuyin {
    .s {
      display: none;
    }
    .p {
      font-size: 20px;
      position: relative;
    }
  }
}
.row {
  display: flex;
  position: relative;
}
.row0 {
  padding-left: $marginH;
}
.row1 {
  padding-left: calc($keysize * 0.5);
}
.row2 {
  padding-left: calc($keysize * 0.7);
}
.row3 {
  padding-left: calc($keysize * 1.2);
}
.key-w,
:slotted(.edit-key) {
  border: 1px solid black;
  border-radius: 7px;
  box-shadow: -2px 2px 2px black;
  margin: 0 $marginH 8px 0;
  position: relative;
  background-color: #2d2d2d;
  user-select: none;
  cursor: pointer;
  &.highlighted {
    background: $color2;
    border-color: white;
  }
  &.pressed {
    background-color: #3d3d3d;
    box-shadow: -2px 2px 2px black;
    top: 1px;
    left: -1px;
  }
  &:hover {
    background-color: #353535;
  }
}
.key-w {
  @mixin size $keysize;
}
.edit-row {
  display: flex;
  justify-content: center;
}
:slotted(.edit-key) {
  color: #eeeae7;
  @mixin title-regular 16px;
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  height: 44px;
  line-height: 1;
  padding: 0 16px;
  margin-bottom: 0;
  &:disabled {
    color: #aaa;
    cursor: default;
  }
  &:active:enabled {
    background: #3d3d3d;
  }
}
.key {
  @mixin size 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  position: relative;
}
@media (min-width: 761px) and (max-height: 760px) {
  .with-controls .key-w {
    height: 52px;
  }
}
$smallHeight: 68px;

@media (max-width: 760px) {
  .row {
    width: 100%;
  }
  .key-w {
    height: 68px;
    width: 10%;
  }
  .s {
    font-size: 24px;
  }
  .row0 {
    padding-left: $marginH;
  }
  .row1 {
    padding-left: $marginH;
  }
  .row2 {
    padding-left: $marginH;
  }
  .row3 {
    padding-left: $marginH;
  }
  .edit-row {
    align-self: start;
    width: 86%;
    min-height: $smallHeight;
    align-items: center;
  }
  :slotted(.edit-key) {
    padding: 0 6px;
    font-size: 14px;
  }
  .k- {
    position: absolute;
    top: calc(($smallHeight + 8px) * 4);
    right: 24%;
    width: 9%;
  }
  .with-controls .k- {
    right: 2%;
  }
}
@media (max-width: 500px) {
  .with-controls .p {
    font-size: 12px;
  }
  .s {
    font-size: 20px;
  }
  .key-w {
    margin-right: 6px;
  }
}
</style>
