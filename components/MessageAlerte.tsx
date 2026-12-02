/**
 * Affiche un message d'erreur ou de confirmation passé dans l'URL
 * (?error=... ou ?message=...) par les actions serveur.
 */
export function MessageAlerte({
  erreur,
  message,
}: {
  erreur?: string
  message?: string
}) {
  if (!erreur && !message) return null
  const estErreur = Boolean(erreur)
  return (
    <div
      role={estErreur ? 'alert' : 'status'}
      className={
        estErreur
          ? 'mb-4 rounded-4px border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700'
          : 'mb-4 rounded-4px border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700'
      }
    >
      {erreur ?? message}
    </div>
  )
}
