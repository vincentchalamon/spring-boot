import { createBrowserRouter } from 'react-router'
import { listLoader } from '../recipe/list'
import { RecipeListPage } from '../recipe/RecipeListPage'
import { RecipePage, recipeLoader, recipeShouldRevalidate } from '../recipe/RecipePage'
import { SettingsPage } from '../settings/SettingsPage'
import { ErrorPage } from './ErrorPage'
import { Layout } from './Layout'
import { PageHeader } from './PageHeader'

const soon = <main className="mx-auto max-w-7xl px-4 py-8 text-lg md:px-16">Bientôt ici.</main>

export const router = createBrowserRouter([
  {
    element: <Layout />,
    hydrateFallbackElement: null,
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
])
