import { Outlet, ScrollRestoration } from 'react-router'
import { BottomNav } from './Nav'

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="grow">
        <Outlet />
      </div>
      <div className="sticky bottom-0 z-10 print:hidden">
        <BottomNav />
      </div>
      <ScrollRestoration />
    </div>
  )
}
