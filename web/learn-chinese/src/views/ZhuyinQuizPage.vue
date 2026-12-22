<template>
  <main>
    <div class="container f-col">
      <PageNav
        :nav="
          getLanguageBreadcrumbs('chinese', {
            name: 'ZhuyinQuiz',
            label: ts('zhuyin.quiz')!,
          })
        "
      />
      <h1>{{ ts('zhuyin.quiz') }}</h1>
      <ZhuyinQuiz />
    </div>
  </main>
</template>

<script lang="ts" setup>
import { PageNav } from '@frontend/components/widgets'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { ts } from '@frontend/i18n'
import ZhuyinQuiz from '../components/zhuyin/quiz/ZhuyinQuiz.vue'
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

main {
  background: $page-background;
  color: #183452;
}
.container {
  min-height: 95vh;
  padding-top: calc($header-height + 20px);
  padding-bottom: 84px;
  align-items: center;
}
h1 {
  @mixin title 32px;
  margin: 14px 0 28px;
}
@media (max-height: 740px) {
  .container {
    padding-top: calc($header-height + 8px);
  }
  h1 {
    margin: 8px 0 20px;
  }
}
</style>
