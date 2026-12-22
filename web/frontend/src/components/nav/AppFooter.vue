<template>
  <footer>
    <div class="container">
      <span>{{ ts('footer.copyright') }}</span>
      <router-link :to="{ name: 'Terms' }">{{ ts('footer.terms') }}</router-link>
      <router-link :to="{ name: 'Privacy' }">{{ ts('footer.privacy') }}</router-link>
    </div>
  </footer>
</template>
<script lang="ts" setup>
import { ts } from '../../i18n'
</script>
<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';
footer {
  @mixin text 14px;
  border-top: 1px solid $border-light;
  color: $text-muted;
  background: white;
}
.container {
  max-width: $layout-width;
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
  padding-top: 26px;
  padding-bottom: 26px;
}
span {
  margin-right: auto;
}
@media (max-width: 440px) {
  span {
    width: 100%;
  }
}
</style>
