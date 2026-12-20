<template>
  <section>
    <h2>Learning Units</h2>
    <div class="units-grid">
      <StudyCard
        v-for="entry in entries"
        :key="entry.key"
        :to="entry.to"
        :title="entry.title"
        :chinese="entry.titleChinese"
        :description="entry.description"
        :color="entry.color"
        :icon="entry.icon"
      />
    </div>
  </section>
</template>
<script lang="ts" setup>
import StudyCard from '../home/StudyCard.vue'
import { RouteLocationRaw } from 'vue-router'
import { allMenus } from '@learn-chinese/util/menus'
import { allUnits } from '@learn-chinese/util/units'

interface IUnitsEntry {
  key: string
  to: RouteLocationRaw
  icon: string
  color: string
  title: string
  titleChinese: string
  description: string
}

const entries: IUnitsEntry[] = [
  ...allUnits.map((unit) => ({
    key: `unit-${unit.id}`,
    to: { name: 'UnitLesson', params: { unitId: unit.id } },
    icon: unit.id,
    color: unit.color,
    title: unit.title,
    titleChinese: unit.titleChinese,
    description: unit.description,
  })),
  ...allMenus.map((menu) => ({
    key: `menu-${menu.id}`,
    to: { name: 'MenuModule', params: { menuId: menu.id } },
    icon: 'menu',
    color: menu.color,
    title: menu.title,
    titleChinese: menu.titleChinese,
    description: menu.description,
  })),
]
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
h2 {
  @mixin title 28px;
  margin: 44px 0 20px;
}
</style>
