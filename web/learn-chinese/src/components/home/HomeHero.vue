<template>
  <main>
    <div class="home-hero container">
      <section v-for="section in studySections" :key="section.title">
        <h2>{{ section.title }}</h2>
        <div class="study-grid">
          <StudyCard v-for="link in section.links" :key="link.title" :link="link" />
        </div>
      </section>
    </div>
  </main>
</template>
<script lang="ts" setup>
import StudyCard from './StudyCard.vue'
import { studySections } from './study-links'
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
main {
  background: $page-background;
  color: $text-navy;
}
.home-hero {
  max-width: $layout-width;
  padding-top: calc($header-height + 28px);
  padding-bottom: 84px;
}
section + section {
  margin-top: 28px;
}
.study-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
@media (max-width: 900px) {
  .home-hero {
    padding-inline: 16px;
  }
  .study-grid {
    gap: 10px;
  }
}
@media (max-width: 740px) {
  .study-grid {
    grid-template-columns: 1fr;
  }
  section + section {
    margin-top: 22px;
  }
}
</style>
