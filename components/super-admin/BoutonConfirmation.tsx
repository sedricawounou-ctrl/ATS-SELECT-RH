'use client'

/** Bouton d'envoi de formulaire qui demande une confirmation avant d'agir. */
export function BoutonConfirmation({
  libelle,
  message,
  className,
}: {
  libelle: string
  message: string
  className?: string
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault()
      }}
    >
      {libelle}
    </button>
  )
}
