<template>
  <div class="menu-module-page">
    <MenuModule v-if="menu" :menu="menu" />
    <div v-else class="not-found container f-center-col">
      <PageNav :nav="getLanguageBreadcrumbs('chinese')" />
      <h1>Menu not found</h1>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { PageNav } from '@frontend/components/widgets'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { getMenu } from '@learn-chinese/util/menus'
import MenuModule from '../components/menus/MenuModule.vue'

const route = useRoute()
const menu = computed(() => getMenu(route.params.menuId as string))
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
