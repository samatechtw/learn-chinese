<template>
  <div class="menu-question-bar">
    <div class="bar-inner">
      <slot />
    </div>
  </div>
</template>

<script lang="ts" setup>
// Pinned to the bottom of the screen during sheet questions, so the prompt and the
// controls stay in view while the learner scrolls the (tall) sheet.
</script>

<style lang="postcss" scoped>
.menu-question-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 50;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.94);
  border-top: 1px solid var(--accent-line);
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(6px);
}
.bar-inner {
  max-width: 720px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
</style>
