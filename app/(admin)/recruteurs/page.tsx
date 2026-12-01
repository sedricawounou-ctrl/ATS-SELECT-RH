import { createSupabaseServerClient } from '@/lib/supabase'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ajouterRecruteur, supprimerRecruteur } from '@/actions/recruteurs-admin'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

export const dynamic = 'force-dynamic'

export default async function RecruteursAdminPage() {
  const supabase = createSupabaseServerClient()
  const cookieStore = await cookies()
  const session = await supabase.auth.getUser()

  if (!session.data.user) {
    redirect('/connexion')
  }

  const { data: user } = await supabase
    .from('utilisateurs')
    .select('role, entreprise_id')
    .eq('id', session.data.user.id)
    .single()

  if (!user || user.role !== 'administrateur' || !user.entreprise_id) {
    redirect('/connexion?error=Accès non autorisé')
  }

  // Récupérer les recruteurs de l'entreprise
  const { data: recruteurs } = await supabase
    .from('utilisateurs')
    .select('*')
    .eq('entreprise_id', user.entreprise_id)
    .in('role', ['recruteur', 'administrateur'])
    .order('nom_complet')

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-6">Gestion des recruteurs</h1>

        {/* Formulaire d'ajout */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Ajouter un nouveau recruteur</h2>
          <form action={ajouterRecruteur} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="nom" className="block text-sm font-medium text-texte-principal mb-1">
                Nom complet
              </label>
              <input
                type="text"
                name="nom"
                id="nom"
                required
                placeholder="Prénom Nom"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-texte-principal mb-1">
                Adresse email
              </label>
              <input
                type="email"
                name="email"
                id="email"
                required
                placeholder="recruteur@entreprise.com"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-texte-principal mb-1">
                Mot de passe provisoire
              </label>
              <input
                type="password"
                name="password"
                id="password"
                required
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                className="inline-flex justify-center rounded-4px border border-transparent bg-primaire py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Créer le compte recruteur
              </button>
            </div>
          </form>
        </div>

        {/* Liste des recruteurs */}
        <div className="bg-white rounded-8px border border-fond-secondaire overflow-hidden shadow-sm">
          <div className="p-6 border-b border-fond-secondaire">
            <h2 className="text-lg font-semibold text-texte-principal">Équipe de recrutement</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-fond-secondaire">
              <thead className="bg-fond-secondaire">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                    Nom
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                    Rôle
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-texte-secondaire uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fond-secondaire">
                {recruteurs && recruteurs.length > 0 ? (
                  recruteurs.map((rec) => (
                    <tr key={rec.id} className="hover:bg-fond-secondaire/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-texte-principal">
                        {rec.nom_complet}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-texte-secondaire">
                        {rec.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-texte-secondaire capitalize">
                        {rec.role}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {session.data.user && rec.id !== session.data.user.id && (
                          <form
                            action={async (formData: FormData) => {
                              'use server'
                              await supprimerRecruteur(rec.id)
                            }}
                          >
                            <button
                              type="submit"
                              className="text-attention hover:text-attention/80 focus:outline-none focus:ring-2 focus:ring-attention focus:ring-offset-2 rounded"
                            >
                              Supprimer
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-center text-sm text-texte-secondaire">
                      Aucun recruteur trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}