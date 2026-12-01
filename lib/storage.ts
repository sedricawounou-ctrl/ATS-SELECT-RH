import { createSupabaseServerClient } from '@/lib/supabase'

/**
 * Upload d'un fichier dans un bucket Supabase Storage privé.
 */
export async function uploadFichier(
  bucket: 'cvs' | 'lettres-motivation',
  fichier: File,
  chemin: string
) {
  const supabase = createSupabaseServerClient()

  const { error } = await supabase.storage
    .from(bucket)
    .upload(chemin, fichier, {
      contentType: fichier.type,
      upsert: false,
    })

  if (error) {
    throw new Error(`Erreur lors de l'upload du fichier : ${error.message}`)
  }

  return chemin
}

/**
 * Génère une URL signée temporaire pour accéder à un fichier privé.
 * Valide pendant 5 minutes (300 secondes).
 */
export async function genererURLSignee(
  bucket: 'cvs' | 'lettres-motivation',
  chemin: string
) {
  const supabase = createSupabaseServerClient()

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(chemin, 300)

  if (error) {
    throw new Error(`Erreur lors de la génération de l'URL signée : ${error.message}`)
  }

  return data.signedUrl
}

/**
 * Génère une URL signée pour télécharger le CV d'un candidat.
 * Valide 300 secondes (5 minutes). Réservée au recruteur autorisé.
 */
export async function genererURLSigneeCV(chemin: string) {
  return genererURLSignee('cvs', chemin)
}

/**
 * Génère une URL signée pour consulter la lettre de motivation d'un candidat.
 * Valide 300 secondes (5 minutes). Réservée au recruteur autorisé.
 */
export async function genererURLSigneeLettre(chemin: string) {
  return genererURLSignee('lettres-motivation', chemin)
}
