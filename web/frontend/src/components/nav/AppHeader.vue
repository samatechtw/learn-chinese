<template>
  <header>
    <div class="header container" @keydown.stop @keyup.stop>
      <router-link :to="{ name: 'Home' }" aria-label="Home" class="home">
        <Logo class="header-logo" />
      </router-link>
      <button
        class="brand"
        :class="$route.meta.language"
        popovertarget="study-menu"
        @click="loaded = true"
      >
        {{ ts(`home.${$route.meta.language ?? 'hero'}`) }}
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" />
        </svg>
      </button>
      <nav
        id="study-menu"
        ref="menu"
        popover
        aria-label="Study tools"
        @click="closeOnLink"
      >
        <StudyMenu v-if="loaded" />
      </nav>
      <UserMenu v-if="loggedIn" class="user-menu" />
      <div v-else class="auth-links-wrap">
        <router-link :to="authLink('Login', $route)" class="login-button-wrap">
          {{ ts('auth.login') }}
        </router-link>
        <router-link :to="authLink('SignUp', $route)" class="sign-up-button-wrap">
          {{ ts('auth.sign_up') }}
        </router-link>
      </div>
    </div>
  </header>
</template>

<script lang="ts" setup>
import { defineAsyncComponent, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { authLink, loggedIn } from '@frontend/features'
import { Logo } from '@frontend/components/svg'
import { ts } from '../../i18n'
import UserMenu from './UserMenu.vue'

const StudyMenu = defineAsyncComponent(() => import('./StudyMenu.vue'))
const loaded = ref(false)
const menu = ref<HTMLElement>()
const route = useRoute()
watch(
  () => route.fullPath,
  () => menu.value?.hidePopover(),
)
function closeOnLink(event: MouseEvent) {
  if ((event.target as Element).closest('a')) menu.value?.hidePopover()
}
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

header {
  width: 100%;
  position: fixed;
  z-index: 999;
  top: 0;
  height: $header-height;
  background: white;
  border-bottom: 1px solid $border-light;
}
.header {
  @mixin text 16px;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: $layout-width;
}
.home {
  display: flex;
}
nav {
  position: fixed;
  inset: calc($header-height - 4px) auto auto
    max(12px, calc((100% - $layout-width) / 2 + 40px));
  width: min(700px, 100% - 24px);
  max-height: calc(100dvh - $header-height - 12px);
  margin: 0;
  padding: 0;
  border: 1px solid $border-light;
  border-radius: 16px;
  box-shadow: 0 12px 40px #18345226;
  overscroll-behavior: contain;
}
.brand {
  border: none;
  background: transparent;
  padding: 8px 0;
  cursor: pointer;
  &:hover {
    opacity: 0.8;
  }
  @mixin title 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  color: $text-navy;
  &.chinese {
    color: $blue;
  }
  &.vietnamese {
    color: $vietnamese;
  }
}
.header-logo {
  @mixin size 34px;
}
.user-menu,
.auth-links-wrap {
  margin-left: auto;
}
.auth-links-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.login-button-wrap,
.sign-up-button-wrap {
  @mixin title-regular 15px;
  padding: 7px 14px;
  white-space: nowrap;
}
.sign-up-button-wrap {
  background: $blue;
  color: white;
  border-radius: 8px;
  transition: opacity 0.2s ease;
  &:hover {
    opacity: 0.7;
  }
}
@media (max-width: 600px) {
  .header {
    padding-inline: 14px;
  }
  .brand {
    font-size: 16px;
    gap: 5px;
  }
  .header-logo {
    @mixin size 28px;
  }
  .auth-links-wrap {
    gap: 4px;
  }
  .login-button-wrap,
  .sign-up-button-wrap {
    padding: 7px 8px;
    font-size: 13px;
  }
}
@media (max-width: 390px) {
  .header {
    gap: 4px;
    padding-inline: 8px;
  }
  .sign-up-button-wrap {
    padding-inline: 5px;
  }
  .brand {
    font-size: 14px;
  }
  .login-button-wrap {
    padding-inline: 4px;
  }
}
</style>
