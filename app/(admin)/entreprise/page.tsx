import { createSupabaseServerClient } from '@/lib/supabase'
import { getUtilisateurConnecte } from '@/lib/session'
import { redirect } from 'next/navigation'
import LienPaiement from '@/components/ui/LienPaiement'
import { ajouterLienPaiement, supprimerLienPaiement } from '@/actions/liens-paiement'
import { modifierEntreprise } from '@/actions/entreprise'
import { MessageAlerte } from '@/components/MessageAlerte'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

export const dynamic = 'force-dynamic'

export default async function EntrepriseAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const { error, message } = await searchParams

  const supabase = createSupabaseServerClient()
  const user = await getUtilisateurConnecte()

  if (!user) {
    redirect('/connexion')
  }

  if (user.role !== 'administrateur' || !user.entreprise_id) {
    redirect('/connexion?error=Accès non autorisé')
  }

  // Récupérer les informations de l'entreprise
  const { data: entreprise } = await supabase
    .from('entreprises')
    .select('*')
    .eq('id', user.entreprise_id)
    .single()

  // Récupérer les liens de paiement
  const { data: liens } = await supabase
    .from('liens_paiement')
    .select('*')
    .eq('entreprise_id', user.entreprise_id)
    .order('titre')

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-6">Paramètres de l'entreprise</h1>

        <MessageAlerte erreur={error} message={message} />

        {/* Informations de l'entreprise */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Informations générales</h2>
          <form action={modifierEntreprise} className="space-y-4">
            <div>
              <label htmlFor="nom" className="block text-sm font-medium text-texte-principal mb-1">
                Nom de l'entreprise
              </label>
              <input id="nom" name="nom" type="text" required defaultValue={entreprise?.nom ?? ''} className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors" />
            </div>
            <div>
              <label htmlFor="site_web" className="block text-sm font-medium text-texte-principal mb-1">
                Site web
              </label>
              <input id="site_web" name="site_web" type="url" placeholder="https://www.exemple.com" defaultValue={entreprise?.site_web ?? ''} className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors" />
            </div>
            <div>
              <label htmlFor="adresse" className="block text-sm font-medium text-texte-principal mb-1">
                Adresse
              </label>
              <input id="adresse" name="adresse" type="text" defaultValue={entreprise?.adresse ?? ''} className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors" />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex justify-center rounded-4px border border-transparent bg-primaire py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>

        {/* Gestion des liens de paiement */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">Liens de paiement (Agrégateur)</h2>
          <p className="text-sm text-texte-secondaire mb-6">
            Ajoutez ici les liens fournis par votre agrégateur de paiement. Ils seront accessibles et cliquables pour vos clients.
          </p>

          {/* Formulaire d'ajout */}
          <form action={ajouterLienPaiement} className="mb-6 p-4 bg-fond-secondaire rounded-6px border border-fond-secondaire">
            <h3 className="text-sm font-medium text-texte-principal mb-3">Ajouter un nouveau lien</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="titre" className="block text-sm font-medium text-texte-principal mb-1">
                  Titre du lien
                </label>
                <input
                  type="text"
                  name="titre"
                  id="titre"
                  required
                  placeholder="Ex: Paiement Facture Standard"
                  className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
                />
              </div>
              <div>
                <label htmlFor="url_lien" className="block text-sm font-medium text-texte-principal mb-1">
                  URL du lien (Agrégateur)
                </label>
                <input
                  type="url"
                  name="url_lien"
                  id="url_lien"
                  required
                  placeholder="https://agregator.com/pay/..."
                  className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="inline-flex justify-center rounded-4px border border-transparent bg-primaire py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Ajouter le lien
              </button>
            </div>
          </form>

          {/* Liste des liens */}
          <div className="space-y-4">
            {liens && liens.length > 0 ? (
              liens.map((lien) => (
                <div key={lien.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <LienPaiement
                    id={lien.id}
                    titre={lien.titre}
                    urlLien={lien.url_lien}
                    isEditable={true}
                  />
                  <form
                    action={async (formData: FormData) => {
                      'use server'
                      await supprimerLienPaiement(lien.id)
                    }}
                    className="sm:ml-auto"
                  >
                    <button
                      type="submit"
                      className="text-attention hover:text-attention/80 p-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-attention focus:ring-offset-2 rounded"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
              ))
            ) : (
              <p className="text-sm text-texte-secondaire italic">Aucun lien de paiement configuré pour le moment.</p>
            )}
          </div>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}