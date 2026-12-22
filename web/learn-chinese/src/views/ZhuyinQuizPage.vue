<template>
  <main>
    <div class="container f-col">
      <h1>{{ ts('zhuyin.quiz') }}</h1>
      <ZhuyinQuiz />
    </div>
  </main>
</template>

<script lang="ts" setup>
import { ts } from '@frontend/i18n'
import ZhuyinQuiz from '../components/zhuyin/quiz/ZhuyinQuiz.vue'
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

main {
  background: $page-background;
  color: $text-navy;
}
.container {
  min-height: 95vh;
  padding-top: calc($header-height + 32px);
  padding-bottom: 84px;
  align-items: center;
}
h1 {
  @mixin title 32px;
  margin: 14px 0 36px;
}
@media (max-height: 740px) {
  .container {
    padding-top: calc($header-height + 16px);
  }
  h1 {
    margin: 8px 0 24px;
  }
}
</style>
