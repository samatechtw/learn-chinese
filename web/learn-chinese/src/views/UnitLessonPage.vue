<template>
  <div class="unit-lesson-page">
    <UnitLesson v-if="unit" :unit="unit" />
    <div v-else class="lesson-missing container f-center-col">
      <h1>Unit not found</h1>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getUnit } from '@learn-chinese/util/units'
import UnitLesson from '../components/units/UnitLesson.vue'

const route = useRoute()
const unit = computed(() => getUnit(route.params.unitId as string))
</script>
