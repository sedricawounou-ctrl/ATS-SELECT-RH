import { listerMesOffresAvecCompteur, listerCandidaturesEntreprise } from '@/actions/recruteur'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page recruteur : tableau de bord avec compteurs et vue d'ensemble.
 * Accessible uniquement aux recruteurs et administrateurs connectés.
 */
export default async function TableauDeBordPage() {
  const { offres, error: offresError } = await listerMesOffresAvecCompteur()
  const { candidatures, error: candidaturesError } = await listerCandidaturesEntreprise()

  const offresListe = offres || []
  const candidaturesListe = candidatures || []

  if (offresError || candidaturesError) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">Tableau de bord</h1>
            <p className="text-texte-secondaire mb-6">
              {offresError || candidaturesError}
            </p>
            <a
              href={String((offresError || candidaturesError) ?? '').includes('abonnement') ? '/abonnement' : '/'}
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              {String((offresError || candidaturesError) ?? '').includes('abonnement') ? "Voir l'abonnement" : "Retour à l'accueil"}
            </a>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  const nbOffresPubliees = offresListe.filter((o) => o.statut === 'publiee').length
  const nbCandidaturesRecues = candidaturesListe.length
  const nbCandidaturesATraiter = candidaturesListe.filter(
    (c) => c.statut === 'À traiter'
  ).length

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-texte-principal">Tableau de bord</h1>
          <p className="text-texte-secondaire mt-1">
            Vue d'ensemble de votre activité de recrutement.
          </p>
        </div>

        {/* Cartes résumées (compteurs) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <p className="text-xs font-medium text-texte-secondaire uppercase tracking-wider mb-2">
              Offres publiées
            </p>
            <p className="text-3xl font-bold text-texte-principal">
              {nbOffresPubliees}
            </p>
          </div>
          <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <p className="text-xs font-medium text-texte-secondaire uppercase tracking-wider mb-2">
              Candidatures reçues
            </p>
            <p className="text-3xl font-bold text-texte-principal">
              {nbCandidaturesRecues}
            </p>
          </div>
          <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <p className="text-xs font-medium text-texte-secondaire uppercase tracking-wider mb-2">
              À traiter (priorité)
            </p>
            <p className="text-3xl font-bold text-texte-principal text-information">
              {nbCandidaturesATraiter}
            </p>
          </div>
        </div>

        {/* Liste des offres de l'entreprise */}
        <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-fond-secondaire">
            <h2 className="text-lg font-semibold text-texte-principal">
              Vos offres
            </h2>
          </div>

          {!offresListe || offresListe.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-texte-secondaire">
                Vous n'avez pas encore créé d'offre.
              </p>
              <a
                href="/offres/nouvelle"
                className="mt-4 inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Créer une offre
              </a>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left divide-y divide-fond-secondaire">
                <thead className="bg-fond-secondaire">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                      Titre
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                      Candidatures
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-fond-secondaire">
                  {offresListe.map((o) => (
                    <tr key={o.id} className="hover:bg-fond-secondaire/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-texte-principal">
                        {o.titre}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium uppercase px-2 py-1 rounded-4px ${
                            o.statut === 'publiee'
                              ? 'bg-succes/10 text-succes'
                              : o.statut === 'archivee'
                                ? 'bg-attention/10 text-attention'
                                : 'bg-secondaire/10 text-secondaire'
                          }`}
                        >
                          {o.statut === 'publiee' ? 'Publiée' : o.statut === 'archivee' ? 'Archivée' : 'Brouillon'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-texte-principal">
                        {o.nbCandidatures}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <a
                          href={`/candidatures?offre=${o.id}`}
                          className="text-sm text-primaire hover:underline hover:text-primaire/90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
                        >
                          Voir les candidatures
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}