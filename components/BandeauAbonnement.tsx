import Link from 'next/link'
import type { ResumeAbonnement } from '@/lib/abonnement'

function pluriel(n: number, mot: string) {
  return `${n} ${mot}${n > 1 ? 's' : ''}`
}

/**
 * Bandeau d'information sur l'essai gratuit / l'abonnement.
 * N'apparaît que si l'abonnement est exigé sur la plateforme.
 */
export function BandeauAbonnement({
  abonnement,
  role,
  estSuperAdmin,
}: {
  abonnement: ResumeAbonnement | null
  role: string | null
  estSuperAdmin: boolean
}) {
  if (!abonnement || !abonnement.requis || estSuperAdmin) return null
  if (role !== 'recruteur' && role !== 'administrateur') return null

  const estAdmin = role === 'administrateur'
  const jours = abonnement.jours_restants ?? 0

  let classes = ''
  let texte = ''
  let lien = ''

  if (abonnement.etat === 'expire') {
    classes = 'bg-red-50 border-red-200 text-red-800'
    texte = estAdmin
      ? "Votre période d'essai ou votre abonnement est terminé : abonnez-vous pour continuer à recruter."
      : "L'abonnement de votre entreprise est terminé. Demandez à votre administrateur de le renouveler."
    lien = estAdmin ? "S'abonner" : ''
  } else if (abonnement.etat === 'essai') {
    classes = 'bg-blue-50 border-blue-200 text-blue-900'
    texte = `Essai gratuit : il vous reste ${pluriel(jours, 'jour')}.`
    lien = estAdmin ? "Voir l'abonnement" : ''
  } else if (abonnement.etat === 'abonne' && jours <= 5) {
    classes = 'bg-yellow-50 border-yellow-200 text-yellow-900'
    texte = `Votre abonnement expire dans ${pluriel(jours, 'jour')}.`
    lien = estAdmin ? 'Renouveler' : ''
  } else {
    return null
  }

  return (
    <div role="status" className={`border-b px-4 py-2 text-sm ${classes}`}>
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <p>{texte}</p>
        {lien && (
          <Link href="/abonnement" className="font-semibold underline whitespace-nowrap">
            {lien}
          </Link>
        )}
      </div>
    </div>
  )
}
