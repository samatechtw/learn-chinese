<template>
  <div class="menu-lesson-page">
    <!-- Keyed so moving to another lesson starts a fresh runner -->
    <MenuLesson
      v-if="menu && lesson"
      :key="`${menu.id}/${lesson.id}`"
      :menu="menu"
      :lesson="lesson"
    />
    <div v-else class="lesson-missing container f-center-col">
      <h1>Lesson not found</h1>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getMenu, getMenuLesson } from '@learn-chinese/util/menus'
import MenuLesson from '../components/menus/MenuLesson.vue'

const route = useRoute()
const menu = computed(() => getMenu(route.params.menuId as string))
const lesson = computed(() =>
  menu.value ? getMenuLesson(menu.value, route.params.lessonId as string) : undefined,
)
</script>
