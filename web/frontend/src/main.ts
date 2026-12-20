import { createApp } from 'vue'
import { onUnauthorized } from '@frontend/api'
import { authLink, getUser, loggedIn } from '@frontend/features'
import { logout, store } from '@frontend/store'
import App from './App.vue'
import router from './router'

const app = createApp(App).use(router)

async function expireSession() {
  const route = router.currentRoute.value
  if (loggedIn.value) logout()
  if (route.name !== 'Login') {
    await router.replace(authLink('Login', route))
  }
}

async function start() {
  await router.isReady()
  onUnauthorized(expireSession)
  if (loggedIn.value) {
    if (!store.auth.userId.value || (store.auth.expiry.value ?? 0) <= Date.now() / 1000) {
      await expireSession()
    } else {
      await getUser()
    }
  }
  app.mount('#app')
}

void start()
