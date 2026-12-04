import { getUtilisateurConnecte } from '@/lib/session'
import { createSupabaseServerClient } from '@/lib/supabase'
import { calculerAbonnement, getParametres, LIBELLES_ETAT } from '@/lib/abonnement'
import { construireClasseur } from '@/lib/export-xlsx'
import { formaterDate, formaterJour } from '@/lib/journal-libelles'
import { journaliser } from '@/lib/journal'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const CIBLES = ['comptes', 'entreprises', 'candidats', 'postulants'] as const
const ETATS = ['essai', 'abonne', 'expire', 'exempte', 'suspendu']

/** Lit toutes les lignes d'une requête, par lots (la limite par défaut est de 1000 lignes). */
async function toutLire<T>(
  construire: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const lot = 1000
  const resultat: T[] = []
  for (let de = 0; ; de += lot) {
    const { data, error } = await construire(de, de + lot - 1)
    if (error) throw new Error(error.message)
    resultat.push(...(data ?? []))
    if (!data || data.length < lot) break
  }
  return resultat
}

export async function GET(request: Request) {
  const utilisateur = await getUtilisateurConnecte()
  if (!utilisateur || !utilisateur.est_super_admin) {
    return new Response('Accès refusé', { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const cibleDemandee = searchParams.get('cible') ?? 'comptes'
  const cible = (CIBLES as readonly string[]).includes(cibleDemandee) ? cibleDemandee : 'comptes'
  const etatDemande = searchParams.get('etat') ?? ''
  const etat = ETATS.includes(etatDemande) ? etatDemande : ''

  const supabase = createSupabaseServerClient()
  const parametres = await getParametres()

  let titreFeuille = 'Contacts'
  let colonnes: { titre: string; largeur: number }[] = []
  let lignes: (string | null)[][] = []

  try {
    if (cible === 'postulants') {
      titreFeuille = 'Postulants'
      colonnes = [
        { titre: 'Nom', largeur: 28 },
        { titre: 'E-mail', largeur: 34 },
        { titre: 'Téléphone', largeur: 20 },
        { titre: 'Dernière offre', largeur: 34 },
        { titre: 'Entreprise', largeur: 28 },
        { titre: 'Dernière candidature', largeur: 20 },
      ]
      const candidatures = await toutLire<any>((de, a) =>
        supabase
          .from('candidatures')
          .select('nom, email, telephone, created_at, offres(titre, entreprises(nom))')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(de, a)
      )
      // Une seule ligne par adresse e-mail (la candidature la plus récente)
      const vus = new Set<string>()
      for (const c of candidatures) {
        const cle = String(c.email ?? '').toLowerCase()
        if (!cle || vus.has(cle)) continue
        vus.add(cle)
        const offre = Array.isArray(c.offres) ? c.offres[0] : c.offres
        const entreprise = Array.isArray(offre?.entreprises) ? offre.entreprises[0] : offre?.entreprises
        lignes.push([c.nom, c.email, c.telephone, offre?.titre ?? '', entreprise?.nom ?? '', formaterDate(c.created_at)])
      }
    } else {
      const titres: Record<string, string> = { comptes: 'Comptes', entreprises: 'Recruteurs', candidats: 'Candidats' }
      titreFeuille = titres[cible]
      colonnes = [
        { titre: 'Nom', largeur: 28 },
        { titre: 'E-mail', largeur: 34 },
        { titre: 'Téléphone', largeur: 20 },
        { titre: 'Rôle', largeur: 16 },
        { titre: 'Entreprise', largeur: 28 },
        { titre: 'Abonnement', largeur: 16 },
        { titre: 'Inscrit le', largeur: 14 },
        { titre: 'Dernière connexion', largeur: 20 },
      ]
      const comptes = await toutLire<any>((de, a) => {
        let requete = supabase
          .from('utilisateurs')
          .select(
            'nom_complet, email, telephone, role, created_at, derniere_connexion, entreprises!fk_utilisateurs_entreprise_id(nom, statut_compte, exemptee_abonnement, abonnement_expire_le, essai_fin_le)'
          )
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
        if (cible === 'entreprises') requete = requete.in('role', ['recruteur', 'administrateur'])
        if (cible === 'candidats') requete = requete.eq('role', 'candidat')
        return requete.range(de, a)
      })
      for (const c of comptes) {
        const entreprise = Array.isArray(c.entreprises) ? c.entreprises[0] : c.entreprises
        const resume = entreprise ? calculerAbonnement(entreprise, parametres) : null
        if (etat && resume?.etat !== etat) continue
        lignes.push([
          c.nom_complet,
          c.email,
          c.telephone,
          c.role,
          entreprise?.nom ?? '',
          resume ? LIBELLES_ETAT[resume.etat] : '',
          formaterJour(c.created_at),
          formaterDate(c.derniere_connexion),
        ])
      }
    }
  } catch {
    return new Response("Erreur lors de la préparation du fichier. Veuillez réessayer.", { status: 500 })
  }

  const fichier = await construireClasseur(titreFeuille, colonnes, lignes)

  await journaliser({
    acteur: utilisateur,
    action: 'admin_export_contacts',
    details: { cible, etat: etat || 'tous', lignes: lignes.length },
  })

  const date = new Date().toISOString().slice(0, 10)
  return new Response(fichier as BodyInit, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="contacts-${cible}-${date}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
