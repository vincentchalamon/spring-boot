import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useRevalidator, useRouteError } from 'react-router'
import { PageHeader } from './PageHeader'
import { useOnline } from './useOnline'

/** Adresse inconnue (route `*` ou 404 d'un loader), pas de connexion, ou erreur inattendue. */
export function ErrorPage() {
  const error = useRouteError()
  const online = useOnline()
  const notFound = error == null || (isRouteErrorResponse(error) && error.status === 404)
  if (!notFound && !online) return <OfflinePage />

  return (
    <Message title={notFound ? 'Page introuvable' : 'Oups'} link={{ to: '/', label: 'Voir les recettes' }}>
      {notFound
        ? "Cette page n'existe pas, ou n'existe plus."
        : "Quelque chose s'est mal passé. Rechargez la page pour réessayer."}
    </Message>
  )
}

function OfflinePage() {
  const { revalidate } = useRevalidator()

  useEffect(() => {
    window.addEventListener('online', revalidate)
    return () => window.removeEventListener('online', revalidate)
  }, [revalidate])

  return (
    <Message title="Hors-ligne" link={{ to: '/favorites', label: 'Voir les favoris' }}>
      Cette page demande une connexion. Vos favoris restent disponibles.
    </Message>
  )
}

type MessageProps = { title: string; link: { to: string; label: string }; children: string }

function Message({ title, link, children }: MessageProps) {
  return (
    <>
      <PageHeader title={title} />
      <main className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-8 text-lg md:px-16">
        <p>{children}</p>
        <Link to={link.to} className="flex min-h-12 items-center rounded-full bg-sun px-6 font-bold text-ink">
          {link.label}
        </Link>
      </main>
    </>
  )
}
