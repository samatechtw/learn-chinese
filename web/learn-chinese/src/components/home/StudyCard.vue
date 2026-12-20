<template>
  <router-link :to="to" class="study-card accent-scope" :style="{ '--accent': color }">
    <span class="symbol" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
        stroke-linecap="round"
      >
        <path :d="paths[icon] ?? paths.book" />
      </svg>
    </span>
    <span class="arrow" aria-hidden="true">→</span>
    <strong>{{ title }}</strong>
    <span v-if="chinese" lang="zh-Hant">{{ chinese }}</span>
    <span class="description">{{ description }}</span>
  </router-link>
</template>
<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
defineProps<{
  to: RouteLocationRaw
  icon: string
  color: string
  title: string
  chinese?: string
  description: string
}>()
const paths: Record<string, string> = {
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  quiz: 'M21 12a9 9 0 1 1-9-9q3 0 5 1.5M8 11l4 4L22 5',
  keyboard:
    'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8',
  cards: 'M6 7h14v14H6zM3 16V3h13M10 12h6M10 16h4',
  chat: 'M21 11a9 8 0 1 0-16 5l-2 5 6-2.5A9 8 0 0 0 21 11ZM8 10h8M8 13h5',
  lists: 'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  restaurant: 'M3 11h18q-1 8-9 8t-9-8ZM8 21h8M8 7q-2-2 0-4m4 4q-2-2 0-4m4 4q-2-2 0-4',
  travel:
    'M5 15V6Q5 3 8 3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M8 14.5h.5m7 0h.5M8 18l-3 3m11-3 3 3',
  menu: 'M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6M9 12h6M9 16h3',
}
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
.study-card {
  @mixin text 15px;
  display: grid;
  grid-template-columns: 1fr auto;
  align-content: start;
  background: white;
  border: 1px solid #dce5ef;
  border-radius: 18px;
  padding: 22px;
  color: #183452;
  box-shadow: 0 3px 6px #16375a06;
  transition:
    transform 0.18s,
    box-shadow 0.18s,
    border-color 0.18s;
  &:hover,
  &:focus-visible {
    transform: translateY(-3px);
    border-color: var(--accent-light);
    box-shadow: 0 8px 22px var(--accent-glow);
  }
}
.symbol {
  display: grid;
  place-items: center;
  background: var(--accent-soft);
  color: var(--accent-deep);
  border-radius: 14px;
  width: 46px;
  height: 46px;
  svg {
    width: 26px;
  }
}
.arrow {
  color: var(--accent-deep);
  font-size: 23px;
}
strong,
.description,
[lang] {
  grid-column: 1/-1;
}
strong {
  @mixin title 20px;
  margin-top: 16px;
}
[lang] {
  color: var(--accent-deep);
  margin-top: 4px;
}
.description {
  color: #50647a;
  line-height: 1.5;
  margin-top: 7px;
}
@media (max-width: 600px) {
  .study-card {
    padding: 16px;
  }
  strong {
    font-size: 17px;
  }
  .description {
    font-size: 14px;
  }
}
</style>
