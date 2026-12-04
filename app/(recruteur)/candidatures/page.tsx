import { listerCandidaturesEntreprise, listerMesOffresAvecCompteur } from '@/actions/recruteur'
import { TableauCandidatures } from '@/components/candidatures/TableauCandidatures'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

type Statut = 'À traiter' | 'Entretien' | 'Accepté' | 'Refusé'

interface OffreAvecCompteur {
  id: string
  titre: string
  statut: string
  nbCandidatures: number
  createdAt: string
}

/**
 * Page recruteur : liste de toutes les candidatures de l'entreprise,
 * avec filtres par offre et par statut.
 * Accessible uniquement aux recruteurs et administrateurs connectés.
 */
export default async function CandidaturesPage({
  searchParams,
}: {
  searchParams: Promise<{ offre_id?: string; offre?: string; statut?: string }>
}) {
  const params = await searchParams
  const offre_id = params.offre_id || params.offre || undefined
  const statut = params.statut as Statut | undefined

  const { candidatures, error: candidaturesError } = await listerCandidaturesEntreprise(
    offre_id,
    statut
  )
  const { offres, error: offresError } = await listerMesOffresAvecCompteur()

  const candidaturesListe = candidatures || []
  const offresListe = offres || []

  if (candidaturesError || offresError) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">Candidatures</h1>
            <p className="text-texte-secondaire mb-6">
              {candidaturesError || offresError}
            </p>
            <a
              href={String((candidaturesError || offresError) ?? '').includes('abonnement') ? '/abonnement' : '/'}
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              {String((candidaturesError || offresError) ?? '').includes('abonnement') ? "Voir l'abonnement" : "Retour à l'accueil"}
            </a>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  const statutOptions: Statut[] = ['À traiter', 'Entretien', 'Accepté', 'Refusé']

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-texte-principal">Toutes les candidatures</h1>
          <p className="text-texte-secondaire mt-1">
            Consultez les candidatures reçues pour les offres de votre entreprise.
          </p>
        </div>

        {/* Filtres */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-8">
          <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="col-span-1 sm:col-span-2 lg:col-span-3">
              <label htmlFor="offre_id" className="block text-sm font-medium text-texte-principal mb-1">
                Filtrer par offre
              </label>
              <select
                id="offre_id"
                name="offre_id"
                defaultValue={offre_id || ''}
                className="w-full px-3 py-2 border border-fond-secondaire rounded-4px text-sm focus:border-primaire focus:ring-1 focus:ring-primaire outline-none bg-white"
              >
                <option value="">Toutes les offres</option>
                {(offresListe || []).map((o: OffreAvecCompteur) => (
                  <option key={o.id} value={o.id}>
                    {o.titre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="statut" className="block text-sm font-medium text-texte-principal mb-1">
                Filtrer par statut
              </label>
              <select
                id="statut"
                name="statut"
                defaultValue={statut || ''}
                className="w-full px-3 py-2 border border-fond-secondaire rounded-4px text-sm focus:border-primaire focus:ring-1 focus:ring-primaire outline-none bg-white"
              >
                <option value="">Tous les statuts</option>
                {statutOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Appliquer
              </button>
            </div>
          </form>
        </div>

        {/* Tableau des candidatures */}
        <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-hidden">
          {!candidaturesListe || candidaturesListe.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-texte-secondaire">
                Aucune candidature ne correspond à ces filtres.
              </p>
            </div>
          ) : (
            <TableauCandidatures candidatures={candidaturesListe} />
          )}
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}