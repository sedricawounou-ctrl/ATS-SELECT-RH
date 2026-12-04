import { createSupabaseServerClient } from '@/lib/supabase'

/**
 * Page de confirmation de candidature (/candidature/[id]/confirmation).
 *
 * Affiche :
 *   - un message de confirmation ("Votre candidature a bien été enregistrée")
 *   - l'identifiant de la candidature
 *   - si le candidat est présélectionné ou non
 *
 * Contrainte du cahier des charges : depuis cette page, le candidat n'a PAS
 * accès au tableau de bord ni à la liste des autres offres (aucun lien vers
 * ces pages n'est affiché ici).
 *
 * Le [id] de l'URL est l'identifiant de la candidature.
 */
export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = createSupabaseServerClient()

  const { data: candidature, error } = await supabase
    .from('candidatures')
    .select('id, statut, preselection, created_at')
    .eq('id', id)
    .single()

  if (error || !candidature) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 bg-fond-secondaire">
        <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
          <h1 className="text-2xl font-bold text-texte-principal mb-4">
            Candidature introuvable
          </h1>
          <p className="text-texte-secondaire mb-6">
            Impossible de trouver cette candidature. Vérifiez le lien de confirmation.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-fond-secondaire">
      <header className="bg-white border-b border-fond-secondaire sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <a
              href="/"
              className="flex items-center gap-2 text-xl font-bold text-primaire"
            >
              ATS Select RH
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-8px border border-fond-secondaire p-8 shadow-sm text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <span className="text-succes font-bold text-2xl">✓</span>
            <h1 className="text-2xl font-bold text-texte-principal">
              Votre candidature a bien été enregistrée
            </h1>
          </div>

          <p className="text-texte-secondaire mb-6">
            Merci pour votre intérêt. Votre candidature a été prise en compte
            par notre équipe.
          </p>

          <div className="space-y-3 mb-8 text-left">
            <div className="flex justify-between items-center pb-2 border-b border-fond-secondaire">
              <span className="text-texte-secondaire">Numéro de candidature</span>
              <span className="font-mono font-medium text-texte-principal">
                {candidature.id}
              </span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-fond-secondaire">
              <span className="text-texte-secondaire">Statut</span>
              <span className="text-texte-principal">
                {candidature.statut === 'a_traiter' ? 'À traiter' : candidature.statut}
              </span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-fond-secondaire">
              <span className="text-texte-secondaire">Présélection</span>
              <span
                className={`font-medium ${
                  candidature.preselection ? 'text-succes' : 'text-texte-secondaire'
                }`}
              >
                {candidature.preselection ? 'Oui — vous êtes présélectionné' : 'Non — votre candidature est en attente de traitement'}
              </span>
            </div>
          </div>

          <p className="text-sm text-texte-secondaire mb-8">
            Vous serez contacté si votre profil est retenu pour la suite du processus de recrutement.
          </p>

          <div className="mt-8 pt-6 border-t border-fond-secondaire text-xs text-texte-secondaire">
            <p>
              Cette page est votre seule confirmation. Depuis ici, vous n'avez pas accès au tableau de
              bord ni à la liste des autres offres.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
