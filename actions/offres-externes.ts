'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createSupabaseServerClient } from '@/lib/supabase'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { journaliser } from '@/lib/journal'
import {
  BUCKET_EXTERNES,
  CHEMIN_VALIDE,
  NB_MAX_DOCUMENTS,
  TAILLE_MAX_DOCUMENT,
  TAILLE_MAX_IMAGE,
  TYPES_DOCUMENT,
  TYPES_IMAGE,
  UUID,
  normaliserLienCandidature,
  typeReelDepuisOctets,
  type DocumentExterne,
} from '@/lib/offres-externes'

const PAGE = '/super-admin/offres-externes'

function retour(cle: 'error' | 'message', texte: string): never {
  redirect(`${PAGE}?${cle}=${encodeURIComponent(texte)}`)
}

// ---------------------------------------------------------------------------
// Téléversement direct : le navigateur envoie les fichiers au stockage avec une
// autorisation temporaire (la limite de 4,5 Mo des fonctions Vercel ne s'applique donc pas).
// ---------------------------------------------------------------------------

export interface DemandeEnvoi {
  nom: string
  type: string
  taille: number
  role: 'image' | 'document'
}

export type ReponseEnvoi =
  | { ok: true; envois: { chemin: string; token: string }[] }
  | { ok: false; erreur: string }

export async function preparerTeleversement(demandes: DemandeEnvoi[]): Promise<ReponseEnvoi> {
  await exigerSuperAdmin()

  if (!Array.isArray(demandes) || demandes.length === 0 || demandes.length > NB_MAX_DOCUMENTS + 1) {
    return { ok: false, erreur: 'Demande de téléversement invalide.' }
  }

  const supabase = createSupabaseServerClient()
  const annee = new Date().getFullYear()
  const envois: { chemin: string; token: string }[] = []

  for (const d of demandes) {
    const table = d.role === 'image' ? TYPES_IMAGE : TYPES_DOCUMENT
    const extension = table[d.type]
    const max = d.role === 'image' ? TAILLE_MAX_IMAGE : TAILLE_MAX_DOCUMENT
    if (!extension) {
      return {
        ok: false,
        erreur:
          d.role === 'image'
            ? `« ${d.nom} » : l'image doit être au format JPG, PNG ou WebP.`
            : `« ${d.nom} » : les documents doivent être au format PDF ou JPG (PNG accepté).`,
      }
    }
    if (!Number.isFinite(d.taille) || d.taille <= 0 || d.taille > max) {
      return { ok: false, erreur: `« ${d.nom} » dépasse la taille maximale de ${Math.round(max / 1024 / 1024)} Mo.` }
    }

    const chemin = `${annee}/${randomUUID()}.${extension}`
    const { data, error } = await supabase.storage.from(BUCKET_EXTERNES).createSignedUploadUrl(chemin)
    if (error || !data) return { ok: false, erreur: "Impossible de préparer l'envoi des fichiers. Veuillez réessayer." }
    envois.push({ chemin, token: data.token })
  }

  return { ok: true, envois }
}

/** Supprime des fichiers envoyés mais finalement non utilisés (envoi interrompu). */
export async function abandonnerTeleversement(chemins: string[]) {
  await exigerSuperAdmin()
  if (Array.isArray(chemins)) await supprimerFichiers(chemins.slice(0, NB_MAX_DOCUMENTS + 1).filter((c) => typeof c === 'string'))
}

// ---------------------------------------------------------------------------
// Création / modification
// ---------------------------------------------------------------------------

export interface DonneesOffreExterne {
  id?: string
  intention: 'enregistrer' | 'publier'
  titre: string
  entreprise_nom: string
  localisation: string
  description: string
  lien_candidature: string
  date_limite: string
  image_chemin: string | null
  documents: DocumentExterne[]
  /** Fichiers envoyés pendant cette session (vérifiés ici, supprimés en cas d'échec). */
  nouveaux: string[]
}

export type ReponseEnregistrement = { ok: true; message: string } | { ok: false; erreur: string }

async function supprimerFichiers(chemins: string[]) {
  const valides = chemins.filter((c) => CHEMIN_VALIDE.test(c))
  if (valides.length === 0) return
  const supabase = createSupabaseServerClient()
  await supabase.storage.from(BUCKET_EXTERNES).remove(valides)
}

