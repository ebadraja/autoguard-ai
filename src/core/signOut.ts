export const SPLASH_KEY = 'autoguard-splash-shown'

/** Everything lives in memory, so reloading from the start clears the whole session. */
export function signOut() {
  sessionStorage.removeItem(SPLASH_KEY)
  window.location.assign('/')
}
