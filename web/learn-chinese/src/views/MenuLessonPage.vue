<template>
  <div class="menu-lesson-page">
    <!-- Keyed so moving to another lesson starts a fresh runner -->
    <MenuLesson
      v-if="menu && lesson"
      :key="`${menu.id}/${lesson.id}`"
      :menu="menu"
      :lesson="lesson"
    />
    <div v-else class="not-found container f-center-col">
      <PageNav :nav="getLanguageBreadcrumbs('chinese')" />
      <h1>Lesson not found</h1>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { PageNav } from '@frontend/components/widgets'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { getMenu, getMenuLesson } from '@learn-chinese/util/menus'
import MenuLesson from '../components/menus/MenuLesson.vue'

const route = useRoute()
const menu = computed(() => getMenu(route.params.menuId as string))
const lesson = computed(() =>
  menu.value ? getMenuLesson(menu.value, route.params.lessonId as string) : undefined,
)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.not-found {
  min-height: calc(100vh - $header-height);
  padding-top: calc($header-height + 16px);
  padding-bottom: 96px;
  gap: 24px;
}
</style>