export async function enregistrerOffreExterne(d: DonneesOffreExterne): Promise<ReponseEnregistrement> {
  const admin = await exigerSuperAdmin()
  const supabase = createSupabaseServerClient()
  const nouveaux = Array.isArray(d.nouveaux) ? d.nouveaux.filter((c) => typeof c === 'string') : []

  const echec = async (erreur: string): Promise<ReponseEnregistrement> => {
    await supprimerFichiers(nouveaux)
    return { ok: false, erreur }
  }

  const titre = String(d.titre ?? '').trim()
  const entreprise = String(d.entreprise_nom ?? '').trim()
  const localisation = String(d.localisation ?? '').trim()
  const description = String(d.description ?? '').trim()
  const dateLimite = String(d.date_limite ?? '').trim()

  if (titre.length < 3 || titre.length > 150) return echec("Le titre doit contenir entre 3 et 150 caractères.")
  if (entreprise.length < 2 || entreprise.length > 120) return echec("Le nom du recruteur doit contenir entre 2 et 120 caractères.")
  if (localisation.length > 120) return echec('La localisation est trop longue (120 caractères maximum).')
  if (description.length > 20000) return echec("Le texte de l'offre est trop long (20 000 caractères maximum).")
  if (dateLimite && !/^\d{4}-\d{2}-\d{2}$/.test(dateLimite)) return echec('Date limite invalide.')

  const lien = normaliserLienCandidature(String(d.lien_candidature ?? ''))
  if (!lien) {
    return echec("Le lien de candidature n'est pas valide : indiquez une adresse de site (https://…) ou une adresse e-mail.")
  }

  // Offre existante (modification)
  let existante: any = null
  if (d.id) {
    if (!UUID.test(d.id)) return echec('Offre invalide.')
    const { data } = await supabase
      .from('offres_externes')
      .select('id, statut, image_chemin, documents')
      .eq('id', d.id)
      .single()
    if (!data) return echec('Offre introuvable.')
    existante = data
  }

  // Les fichiers référencés doivent être soit déjà dans cette offre, soit envoyés à l'instant
  const anciens = new Set<string>([
    ...(existante?.image_chemin ? [existante.image_chemin] : []),
    ...((existante?.documents ?? []) as DocumentExterne[]).map((x) => x.chemin),
  ])
  const documents = Array.isArray(d.documents) ? d.documents : []
  if (documents.length > NB_MAX_DOCUMENTS) return echec(`Vous pouvez joindre ${NB_MAX_DOCUMENTS} documents au maximum.`)

  const utilises = [...(d.image_chemin ? [d.image_chemin] : []), ...documents.map((x) => x.chemin)]
  for (const chemin of utilises) {
    if (!CHEMIN_VALIDE.test(chemin) || (!anciens.has(chemin) && !nouveaux.includes(chemin))) {
      return echec('Fichier non reconnu : renvoyez-le puis réessayez.')
    }
  }

  // Contrôle du contenu réel des fichiers qui viennent d'être envoyés
  for (const chemin of utilises.filter((c) => nouveaux.includes(c))) {
    const { data: blob, error } = await supabase.storage.from(BUCKET_EXTERNES).download(chemin)
    if (error || !blob) return echec("Un fichier n'a pas été reçu correctement. Veuillez réessayer.")
    const reel = typeReelDepuisOctets(new Uint8Array(await blob.slice(0, 12).arrayBuffer()))
    const estImage = chemin === d.image_chemin
    const max = estImage ? TAILLE_MAX_IMAGE : TAILLE_MAX_DOCUMENT
    const autorises = estImage ? TYPES_IMAGE : TYPES_DOCUMENT
    if (!reel || !autorises[reel] || blob.size > max) {
      return echec(
        estImage
          ? "L'image n'est pas un fichier JPG, PNG ou WebP valide (5 Mo maximum)."
          : 'Un document n’est pas un PDF ou une image JPG/PNG valide (10 Mo maximum).'
      )
    }
  }

  const documentsPropres: DocumentExterne[] = documents.map((x) => ({
    chemin: x.chemin,
    nom: String(x.nom ?? 'document').replace(/[\\/\u0000-\u001f]/g, '').slice(0, 100) || 'document',
    type: x.chemin.endsWith('.pdf') ? 'application/pdf' : x.chemin.endsWith('.png') ? 'image/png' : 'image/jpeg',
  }))

  // Pour publier : il faut au moins un texte ou un document
  const publier = d.intention === 'publier'
  if (publier && !description && documentsPropres.length === 0) {
    return echec("Pour publier, renseignez le texte de l'offre ou joignez au moins un document (PDF ou JPG).")
  }

  const statut = publier ? 'publiee' : existante?.statut ?? 'brouillon'
  const champs = {
    titre,
    entreprise_nom: entreprise,
    localisation: localisation || null,
    description: description || null,
    image_chemin: d.image_chemin || null,
    documents: documentsPropres,
    lien_candidature: lien,
    date_limite: dateLimite || null,
    statut,
    updated_at: new Date().toISOString(),
  }

  let idFinal = d.id ?? ''
  if (existante) {
    const { error } = await supabase.from('offres_externes').update(champs).eq('id', existante.id)
    if (error) return echec("Erreur lors de l'enregistrement. Veuillez réessayer.")
  } else {
    const { data, error } = await supabase
      .from('offres_externes')
      .insert([{ ...champs, cree_par: admin.id }])
      .select('id')
      .single()
    if (error || !data) return echec("Erreur lors de l'enregistrement. Veuillez réessayer.")
    idFinal = data.id
  }

  // Nettoyage des fichiers retirés de l'offre
  const gardes = new Set(utilises)
  await supprimerFichiers([...anciens].filter((c) => !gardes.has(c)))

  await journaliser({
    acteur: admin,
    action: existante ? 'admin_offre_externe_modifiee' : 'admin_offre_externe_creee',
    cibleType: 'offre_externe',
    cibleId: idFinal,
    details: { titre, recruteur: entreprise, statut },
  })

  revalidatePath('/', 'layout')
  return {
    ok: true,
    message: publier
      ? "Offre publiée : elle est visible sur la page d'accueil."
      : existante
        ? 'Offre enregistrée.'
        : 'Offre enregistrée en brouillon.',
  }
}

