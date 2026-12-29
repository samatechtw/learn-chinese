<template>
  <div class="answer-reveal" :class="{ small }">
    <div class="reveal-top">
      <div class="reveal-chinese" lang="zh-Hant">{{ phraseInfo.zh }}</div>
      <AudioButton :text="phraseInfo.audio ?? phraseInfo.zh" :auto-play="autoPlay" />
    </div>
    <div class="reveal-pinyin">{{ phraseInfo.pinyin }}</div>
    <div class="reveal-english">{{ phraseInfo.en }}</div>
  </div>
</template>

<script lang="ts" setup>
import { IUnitPhrase } from '@learn-chinese/types'
import { AudioButton } from '@learn-chinese/components/widgets'

// The answer on a result card, with a replay button. With `autoPlay`, the answer is
// spoken as the card appears: hearing it right after a miss is where the sound sticks.
defineProps<{
  phraseInfo: IUnitPhrase
  small?: boolean
  autoPlay?: boolean
}>()
</script>
