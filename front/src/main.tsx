import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { setUpNative } from './app/native'
import { router } from './app/router'
import { setUpAlarm } from './cooking/alarm'
import { jump, prune } from './cooking/cooking'
import { setUpNotifications } from './cooking/notifications'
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
  const path = `/recipes/${recipeId}/cook`
  cook((state, now) => jump(state, recipeId, step, now))
  router.navigate(path, { replace: window.location.pathname === path })
})

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