// ---------------------------------------------------------------------------
// Statut et suppression
// ---------------------------------------------------------------------------

export async function changerStatutOffreExterne(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const id = String(formData.get('id') ?? '')
  const statut = String(formData.get('statut') ?? '')

  if (!UUID.test(id)) retour('error', 'Offre invalide.')
  if (!['brouillon', 'publiee', 'archivee'].includes(statut)) retour('error', 'Statut invalide.')

  const supabase = createSupabaseServerClient()
  const { data: offre } = await supabase
    .from('offres_externes')
    .select('id, titre, description, documents')
    .eq('id', id)
    .single()
  if (!offre) retour('error', 'Offre introuvable.')

  const aDocuments = Array.isArray(offre.documents) && offre.documents.length > 0
  if (statut === 'publiee' && !offre.description && !aDocuments) {
    retour('error', "Pour publier, l'offre doit avoir un texte ou au moins un document.")
  }

  const { error } = await supabase
    .from('offres_externes')
    .update({ statut, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) retour('error', "Erreur lors de l'enregistrement. Veuillez réessayer.")

  await journaliser({
    acteur: admin,
    action: 'admin_offre_externe_statut',
    cibleType: 'offre_externe',
    cibleId: id,
    details: { titre: offre.titre, statut },
  })

  revalidatePath('/', 'layout')
  retour(
    'message',
    statut === 'publiee' ? 'Offre publiée.' : statut === 'archivee' ? 'Offre archivée (plus visible).' : 'Offre repassée en brouillon.'
  )
}

export async function supprimerOffreExterne(formData: FormData) {
  const admin = await exigerSuperAdmin()
  const id = String(formData.get('id') ?? '')
  if (!UUID.test(id)) retour('error', 'Offre invalide.')

  const supabase = createSupabaseServerClient()
  const { data: offre } = await supabase
    .from('offres_externes')
    .select('id, titre, image_chemin, documents')
    .eq('id', id)
    .single()
  if (!offre) retour('error', 'Offre introuvable.')

  const { error } = await supabase.from('offres_externes').delete().eq('id', id)
  if (error) retour('error', 'Erreur lors de la suppression. Veuillez réessayer.')

  await supprimerFichiers([
    ...(offre.image_chemin ? [offre.image_chemin] : []),
    ...((offre.documents ?? []) as DocumentExterne[]).map((x) => x.chemin),
  ])

  await journaliser({
    acteur: admin,
    action: 'admin_offre_externe_supprimee',
    cibleType: 'offre_externe',
    cibleId: id,
    details: { titre: offre.titre },
  })

  revalidatePath('/', 'layout')
  retour('message', 'Offre supprimée.')
}
