<template>
  <main>
    <div class="home-hero container">
      <PageNav :nav="getLanguageBreadcrumbs('chinese')" />
      <h1>{{ ts('home.chinese') }}</h1>
      <div class="study-grid">
        <StudyCard
          v-for="[name, title, text, icon, color, query] in tools"
          :key="icon"
          :to="{ name, query }"
          :icon="icon"
          :color="color"
          :title="ts(title)!"
          :description="ts(text)!"
        />
      </div>
      <UnitsSection />
    </div>
  </main>
</template>
<script lang="ts" setup>
import { PageNav } from '@frontend/components/widgets'
import { ts } from '@frontend/i18n'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import UnitsSection from '../units/UnitsSection.vue'
import StudyCard from './StudyCard.vue'
const tools: [string, string, string, string, string, Record<string, string>?][] = [
  ['ZhuyinLearn', 'zhuyin.symbols', 'zhuyin.learn_tool', 'book', '#146eb4'],
  ['ZhuyinQuiz', 'zhuyin.quiz', 'zhuyin.quiz_text', 'quiz', '#7a55bf'],
  ['ZhuyinTyping', 'typing', 'zhuyin.typing_options_text', 'keyboard', '#008577'],
  ['VocabQuiz', 'vocab.quiz', 'vocab.quiz_text', 'cards', '#bc5413'],
  ['ChinesePhrases', 'phrases.title', 'phrases.tool_text', 'chat', '#b73f75'],
  [
    'ZhuyinTyping',
    'lists.title',
    'lists.description',
    'lists',
    '#495ec8',
    { lists: 'open' },
  ],
]
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
main {
  background: linear-gradient(#eaf4ff, #f5f8fc 55%);
  color: #183452;
}
.home-hero {
  max-width: 1040px;
  padding-top: calc($header-height + 28px);
  padding-bottom: 84px;
}
h1 {
  @mixin title 40px;
  margin: 18px 0 24px;
}
.study-grid,
.home-hero :deep(.units-grid) {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}
@media (max-width: 800px) {
  .study-grid,
  .home-hero :deep(.units-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  h1 {
    font-size: 32px;
  }
}
@media (max-width: 480px) {
  .home-hero {
    padding-left: 16px;
    padding-right: 16px;
  }
  .home-hero :deep(.units-grid) {
    grid-template-columns: 1fr;
  }
}
</style>
