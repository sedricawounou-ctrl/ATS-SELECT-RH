import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BadgeStatut, BadgePreselection } from '@/components/ui/BadgeStatut'
import { createSupabaseServerClient } from '@/lib/supabase'
import {
  genererURLSigneeCV,
  genererURLSigneeLettre,
} from '@/lib/storage'
import { changerStatutCandidature } from '@/actions/statut'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Libellés d'affichage pour chaque statut stocké en base de données.
 */
const STATUT_LABELS: Record<string, string> = {
  a_traiter: 'À traiter',
  entretien: 'Entretien',
  accepte: 'Accepté',
  refuse: 'Refusé',
}

interface HistoriqueStatut {
  id: string
  ancien_statut: string | null
  nouveau_statut: string
  commentaire: string | null
  recruteur_id: string | null
  created_at: string
  utilisateurs: { nom_complet: string | null; email: string | null } | null
}

interface DonneesCandidature {
  id: string
  nom: string
  email: string
  telephone: string | null
  cv_url: string | null
  lettre_url: string | null
  preselection: boolean
  statut: string
  created_at: string
  offre_id: string
  offres: { id: string; titre: string; entreprise_id: string } | null
}

/**
 * Récupère l'utilisateur connecté (profil) depuis la session Supabase.
 */
async function getUtilisateurConnecte() {
  const supabase = createSupabaseServerClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  const { data: profil } = await supabase
    .from('utilisateurs')
    .select('id, email, nom_complet, role, entreprise_id')
    .eq('id', user.id)
    .single()

  return profil ?? null
}

/**
 * Vérifie que l'utilisateur connecté est un recruteur ou administrateur.
 */
async function verifierDroitsRecruteur(utilisateur: {
  role: string | null
  entreprise_id: string | null
}) {
  if (
    utilisateur.role !== 'recruteur' &&
    utilisateur.role !== 'administrateur'
  ) {
    throw new Error(
      "Seul un recruteur ou un administrateur peut accéder à cette fiche candidat."
    )
  }
  if (!utilisateur.entreprise_id) {
    throw new Error('Vous devez appartenir à une entreprise pour accéder à cette fiche.')
  }
}

/**
 * Server Action utilisée par le formulaire de téléchargement de fichier.
 * Génère une URL signée (CV ou lettre) et redirige le navigateur vers celle-ci.
 * Doit retourner Promise<void> pour être utilisée dans <form action={...}>.
 */
async function telechargerFichier(formData: FormData) {
  const bucket = (formData.get('bucket') as string) || ''
  const chemin = (formData.get('chemin') as string) || ''

  if (!chemin) {
    throw new Error('Fichier introuvable.')
  }

  let signedUrl: string
  if (bucket === 'cvs') {
    signedUrl = await genererURLSigneeCV(chemin)
  } else {
    signedUrl = await genererURLSigneeLettre(chemin)
  }

  redirect(signedUrl)
}

/**
 * Server Action utilisée par le formulaire de changement de statut.
 * Appelle changerStatutCandidature puis rafraîchit la page.
 */
async function mettreAJourStatut(formData: FormData, id: string) {
  const candidatureId = (formData.get('candidatureId') as string) || id
  const nouveauStatutLibelle = (formData.get('nouveauStatutLibelle') as string) || ''
  const commentaire = (formData.get('commentaire') as string) || ''
  const recruteurId = (formData.get('recruteurId') as string) || ''

  const result = await changerStatutCandidature(
    candidatureId,
    nouveauStatutLibelle,
    commentaire,
    recruteurId
  )

  if (!result.success) {
    throw new Error(result.erreur || 'Erreur lors de la mise à jour du statut.')
  }

  redirect(`/candidatures/${id}`)
}

/**
 * Page détaillée d'un candidat : /candidatures/[id]
 * Accessible uniquement aux recruteurs et administrateurs connectés.
 */
