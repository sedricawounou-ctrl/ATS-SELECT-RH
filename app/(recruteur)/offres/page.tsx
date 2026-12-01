import Link from 'next/link'
import { listerMesOffres, archiverOffre, publierOffre } from '@/actions/offres'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page recruteur : liste des offres de l'entreprise avec le nombre de candidatures.
 * Accessible uniquement aux recruteurs et administrateurs connectés.
 */
export default async function MesOffresPage() {
  const { offres, error } = await listerMesOffres()

  if (error) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">Mes offres</h1>
            <p className="text-texte-secondaire mb-6">{error}</p>
            <Link
              href="/connexion"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Se connecter
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  const statutLabel: Record<string, string> = {
    brouillon: 'Brouillon',
    publiee: 'Publiée',
    archivee: 'Archivée',
  }

  const statutBadge: Record<string, string> = {
    brouillon: 'bg-secondaire/10 text-secondaire',
    publiee: 'bg-succes/10 text-succes',
    archivee: 'bg-attention/10 text-attention',
  }

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-texte-principal">Mes offres d'emploi</h1>
            <p className="text-texte-secondaire mt-1">
              Gérez vos offres : créez, modifiez, publiez ou archivez.
            </p>
          </div>

          <Link
            href="/recruteur/offres/nouvelle"
            className="inline-flex items-center gap-2 bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
          >
            + Créer une offre
          </Link>
        </div>

        {!offres || offres.length === 0 ? (
          <div className="bg-white rounded-8px border border-fond-secondaire p-8 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-texte-principal mb-2">
              Vous n'avez pas encore créé d'offre
            </h2>
            <p className="text-texte-secondaire mb-6">
              Cliquez sur "Créer une offre" pour publier votre première offre d'emploi.
            </p>
            <Link
              href="/recruteur/offres/nouvelle"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Créer ma première offre
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-8px border border-fond-secondaire shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-fond-secondaire border-b border-fond-secondaire">
                    <th className="px-4 py-3 text-sm font-semibold text-texte-principal">
                      Titre
                    </th>
                    <th className="px-4 py-3 text-sm font-semibold text-texte-principal">
                      Statut
                    </th>
                    <th className="px-4 py-3 text-sm font-semibold text-texte-principal">
                      Candidatures
                    </th>
                    <th className="px-4 py-3 text-sm font-semibold text-texte-principal text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-fond-secondaire">
                  {offres.map((offre) => (
                    <tr key={offre.id} className="hover:bg-fond-secondaire/50 transition-colors">
                      <td className="px-4 py-4">
                        <div className="font-medium text-texte-principal">{offre.titre}</div>
                        <p className="text-xs text-texte-secondaire">
                          Créée le {new Date(offre.createdAt).toLocaleDateString('fr-FR')}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`text-xs font-medium uppercase px-2 py-0.5 rounded-4px ${statutBadge[offre.statut] || statutBadge.brouillon}`}>
                          {statutLabel[offre.statut] || offre.statut}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-texte-principal">
                          {offre.nbCandidatures}
                        </span>{' '}
                        <span className="text-xs text-texte-secondaire">
                          {offre.nbCandidatures === 1 ? 'candidature' : 'candidatures'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex flex-col sm:flex-row gap-2 justify-end">
                          <Link
                            href={`/offres/${offre.id}`}
                            className="text-sm text-primaire hover:underline hover:text-primaire/90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Voir
                          </Link>
                          {offre.statut !== 'archivee' && (
                            <>
                              <Link
                                href={`/recruteur/offres/${offre.id}/modifier`}
                                className="text-sm text-texte-secondaire hover:underline ml-2 sm:ml-0 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
                              >
                                Modifier
                              </Link>
                              {offre.statut === 'brouillon' ? (
                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault()
                                    const formData = new FormData(
                                      e.target as HTMLFormElement
                                    )
                                    formData.append('offreId', offre.id)
                                    await publierOffre(formData)
                                    window.location.reload()
                                  }}
                                  className="inline ml-2 sm:ml-0"
                                >
                                  <button
                                    type="submit"
                                    className="text-xs font-medium text-succes hover:underline focus:outline-none focus:ring-2 focus:ring-succes focus:ring-offset-2 rounded"
                                  >
                                    Publier
                                  </button>
                                </form>
                              ) : (
                                <form
                                  onSubmit={async (e) => {
                                    e.preventDefault()
                                    const formData = new FormData(
                                      e.target as HTMLFormElement
                                    )
                                    formData.append('offreId', offre.id)
                                    await archiverOffre(formData)
                                    window.location.reload()
                                  }}
                                  className="inline ml-2 sm:ml-0"
                                >
                                  <button
                                    type="submit"
                                    className="text-xs font-medium text-attention hover:underline focus:outline-none focus:ring-2 focus:ring-attention focus:ring-offset-2 rounded"
                                  >
                                    Archiver
                                  </button>
                                </form>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      <PiedDePage />
    </div>
  )
}