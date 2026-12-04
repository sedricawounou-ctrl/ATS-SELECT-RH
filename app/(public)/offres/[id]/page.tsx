import Link from 'next/link'
import { getOffrePublique } from '@/actions/offres'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page publique de détail d'une offre (/offres/[id]).
 * Affiche le titre, la description, la localisation, l'image récapitulative,
 * les critères obligatoires et un bouton "Postuler à cette offre".
 *
 * Accessible sans compte. Si l'offre n'existe pas ou n'est pas publiée,
 * un message indique que l'offre n'est plus disponible.
 */
export default async function OffreDetailPage({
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
      <EnTetePage />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-texte-secondaire mb-6 hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
        >
          <svg
            className="w-4 h-4"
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
          Retour aux offres
        </Link>

        {offre.imageUrl ? (
          <div className="mb-6 rounded-6px overflow-hidden bg-fond-secondaire shadow-sm">
            <img
              src={offre.imageUrl}
              alt={`Image de l'offre : ${offre.titre}`}
              className="w-full h-48 object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : null}

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-texte-principal mb-1">
              {offre.titre}
            </h1>
            <p className="text-lg text-texte-secondaire mb-2">{offre.entreprise}</p>
            <p className="text-sm flex items-center gap-1.5 text-texte-principal mb-6">
              <span className="text-primaire" aria-hidden="true">📍</span> {offre.localisation}
            </p>

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-texte-principal mb-3">
                Description du poste
              </h2>
              <div className="prose prose-sm max-w-none text-texte-secondaire leading-relaxed">
                {offre.description.split('\n').map((ligne: string, i: number) => (
                  <p key={i} className="mb-3">
                    {ligne}
                  </p>
                ))}
              </div>
            </div>

            {offre.criteres && offre.criteres.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-texte-principal mb-3">
                  Critères obligatoires de sélection
                </h2>
                <ul className="space-y-2" role="list">
                  {offre.criteres.map((critere) => (
                    <li key={critere.id} className="flex items-start gap-3">
                      <span className="mt-0.5 text-succes" aria-hidden="true">✓</span>
                      <span className="text-texte-principal">
                        <span className="font-medium">{critere.libelle} :</span>{' '}
                        {critere.valeur}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="w-full lg:w-72 flex-shrink-0">
            <div className="bg-white rounded-8px border border-fond-secondaire p-5 shadow-sm sticky top-24">
              <h3 className="text-base font-semibold text-texte-principal mb-3">
                Postuler à cette offre
              </h3>
              <p className="text-sm text-texte-secondaire mb-4">
                Remplissez le formulaire de candidature pour postuler à ce poste.
                Votre CV est obligatoire.
              </p>
              <Link
                href={`/candidature/${offre.id}`}
                className="w-full inline-block text-center bg-primaire text-white text-sm font-medium px-4 py-3 rounded-4px hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Postuler à cette offre
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}