export default async function CandidatureDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string }
}) {
  const { id } = await (Promise.resolve(params) as Promise<{ id: string }>)

  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur) {
    redirect('/connexion')
  }

  try {
    await verifierDroitsRecruteur(utilisateur)
  } catch {
    redirect('/connexion')
  }

  const supabase = createSupabaseServerClient()

  // --------------------------------------------------------------------------
  // 1. Récupération de la candidature avec l'offre concernée
  //    (vérification serveur : le recruteur doit appartenir à la même entreprise)
  // --------------------------------------------------------------------------
  const { data: candidature, error: fetchError } = await supabase
    .from('candidatures')
    .select(
      `
      id, nom, email, telephone, cv_url, lettre_url, preselection, statut,
      created_at, offre_id,
      offres ( id, titre, entreprise_id )
    `
    )
    .eq('id', id)
    .single()

  if (fetchError || !candidature) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">
              Candidature introuvable
            </h1>
            <p className="text-texte-secondaire mb-6">
              Cette candidature n'existe pas ou vous n'y avez pas accès.
            </p>
            <Link
              href="/recruteur/candidatures"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Retour aux candidatures
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  const c = candidature as unknown as DonneesCandidature

  const entrepriseId = c.offres?.entreprise_id ?? null
  if (
    !utilisateur.entreprise_id ||
    utilisateur.entreprise_id !== entrepriseId
  ) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">
              Accès non autorisé
            </h1>
            <p className="text-texte-secondaire mb-6">
              Vous ne pouvez consulter que les candidatures de votre entreprise.
            </p>
            <Link
              href="/recruteur/candidatures"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Retour aux candidatures
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  // --------------------------------------------------------------------------
  // 2. Historique des changements de statut
  // --------------------------------------------------------------------------
  const { data: historique } = await supabase
    .from('historique_statuts')
    .select(
      `
      id, ancien_statut, nouveau_statut, commentaire, recruteur_id, created_at,
      utilisateurs ( nom_complet, email )
    `
    )
    .eq('candidature_id', id)
    .order('created_at', { ascending: false })

  const historiqueListe = (historique || []) as unknown as HistoriqueStatut[]

  // --------------------------------------------------------------------------
  // 3. Section de changement de statut
  // --------------------------------------------------------------------------
  const statutActuel = STATUT_LABELS[c.statut] || c.statut

  // Actions liées à cet identifiant de candidature (fermetures sur `id`)
  const actionTelecharger = telechargerFichier
  const actionStatut = (formData: FormData) => mettreAJourStatut(formData, id)

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-texte-principal">
              {c.nom}
            </h1>
            <p className="text-texte-secondaire">
              {c.offres?.titre || 'Offre'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <BadgePreselection presel={c.preselection} />
            <BadgeStatut statut={statutActuel as any} />
          </div>
        </div>

        {/* Cartes d'informations : coordonnées, offre, fichiers */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Coordonnées */}
          <div className="lg:col-span-2 bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              Coordonnées du candidat
            </h2>
            <dl className="space-y-3">
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Email
                </dt>
                <dd className="text-sm text-texte-principal">
                  {c.email}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Téléphone
                </dt>
                <dd className="text-sm text-texte-principal">
                  {c.telephone || 'Non renseigné'}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Offre concernée
                </dt>
                <dd className="text-sm text-texte-principal">
                  {c.offres?.titre || '—'}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Statut actuel
                </dt>
                <dd className="text-sm text-texte-principal">
                  {statutActuel}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Présélection automatique
                </dt>
                <dd className="text-sm text-texte-principal">
                  {c.preselection ? 'Oui' : 'Non'}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-24 text-sm text-texte-secondaire font-medium">
                  Date de candidature
                </dt>
                <dd className="text-sm text-texte-principal">
                  {new Date(c.created_at).toLocaleDateString('fr-FR')}
                </dd>
              </div>
            </dl>
          </div>

          {/* Fichiers : CV + lettre */}
          <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              Documents
            </h2>

            {/* CV — toujours téléchargeable */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-texte-principal mb-2">
                CV du candidat
              </h3>
              {c.cv_url ? (
                <form action={actionTelecharger} className="flex items-center gap-2">
                  <input type="hidden" name="bucket" value="cvs" />
                  <input type="hidden" name="chemin" value={c.cv_url} />
                  <button
                    type="submit"
                    className="flex items-center gap-2 bg-primaire text-white text-sm font-medium px-4 py-2 rounded-4px hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                  >
                    Télécharger le CV
                  </button>
                </form>
              ) : (
                <p className="text-sm text-texte-secondaire">
                  Aucun CV disponible.
                </p>
              )}
            </div>

            {/* Lettre de motivation — uniquement si présélectionné */}
            <div>
              <h3 className="text-sm font-medium text-texte-principal mb-2">
                Lettre de motivation
              </h3>
              {c.preselection ? (
                c.lettre_url ? (
                  <form action={actionTelecharger} className="flex items-center gap-2">
                    <input type="hidden" name="bucket" value="lettres-motivation" />
                    <input type="hidden" name="chemin" value={c.lettre_url} />
                    <button
                      type="submit"
                      className="flex items-center gap-2 bg-primaire text-white text-sm font-medium px-4 py-2 rounded-4px hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                    >
                      Voir la lettre de motivation
                    </button>
                  </form>
                ) : (
                  <p className="text-sm text-texte-secondaire">
                    Aucune lettre de motivation n'a été fournie.
                  </p>
                )
              ) : (
                <div className="rounded-4px bg-information/10 border border-information/20 p-4 text-sm text-information">
                  La lettre de motivation n'est accessible que pour les candidats présélectionnés.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section changement de statut */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm mb-8">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">
            Changer le statut de la candidature
          </h2>
          <p className="text-sm text-texte-secondaire mb-4">
            Statut actuel : <span className="font-medium">{statutActuel}</span>
          </p>

          <form action={actionStatut}>
            <input type="hidden" name="candidatureId" value={id} />
            <input
              type="hidden"
              name="recruteurId"
              value={utilisateur.id}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="nouveauStatut" className="block text-sm font-medium text-texte-principal mb-1">
                  Nouveau statut
                </label>
                <select
                  id="nouveauStatut"
                  name="nouveauStatutLibelle"
                  defaultValue={statutActuel}
                  className="w-full px-3 py-2 border border-fond-secondaire rounded-4px text-sm focus:border-primaire focus:ring-1 focus:ring-primaire outline-none bg-white"
                >
                  <option value="À traiter">À traiter</option>
                  <option value="Entretien">Entretien</option>
                  <option value="Accepté">Accepté</option>
                  <option value="Refusé">Refusé</option>
                </select>
              </div>
              <div>
                <label htmlFor="commentaire" className="block text-sm font-medium text-texte-principal mb-1">
                  Commentaire (optionnel)
                </label>
                <textarea
                  id="commentaire"
                  name="commentaire"
                  rows={2}
                  className="w-full px-3 py-2 border border-fond-secondaire rounded-4px text-sm focus:border-primaire focus:ring-1 focus:ring-primaire outline-none bg-white"
                  placeholder="Ajouter un commentaire sur ce changement de statut..."
                ></textarea>
              </div>
            </div>

            <button
              type="submit"
              className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Mettre à jour le statut
            </button>
          </form>
        </div>

        {/* Historique des changements de statut */}
        <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-texte-principal mb-4">
            Historique des changements de statut
          </h2>

          {historiqueListe.length === 0 ? (
            <p className="text-sm text-texte-secondaire">
              Aucun changement de statut n'a encore été enregistré pour cette candidature.
            </p>
          ) : (
            <ul className="space-y-3 divide-y divide-fond-secondaire">
              {historiqueListe.map((h) => {
                const ancienLabel =
                  h.ancien_statut && STATUT_LABELS[h.ancien_statut]
                    ? STATUT_LABELS[h.ancien_statut]
                    : h.ancien_statut || '—'
                const nouveauLabel =
                  STATUT_LABELS[h.nouveau_statut] || h.nouveau_statut
                const utilisateursRaw = h.utilisateurs as
                  | { nom_complet: string | null; email: string | null }[]
                  | { nom_complet: string | null; email: string | null }
                  | null
                const utilisateurObjet = Array.isArray(utilisateursRaw)
                  ? utilisateursRaw[0]
                  : utilisateursRaw
                const recruteurNom =
                  utilisateurObjet?.nom_complet ||
                  utilisateurObjet?.email ||
                  'Inconnu'
                const date = new Date(h.created_at).toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })

                return (
                  <li key={h.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2">
                    <div className="flex flex-col sm:flex-row gap-2 text-sm">
                      <span className="font-medium text-texte-principal">{date}</span>
                      <span className="text-texte-secondaire">
                        — {recruteurNom}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 text-sm text-texte-principal">
                      <span>{ancienLabel}</span>
                      <span className="text-succes font-medium">→</span>
                      <span>{nouveauLabel}</span>
                    </div>
                    {h.commentaire && (
                      <p className="text-sm text-texte-secondaire mt-1 sm:mt-0">
                        "{h.commentaire}"
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}