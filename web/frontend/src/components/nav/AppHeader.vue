<template>
  <header>
    <div class="header container">
      <router-link :to="{ name: 'Home' }" class="brand" :class="$route.meta.language">
        <Logo class="header-logo" />
        {{ ts(`home.${$route.meta.language ?? 'hero'}`) }}
      </router-link>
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
import { authLink, loggedIn } from '@frontend/features'
import { Logo } from '@frontend/components/svg'
import { ts } from '../../i18n'
import UserMenu from './UserMenu.vue'
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

header {
  width: 100%;
  position: absolute;
  z-index: 999;
  top: 0;
  height: $header-height;
  background: white;
  border-bottom: 1px solid #dce5ef;
}
.header {
  @mixin text 16px;
  height: 100%;
  display: flex;
  align-items: center;
  margin: 0 auto;
  position: relative;
  gap: 16px;
  max-width: 1040px;
}
.brand {
  @mixin title 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  color: #183452;
  &.chinese {
    color: #165d96;
  }
  &.vietnamese {
    color: #b45309;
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
.login-button-wrap {
  @mixin title-regular 15px;
  padding: 7px 14px;
  white-space: nowrap;
}
.sign-up-button-wrap {
  @mixin title-regular 15px;
  background: #165d96;
  color: white;
  border-radius: 8px;
  padding: 7px 14px;
  white-space: nowrap;
  transition: opacity 0.2s ease;
  &:hover {
    opacity: 0.7;
  }
}
@media (max-width: 600px) {
  .header {
    padding-inline: 14px;
    gap: 8px;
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
@media (max-width: 360px) {
  .brand {
    font-size: 14px;
  }
  .login-button-wrap {
    padding-inline: 4px;
  }
}
</style>
