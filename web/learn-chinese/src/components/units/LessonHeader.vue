<template>
  <div class="lesson-header">
    <div class="header-top">
      <PageNav :nav="nav" />
      <div class="header-end">
        <slot />
        <div class="lesson-badge">
          <span class="badge-icon">{{ icon }}</span>
          <span class="badge-name" lang="zh-Hant">{{ badge }}</span>
        </div>
      </div>
    </div>
    <div v-if="progress" class="progress-bar-wrap">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: `${progress.pct}%` }" />
      </div>
      <div class="progress-text">{{ progress.text }}</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { PageNav } from '@frontend/components/widgets'
import { BreadcrumbItem } from '@frontend/util/misc'

// Breadcrumbs, the lesson badge, and the run's progress bar.
// The default slot holds extra header actions (e.g. an audio toggle).
defineProps<{
  nav: BreadcrumbItem[]
  icon: string
  badge: string
  progress?: { pct: number; text: string } | null
}>()
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.lesson-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 8px;
}
.header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.header-end {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.lesson-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  border-radius: 999px;
  padding: 6px 14px;
}
.badge-icon {
  font-size: 18px;
}
.badge-name {
  @mixin title 16px;
  color: var(--accent-deep);
}
.progress-bar-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.progress-bar {
  flex: 1;
  height: 8px;
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent-light), var(--accent));
  border-radius: 999px;
  transition: width 0.35s ease;
}
.progress-text {
  @mixin title-regular 13px;
  color: $text2;
  white-space: nowrap;
}
</style>
