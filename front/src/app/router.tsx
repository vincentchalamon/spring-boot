import { createBrowserRouter } from 'react-router'
import { ErrorPage } from './ErrorPage'
import { Layout } from './Layout'
import { PageHeader } from './PageHeader'

const soon = <main className="mx-auto max-w-7xl px-4 py-8 text-lg md:px-16">Bientôt ici.</main>

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          {
            path: '/',
            element: (
              <>
                <PageHeader title="On cuisine quoi ?" documentTitle="Recettes" />
                {soon}
              </>
            ),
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
          {
            path: '/settings',
            element: (
              <>
                <PageHeader title="Réglages" />
                {soon}
              </>
            ),
          },
          { path: '*', element: <ErrorPage /> },
        ],
      },
    ],
  },
])
