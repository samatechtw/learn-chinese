<template>
  <header>
    <div class="header container">
      <router-link :to="{ name: 'Home' }">
        <div class="logo-wrap">
          <Logo class="header-logo" />
          <div class="company">
            {{ ts('home.hero') }}
          </div>
        </div>
      </router-link>
      <div class="header-links">
        <!--
        <HeaderLink to="Page1" :text="ts('page1.title')" />
        <HeaderLink to="Page2" :text="ts('page2.title')" />
        <HeaderLink to="Page3" :text="ts('page3.title')" />
      --></div>
      <UserMenu v-if="loggedIn" class="user-menu" />
      <div v-else class="auth-links-wrap">
        <router-link :to="{ name: 'Login' }" class="login-button-wrap">
          {{ ts('auth.login') }}
        </router-link>
        <router-link :to="{ name: 'SignUp' }" class="sign-up-button-wrap">
          {{ ts('auth.sign_up') }}
        </router-link>
      </div>
      <Burger @click="showDrawer(true)" />
      <Drawer :active="drawerActive" @close="showDrawer(false)" class="header-drawer">
        <!--
        <DrawerLink
          to="Page1"
          :text="ts('page1.title')"
          @click="showDrawer(false)"
        />
        <DrawerLink
          to="Page2"
          :text="ts('page2.title')"
          @click="showDrawer(false)"
        />
        <DrawerLink to="Page3" :text="ts('page3.title')" @click="showDrawer(false)" />
      -->
      </Drawer>
    </div>
  </header>
</template>

<script lang="ts" setup>
import { drawerActive, showDrawer, loggedIn } from '@frontend/features'
import { Burger } from '@frontend/components/widgets'
import { Logo } from '@frontend/components/svg'
import Drawer from './Drawer.vue'
import DrawerLink from './DrawerLink.vue'
import HeaderLink from './HeaderLink.vue'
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
  background-color: rgba(255, 255, 255, 0.2);
}
.header {
  @mixin text 16px;
  height: 100%;
  display: flex;
  align-items: center;
  margin: 0 auto;
  position: relative;
  gap: 16px;
  padding-left: 32px;
  padding-right: 32px;
}
.logo-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.company {
  @mixin title 24px;
  white-space: nowrap;
}
.header-logo {
  width: 64px;
  height: 64px;
}
.header-links {
  display: flex;
  margin-left: auto;
  align-items: center;
}
.burger {
  display: none;
  margin-left: 16px;
}
.header-drawer {
  display: none;
}
.auth-links-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.login-button-wrap {
  @mixin title-regular 15px;
  padding: 8px 16px;
  white-space: nowrap;
}
.sign-up-button-wrap {
  @mixin title-regular 15px;
  border: 1px solid $color3;
  border-radius: 8px;
  padding: 8px 16px;
  white-space: nowrap;
  transition: opacity 0.2s ease;
  &:hover {
    opacity: 0.7;
  }
}
@media (max-width: 860px) {
  .company {
    font-size: 22px;
  }
  .links a {
    margin: 0 12px;
  }
}
@media (max-width: 680px) {
  .links {
    display: none;
  }
}
@media (max-width: 720px) {
  .header {
    padding-left: 24px;
    padding-right: 24px;
    gap: 12px;
  }
  .header-logo {
    width: 56px;
    height: 56px;
  }
  .company {
    font-size: 22px;
  }
  .login-button-wrap,
  .sign-up-button-wrap {
    padding: 6px 12px;
    font-size: 14px;
  }
}
@media (max-width: 600px) {
  header {
    height: 72px;
  }
  .header {
    padding-left: 18px;
    padding-right: 18px;
  }
  .company {
    font-size: 20px;
  }
  .auth-links-wrap {
    gap: 8px;
  }
  .sign-up-button-wrap {
    padding: 6px 10px;
  }
}
@media (max-width: 440px) {
  .header {
    padding-left: 14px;
    padding-right: 14px;
    gap: 8px;
  }
  .header-logo {
    width: 44px;
    height: 44px;
  }
  .company {
    font-size: 17px;
  }
  .login-button-wrap {
    padding: 8px 8px;
  }
  .login-button-wrap,
  .sign-up-button-wrap {
    font-size: 13px;
  }
}
</style>
