<template>
  <div class="language">
    <router-link to="/chinese">{{ ts('home.chinese') }} →</router-link>
    <div v-if="$route.meta.language !== 'vietnamese'" class="groups">
      <div v-for="section in studySections" :key="section.title">
        <h3>{{ section.title }}</h3>
        <router-link v-for="link in section.links" :key="link.title" :to="link.to">
          {{ link.title }}
        </router-link>
      </div>
    </div>
  </div>
  <div class="language vietnamese">
    <router-link to="/vietnamese">{{ ts('home.vietnamese') }} →</router-link>
    <div v-if="$route.meta.language !== 'chinese'" class="groups">
      <router-link :to="{ name: 'VietnameseVocabQuiz' }">{{
        ts('vietnamese.vocab_quiz')
      }}</router-link>
      <router-link :to="{ name: 'VietnameseVocabQuizReverse' }">{{
        ts('vietnamese.vocab_quiz_reverse')
      }}</router-link>
      <router-link
        v-for="segment in vietnameseLearningSegments"
        :key="segment.id"
        :to="{ name: 'VietnameseSegmentLesson', params: { segmentId: segment.id } }"
      >
        {{ segment.title }}
      </router-link>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { ts } from '@frontend/i18n'
import { studySections } from '@learn-chinese/components/home/study-links'
import { vietnameseLearningSegments } from '@learn-vietnamese/data/segments'
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

a {
  @mixin title-regular 15px;
  display: block;
  color: $text-navy;
  padding: 8px 10px;
  border-radius: 8px;
  &:hover,
  &:focus-visible {
    background: #edf5fc;
  }
}
.language {
  padding: 12px;
  > a {
    @mixin title 17px;
    color: $blue;
  }
}
.vietnamese {
  border-top: 1px solid $border-light;
  > a {
    color: $vietnamese;
  }
}
.groups {
  display: grid;
  grid-template-columns: 1fr 1.1fr 1.3fr;
  gap: 8px;
}
h3 {
  @mixin title 13px;
  margin: 10px 10px 4px;
  color: #216998;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
@media (max-width: 680px) {
  .groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
  }
  .groups > :last-child {
    grid-column: 1/-1;
  }
  a {
    font-size: 14px;
  }
}
</style>
