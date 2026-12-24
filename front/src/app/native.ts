import { App } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { settings } from '../settings/settings'

/** Vrai dans l'APK, faux dans un navigateur. */
export const isNative = Capacitor.isNativePlatform()

export function setUpNative() {
  if (!isNative) return

  App.addListener('backButton', ({ canGoBack }) => {
    const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
    if (dialog) dialog.close()
    else if (canGoBack) window.history.back()
    else App.minimizeApp()
  })

  const darkDevice = window.matchMedia('(prefers-color-scheme: dark)')
  darkDevice.addEventListener('change', styleSystemBars)
  settings.subscribe(styleSystemBars)
  styleSystemBars()

  function styleSystemBars() {
    const { theme } = settings.get()
    const dark = theme === 'dark' || (theme === 'system' && darkDevice.matches)
    // En haut, toujours le bandeau vert. En bas, la navigation suit le thème.
    SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar })
    SystemBars.setStyle({
      style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
      bar: SystemBarType.NavigationBar,
    })
  }
}
