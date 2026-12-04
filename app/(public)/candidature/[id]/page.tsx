import { getOffrePublique } from '@/actions/offres'
import FormulaireCandidature from '@/components/candidatures/FormulaireCandidature'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import Link from 'next/link'

/**
 * Page publique de candidature à une offre (/candidature/[id]).
 *
 * Affiche le formulaire de candidature lié à l'offre dont l'identifiant est [id].
 * Accessible sans compte. Si l'offre n'existe pas ou n'est pas publiée,
 * un message indique que l'offre n'est plus disponible.
 *
 * Contrainte du cahier des charges : depuis cette page, le candidat n'a PAS
 * accès au tableau de bord ni à la liste des autres offres.
 * L'en-tête est minimal (juste le logo et un lien retour).
 */
export default async function CandidaturePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const offre = await getOffrePublique(id)

  if (!offre) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">
              Cette offre n'est plus disponible
            </h1>
            <p className="text-texte-secondaire mb-6">
              L'offre n'existe pas ou n'est plus publiée.
            </p>
            <Link
              href="/"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Retour à la liste des offres
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      {/* En-tête minimal pour la page de candidature */}
      <header className="bg-white border-b border-fond-secondaire sticky top-0 z-10" role="banner">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link
              href={`/offres/${offre.id}`}
              className="flex items-center gap-2 text-texte-secondaire hover:text-primaire focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
              aria-label={`Retour à l'offre : ${offre.titre}`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <span className="text-xl font-bold text-primaire">ATS Select RH</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-texte-principal">
            Postuler à : {offre.titre}
          </h1>
          <p className="text-texte-secondaire mt-1">
            {offre.entreprise} — {offre.localisation}
          </p>
        </div>

        <FormulaireCandidature offreId={offre.id} />
      </main>

      <PiedDePage />
    </div>
  )
}