import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useRevalidator, useRouteError } from 'react-router'
import { PageHeader } from './PageHeader'
import { useOnline } from './useOnline'

/** Adresse inconnue (route `*` ou 404 d'un loader), pas de connexion, ou erreur inattendue. */
export function ErrorPage() {
  const error = useRouteError()
  const notFound = error == null || (isRouteErrorResponse(error) && error.status === 404)
  if (!notFound) return <FailedPage />

  return (
    <Message title="Page introuvable" link={{ to: '/', label: 'Voir les recettes' }}>
      Cette page n'existe pas, ou n'existe plus.
    </Message>
  )
}

/** Nouvel essai au retour du réseau, ou à la demande : l'APK n'a pas de bouton pour recharger. */
function FailedPage() {
  const online = useOnline()
  const { revalidate } = useRevalidator()

  useEffect(() => {
    window.addEventListener('online', revalidate)
    return () => window.removeEventListener('online', revalidate)
  }, [revalidate])

  if (!online) {
    return (
      <Message title="Hors-ligne" link={{ to: '/favorites', label: 'Voir les favoris' }}>
        Cette page demande une connexion. Vos favoris restent disponibles.
      </Message>
    )
  }

  return (
    <Message title="Oups" link={{ to: '/favorites', label: 'Voir les favoris' }} onRetry={revalidate}>
      Quelque chose s'est mal passé. Vérifiez votre connexion, puis réessayez.
    </Message>
  )
}

type MessageProps = {
  title: string
  link: { to: string; label: string }
  children: string
  onRetry?: () => void
}

function Message({ title, link, children, onRetry }: MessageProps) {
  return (
    <>
      <PageHeader title={title} />
      <main className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-8 text-lg md:px-16">
        <p>{children}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-12 rounded-full border-2 border-current px-6 font-bold"
          >
            Réessayer
          </button>
        )}
        <Link to={link.to} className="flex min-h-12 items-center rounded-full bg-sun px-6 font-bold text-ink">
          {link.label}
        </Link>
      </main>
    </>
  )
}
