import { createSupabaseServerClient } from '@/lib/supabase'

export const BUCKET_EXTERNES = 'offres-externes'
export const TAILLE_MAX_IMAGE = 5 * 1024 * 1024
export const TAILLE_MAX_DOCUMENT = 10 * 1024 * 1024
export const NB_MAX_DOCUMENTS = 5

export const TYPES_IMAGE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
export const TYPES_DOCUMENT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

export interface DocumentExterne {
  chemin: string
  nom: string
  type: string
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const CHEMIN_VALIDE =
  /^\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$/

/** Adresse publique d'un fichier du stockage (le dossier est public en lecture). */
export function urlPubliqueExterne(chemin: string | null | undefined) {
  if (!chemin) return undefined
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET_EXTERNES}/${chemin}`
}

/**
 * Normalise le « lien ou e-mail de candidature » : une adresse http(s) valide,
 * ou une adresse e-mail (transformée en mailto:). Retourne null si invalide.
 */
export function normaliserLienCandidature(saisie: string): string | null {
  const v = saisie.trim()
  if (!v || v.length > 500) return null
  if (/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(v)) return `mailto:${v}`
  const avecProtocole = /^https?:\/\//i.test(v) ? v : /^[\w-]+(\.[\w-]+)+(\/|$)/.test(v) ? `https://${v}` : null
  if (!avecProtocole) return null
  try {
    const u = new URL(avecProtocole)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    return u.toString()
  } catch {
    return null
  }
}

/** Vérifie le contenu réel d'un fichier (et non seulement son type annoncé). */
export function typeReelDepuisOctets(o: Uint8Array): string | null {
  if (o.length >= 5 && o[0] === 0x25 && o[1] === 0x50 && o[2] === 0x44 && o[3] === 0x46 && o[4] === 0x2d) return 'application/pdf'
  if (o.length >= 3 && o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return 'image/jpeg'
  if (o.length >= 8 && o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47 && o[4] === 0x0d && o[5] === 0x0a && o[6] === 0x1a && o[7] === 0x0a) return 'image/png'
  if (o.length >= 12 && o[0] === 0x52 && o[1] === 0x49 && o[2] === 0x46 && o[3] === 0x46 && o[8] === 0x57 && o[9] === 0x45 && o[10] === 0x42 && o[11] === 0x50) return 'image/webp'
  return null
}

/** Date du jour au Bénin (AAAA-MM-JJ), pour fermer automatiquement les offres échues. */
export function aujourdhui() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Porto-Novo' })
}

export interface OffreExternePublique {
  id: string
  titre: string
  entreprise: string
  localisation: string
  description: string | null
  imageUrl?: string
  documents: (DocumentExterne & { url: string })[]
  lien: string
  estEmail: boolean
  dateLimite: string | null
  createdAt: string
}

function mapper(o: any): OffreExternePublique {
  const documents: DocumentExterne[] = Array.isArray(o.documents) ? o.documents : []
  return {
    id: o.id,
    titre: o.titre,
    entreprise: o.entreprise_nom,
    localisation: o.localisation ?? '',
    description: o.description ?? null,
    imageUrl: urlPubliqueExterne(o.image_chemin),
    documents: documents.map((d) => ({ ...d, url: urlPubliqueExterne(d.chemin) as string })),
    lien: o.lien_candidature,
    estEmail: String(o.lien_candidature).startsWith('mailto:'),
    dateLimite: o.date_limite ?? null,
    createdAt: o.created_at,
  }
}

const COLONNES =
  'id, titre, entreprise_nom, localisation, description, image_chemin, documents, lien_candidature, date_limite, created_at'

/** Offres externes publiées et encore ouvertes (visibles par tout le monde). */
export async function listerOffresExternesPubliques(): Promise<OffreExternePublique[]> {
  const supabase = createSupabaseServerClient()
  const { data } = await supabase
    .from('offres_externes')
    .select(COLONNES)
    .eq('statut', 'publiee')
    .or(`date_limite.is.null,date_limite.gte.${aujourdhui()}`)
    .order('created_at', { ascending: false })
    .limit(100)
  return (data ?? []).map(mapper)
}

export async function getOffreExternePublique(id: string): Promise<OffreExternePublique | null> {
  if (!UUID.test(id)) return null
  const supabase = createSupabaseServerClient()
  const { data } = await supabase
    .from('offres_externes')
    .select(COLONNES)
    .eq('id', id)
    .eq('statut', 'publiee')
    .or(`date_limite.is.null,date_limite.gte.${aujourdhui()}`)
    .single()
  return data ? mapper(data) : null
}
