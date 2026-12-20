import { store } from '@frontend/store'
import { API_HOST } from '@frontend/util/config'
import { AppApi } from '@frontend/util/api'

export const API_URL = `${API_HOST}/api/`
export const rootApi = new AppApi({
  baseUrl: API_URL,
  userToken: store.auth.token,
})

// Inspect the status before the JSON interceptor turns errors into API payloads.
export function onUnauthorized(handle: () => Promise<void>) {
  const base = new URL(API_URL, location.origin).href
  rootApi.responseInterceptors.unshift(async (res) => {
    if (
      res.status === 401 &&
      res.url.startsWith(base) &&
      !/\/auth\/logins(?:\/passwords)?$/.test(res.url)
    ) {
      await handle()
    }
    return res
  })
}
