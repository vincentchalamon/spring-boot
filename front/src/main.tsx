import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { setUpNative } from './app/native'
import { router } from './app/router'
import { followTheme } from './settings/settings'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('#root est absent de index.html')

followTheme()
setUpNative()

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
