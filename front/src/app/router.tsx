import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router'
import { CookPage } from '../cooking/CookPage'
import { listLoader } from '../recipe/list'
import { RecipeListPage } from '../recipe/RecipeListPage'
import { RecipePage, recipeLoader, recipeShouldRevalidate } from '../recipe/RecipePage'
import { SettingsPage } from '../settings/SettingsPage'
import { ErrorPage } from './ErrorPage'
import { Layout } from './Layout'
import { PageHeader } from './PageHeader'

const soon = <main className="mx-auto max-w-7xl px-4 py-8 text-lg md:px-16">Bientôt ici.</main>

const root = (
  <>
    <Outlet />
    <ScrollRestoration />
  </>
)

export const router = createBrowserRouter([
  {
    element: root,
    hydrateFallbackElement: null,
    children: [
      {
        element: <Layout />,
        children: [
          {
            errorElement: <ErrorPage />,
            children: [
              { path: '/', loader: listLoader, element: <RecipeListPage /> },
              {
                path: '/recipes/:id',
                loader: recipeLoader,
                shouldRevalidate: recipeShouldRevalidate,
                element: <RecipePage />,
              },
              {
                path: '/favorites',
                element: (
                  <>
                    <PageHeader title="Favoris" />
                    {soon}
                  </>
                ),
              },
              { path: '/settings', element: <SettingsPage /> },
              { path: '*', element: <ErrorPage /> },
            ],
          },
        ],
      },
      {
        path: '/recipes/:id/cook',
        loader: recipeLoader,
        shouldRevalidate: recipeShouldRevalidate,
        element: <CookPage />,
        errorElement: <ErrorPage />,
      },
    ],
  },
])
