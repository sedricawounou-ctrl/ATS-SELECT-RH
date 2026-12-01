import { CarteOffre } from '@/components/offres/CarteOffre'
import { listerOffresPubliques } from '@/actions/offres'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

// La liste des offres change : la page ne doit pas être figée au moment du build.
export const dynamic = 'force-dynamic'

/**
 * Page d'accueil publique (/).
 * Affiche la liste des offres d'emploi publiées.
 * La liste est mise en cache dans Redis (TTL 5 minutes) via l'action listerOffresPubliques.
 *
 * Accessible sans compte (candidats, visiteurs).
 */
export default async function PageAccueil() {
  const { offres, error } = await listerOffresPubliques()

  if (error) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-6">Offres d'emploi</h1>
            <p className="text-texte-secondaire mb-6">{error}</p>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-texte-principal">Trouvez votre prochain emploi</h1>
          <p className="text-texte-secondaire mt-1">
            Consultez nos offres d'emploi publiées et postulez en quelques clics.
          </p>
        </div>

        {!offres || offres.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-texte-secondaire text-lg">
              Aucune offre d'emploi n'est publiée pour le moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {offres.map((offre: any) => (
              <CarteOffre
                key={offre.id}
                id={offre.id}
                titre={offre.titre}
                entreprise={offre.entreprise}
                localisation={offre.localisation}
                statut={offre.statut as 'brouillon' | 'publiee' | 'archivee'}
                imageUrl={offre.imageUrl}
              />
            ))}
          </div>
        )}
      </main>

      <PiedDePage />
    </div>
  )
}