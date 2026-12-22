<template>
  <div class="segment-page-wrap">
    <SegmentLesson v-if="segment" :segment="segment" />
    <div v-else class="lesson-missing container f-center-col">
      <h1>Segment not found</h1>
      <p>That lesson segment does not exist.</p>
      <router-link class="back-link" to="/vietnamese"
        >Back to Vietnamese Home</router-link
      >
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { vietnameseLearningSegmentMap } from '@learn-vietnamese/data/segments'
import SegmentLesson from '@learn-vietnamese/components/segments/SegmentLesson.vue'

interface Props {
  segmentId: string
}

const props = defineProps<Props>()

const segment = computed(() => {
  return vietnameseLearningSegmentMap[props.segmentId] ?? null
})
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.lesson-missing h1 {
  @mixin title 34px;
  color: #9a3412;
  margin: 18px 0 10px;
}
.lesson-missing p {
  @mixin text 16px;
  color: $text2;
  margin-bottom: 20px;
}
.back-link {
  @mixin title-regular 15px;
  color: #c2410c;
}
</style>
