import { store } from '@frontend/store'
import { watch } from 'vue'
import {
  LocationQuery,
  RouteLocation,
  RouteLocationRaw,
  type RouteLocationNormalizedLoaded,
  useRoute,
  useRouter,
} from 'vue-router'

export function authLink(name: 'Login' | 'SignUp', route: RouteLocationNormalizedLoaded) {
  // Keep one-time codes out of return URLs.
  if (route.name === 'ResetPassword' || route.name === 'ConfirmEmail') return { name }
  const from =
    route.name === 'Login' || route.name === 'SignUp' ? route.query.from : route.fullPath
  return { name, query: { from } }
}

export interface UseLoginRedirectOptions {
  defaultRedirect?: string
  loginPage?: string
}

interface RouteQueryAndHash {
  query?: LocationQuery
  hash?: string
}

export interface RedirectToLoginOptions {
  replace?: boolean
  // Route to redirect to after login. Defaults to current path.
  destination?: RouteQueryAndHash
}

export interface LoginRedirectInterface {
  redirectToLogin: (options?: RedirectToLoginOptions) => void
  currentRedirect(): string | null
  redirectAfterLogin: () => void
  checkAuthRedirect: (routeObj?: RouteLocation) => void
  watchAuthRedirect: () => void
}

export const useLoginRedirect = (
  options?: UseLoginRedirectOptions,
): LoginRedirectInterface => {
  const route = useRoute()
  const router = useRouter()
  const { defaultRedirect = 'Profile', loginPage = 'Login' } = options ?? {}

  // Store the current URL and go to the login page
  let redirect: string
  const redirectToLogin = (options?: RedirectToLoginOptions) => {
    if (options?.destination) {
      redirect = JSON.stringify(options.destination)
      store.auth.setLoginRedirect(redirect)
    } else {
      const { hash, name, params, query } = route
      redirect = JSON.stringify({ hash, name, params, query })
      store.auth.setLoginRedirect(redirect)
    }
    const query = {
      ...options?.destination?.query,
      from: btoa(redirect),
    }
    if (options?.replace) {
      router.replace({ name: loginPage, query })
    } else {
      router.push({ name: loginPage, query })
    }
  }

  const currentRedirect = (): string | null => {
    // Precedence goes to `from` query param
    const from = route.query.from as string | undefined
    if (typeof from === 'string') {
      try {
        return from.startsWith('/') ? from : atob(from)
      } catch {
        return null
      }
    }
    return store.auth.loginRedirect.value
  }

  // Return to the stored URL after authenticating
  const redirectAfterLogin = () => {
    const redirect = currentRedirect()

    store.auth.setLoginRedirect(null)
    if (redirect) {
      try {
        const destination: RouteLocationRaw = redirect.startsWith('/')
          ? redirect
          : JSON.parse(redirect)
        const resolved = router.resolve(destination)
        const url = new URL(resolved.href, window.location.origin)
        if (
          url.origin === window.location.origin &&
          resolved.matched.length &&
          resolved.name !== 'Login' &&
          resolved.name !== 'SignUp'
        ) {
          return router.push(resolved.fullPath)
        }
      } catch {
        // Invalid or outdated return route.
      }
    }
    return router.push({ name: defaultRedirect })
  }

  // Check if auth redirect is required when route or auth status change
  const watchAuthRedirect = () => {
    watch(
      route,
      (newRoute) => {
        checkAuthRedirect(newRoute)
      },
      { immediate: true },
    )
    watch(store.auth.loggedIn, () => {
      checkAuthRedirect()
    })
  }

  // Redirect to login if the current page requires it, and the user is not authenticated
  const checkAuthRedirect = (routeObj?: RouteLocation) => {
    const targetRoute = routeObj ?? route
    if (store.auth.loggedIn.value) {
      return
    }
    const routeRequiresAuth = targetRoute?.meta?.requiresAuth
    const parentRequiresAuth = targetRoute.matched.some(
      (record) => !!record.meta.requiresAuth,
    )
    const requiresAuth = routeRequiresAuth || parentRequiresAuth
    if (requiresAuth) {
      redirectToLogin({ replace: true })
    }
  }

  return {
    redirectToLogin,
    currentRedirect,
    redirectAfterLogin,
    checkAuthRedirect,
    watchAuthRedirect,
  }
}
