<template>
  <AppHeader />
  <div id="scroll-container" class="app-content">
    <router-view class="app-router-view" />
    <AppFooter />
  </div>
</template>

<script lang="ts" setup>
import { AppHeader, AppFooter } from '@frontend/components/nav'
import { useLoginRedirect } from '@frontend/features'

const { watchAuthRedirect } = useLoginRedirect()

watchAuthRedirect()
</script>

<style lang="postcss">
@import '@theme/css/font.postcss';
@import '@theme/css/defines.postcss';
@import '@theme/css/app.postcss';
@import '@theme/css/auth.postcss';
@import '@theme/css/quiz.postcss';
@import '@theme/css/lesson.postcss';
</style>
