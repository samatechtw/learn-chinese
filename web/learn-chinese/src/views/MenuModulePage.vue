<template>
  <div class="menu-module-page">
    <MenuModule v-if="menu" :menu="menu" />
    <div v-else class="lesson-missing container f-center-col">
      <h1>Menu not found</h1>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getMenu } from '@learn-chinese/util/menus'
import MenuModule from '../components/menus/MenuModule.vue'

const route = useRoute()
const menu = computed(() => getMenu(route.params.menuId as string))
</script>
