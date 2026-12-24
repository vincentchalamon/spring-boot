import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { isNative, setUpNative } from './app/native'
import { router } from './app/router'
import { setUpAlarm } from './cooking/alarm'
import { prune } from './cooking/cooking'
import { setUpNotifications } from './cooking/notifications'
import { openStep } from './cooking/openStep'
import { cook } from './cooking/state'
import { followTheme } from './settings/settings'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('#root est absent de index.html')

followTheme()
setUpNative()

cook(prune)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') cook(prune)
})
setUpAlarm()
setUpNotifications((recipeId, step) => {
  openStep(router.navigate, router.state.location, recipeId, step)
})

// Dans l'APK, l'application est déjà sur l'appareil.
if (import.meta.env.PROD && !isNative) navigator.serviceWorker?.register('/sw.js')

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
