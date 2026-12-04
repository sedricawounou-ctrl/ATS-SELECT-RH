'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

import { createSupabaseServerClient } from '@/lib/supabase'
import { createRedisClient } from '@/lib/redis'
import { getUtilisateurConnecte } from '@/lib/session'
import { journaliser } from '@/lib/journal'
import { conditionAccesEntreprise, getParametres } from '@/lib/abonnement'

/**
 * Vérifie que l'utilisateur connecté est un recruteur (ou administrateur)
 * de l'entreprise donnée. Retourne l'entreprise si autorisé, sinon lève une erreur.
 */
async function verifierRecruteurEntreprise(
  entrepriseId: string,
  utilisateur: { id: string; role: string | null; entreprise_id: string | null; abonnement_bloque?: boolean }
) {
  if (!utilisateur || !utilisateur.entreprise_id) {
    throw new Error('Vous devez appartenir à une entreprise pour gérer des offres.')
  }

  if (utilisateur.entreprise_id !== entrepriseId) {
    throw new Error("Vous ne pouvez gérer que les offres de votre propre entreprise.")
  }

  if (utilisateur.role !== 'recruteur' && utilisateur.role !== 'administrateur') {
    throw new Error("Seul un recruteur ou un administrateur peut gérer des offres.")
  }

  if (utilisateur.abonnement_bloque) {
    throw new Error("Votre période d'essai ou votre abonnement est terminé. Abonnez-vous pour gérer vos offres.")
  }

  return true
}

/**
 * créér une offre d'emploi avec ses critères obligatoires et son image récapitulative.
 *
 * FormData attendu :
 *   titre, description, localisation, statut ('brouillon' | 'publiee')
 *   image (optionnel, fichier image pour le bucket images-offres)
 *   imageUrlExistante (optionnel, URL de l'image conservée en cas de modification)
 *   criteres (JSON string) : [{ libelle, valeur, type }]
 */
export async function creerOffre(formData: FormData) {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour créer une offre.' }
  }

  if (utilisateur.role !== 'recruteur' && utilisateur.role !== 'administrateur') {
    return { error: 'Seul un recruteur ou un administrateur peut créer une offre.' }
  }

  if (!utilisateur.entreprise_id) {
    return { error: 'Vous devez appartenir à une entreprise pour créer une offre.' }
  }

  if (utilisateur.abonnement_bloque) {
    return { error: "Votre période d'essai ou votre abonnement est terminé. Abonnez-vous pour créer une offre." }
  }

  const titre = (formData.get('titre') as string)?.trim()
  const description = (formData.get('description') as string)?.trim()
  const localisation = (formData.get('localisation') as string)?.trim()
  const statut = (formData.get('statut') as string) || 'brouillon'
  const criteresJson = (formData.get('criteres') as string) || '[]'

  // Validation des champs obligatoires
  if (!titre || !description || !localisation) {
    return { error: 'Le titre, la description et la localisation sont obligatoires.' }
  }

  let criteres: { libelle: string; valeur: string; type: string }[] = []
  try {
    criteres = JSON.parse(criteresJson)
    if (!Array.isArray(criteres)) {
      throw new Error('Format des critères invalide')
    }
  } catch {
    return { error: 'Le format des critères de sélection est invalide.' }
  }

  const supabase = createSupabaseServerClient()

  // 1. Insertion de l'offre
  const { data: offre, error: offreError } = await supabase
    .from('offres')
    .insert([
      {
        entreprise_id: utilisateur.entreprise_id,
        titre,
        description,
        localisation,
        statut,
      },
    ])
    .select('id')
    .single()

  if (offreError || !offre) {
    return { error: offreError?.message || 'Erreur lors de la création de l’offre.' }
  }

  // 2. Upload de l'image récapitulative (si fournie)
  let imageUrl: string | null = null
  const fichierImage = formData.get('image') as File | null

  if (fichierImage && fichierImage.size > 0) {
    // Vérification du type et de la taille (max 2 Mo)
    const typesAutorises = ['image/jpeg', 'image/png', 'image/webp']
    if (!typesAutorises.includes(fichierImage.type)) {
      return { error: 'L’image doit être au format JPEG, PNG ou WEBP.' }
    }
    if (fichierImage.size > 2 * 1024 * 1024) {
      return { error: 'L’image doit faire moins de 2 Mo.' }
    }

    const chemin = `offres/${offre.id}/${Date.now()}-${fichierImage.name.replace(/\s+/g, '_')}`

    const { error: uploadError } = await supabase.storage
      .from('images-offres')
      .upload(chemin, fichierImage, {
        contentType: fichierImage.type,
        upsert: false,
      })

    if (uploadError) {
      // On supprime l'offre créée si l'upload échoue
      await supabase.from('offres').delete().eq('id', offre.id)
      return { error: 'Erreur lors de l’upload de l’image.' }
    }

    const { data: urlData } = supabase.storage
      .from('images-offres')
      .getPublicUrl(chemin)

    imageUrl = urlData.publicUrl

    // Mise à jour de l'offre avec l'URL de l'image
    await supabase.from('offres').update({ image_url: imageUrl }).eq('id', offre.id)
  }

  // 3. Insertion des critères obligatoires
  const criteresAEnregistrer = criteres
    .filter((c) => c.libelle.trim() && c.valeur.trim())
    .map((c) => ({
      offre_id: offre.id,
      critere: c.libelle.trim(),
      type: c.type || 'competence',
      valeur_attendue: c.valeur.trim(),
      est_obligatoire: true,
    }))

  if (criteresAEnregistrer.length > 0) {
    const { error: criteresError } = await supabase
      .from('criteres_selection')
      .insert(criteresAEnregistrer)

    if (criteresError) {
      // On tente de nettoyer l'offre créée
      await supabase.from('offres').delete().eq('id', offre.id)
      return { error: criteresError.message || 'Erreur lors de l’enregistrement des critères.' }
    }
  }

  revalidatePath('/offres')
  revalidatePath('/')

  await journaliser({ acteur: utilisateur, action: 'offre_creee', cibleType: 'offre', cibleId: offre.id, entrepriseId: utilisateur.entreprise_id })
  return { success: true, offreId: offre.id }
}

/**
 * Modifie une offre existante.
 * Bloquée si l'offre a déjà reçu des candidatures.
 *
 * FormData attendu :
 *   offreId, titre, description, localisation, statut
 *   image (optionnel), imageUrlExistante (optionnel)
 *   criteres (JSON string)
 */
export async function modifierOffre(formData: FormData) {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour modifier une offre.' }
  }

  const offreId = (formData.get('offreId') as string)?.trim()
  const titre = (formData.get('titre') as string)?.trim()
  const description = (formData.get('description') as string)?.trim()
  const localisation = (formData.get('localisation') as string)?.trim()
  const statut = (formData.get('statut') as string) || 'brouillon'
  const criteresJson = (formData.get('criteres') as string) || '[]'

  if (!offreId) {
    return { error: 'Identifiant de l’offre manquant.' }
  }

  if (!titre || !description || !localisation) {
    return { error: 'Le titre, la description et la localisation sont obligatoires.' }
  }

  const supabase = createSupabaseServerClient()

  // Récupération de l'offre existante
  const { data: offreExistante, error: offreError } = await supabase
    .from('offres')
    .select('id, entreprise_id, statut, image_url')
    .eq('id', offreId)
    .single()

  if (offreError || !offreExistante) {
    return { error: 'Offre introuvable.' }
  }

  // Vérification des droits sur l'entreprise de l'offre
  try {
    await verifierRecruteurEntreprise(offreExistante.entreprise_id, utilisateur)
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Accès non autorisé.' }
  }

  // Blocage si l'offre a déjà des candidatures
  const { count: nbCandidatures, error: countError } = await supabase
    .from('candidatures')
    .select('*', { count: 'exact', head: true })
    .eq('offre_id', offreId)

  if (countError) {
    return { error: countError.message || 'Erreur lors de la vérification des candidatures.' }
  }

  if (nbCandidatures && nbCandidatures > 0) {
    return {
      error:
        "Cette offre a déjà reçu des candidatures et ne peut plus être modifiée.",
    }
  }

  // Mise à jour de l'offre
  const champsModification: Record<string, unknown> = {
    titre,
    description,
    localisation,
    statut,
    updated_at: new Date().toISOString(),
  }

  // Gestion de l'image
  const fichierImage = formData.get('image') as File | null
  const imageUrlExistante = (formData.get('imageUrlExistante') as string) || null

  if (fichierImage && fichierImage.size > 0) {
    const typesAutorises = ['image/jpeg', 'image/png', 'image/webp']
    if (!typesAutorises.includes(fichierImage.type)) {
      return { error: 'L’image doit être au format JPEG, PNG ou WEBP.' }
    }
    if (fichierImage.size > 2 * 1024 * 1024) {
      return { error: 'L’image doit faire moins de 2 Mo.' }
    }

    // Suppression de l'ancienne image si elle existe
    if (offreExistante.image_url) {
      try {
        const ancienChemin = offreExistante.image_url.split('/').pop()
        if (ancienChemin) {
          await supabase.storage.from('images-offres').remove([ancienChemin])
        }
      } catch {
        // Ignore si l'ancienne image n'existe plus
      }
    }

    const chemin = `offres/${offreId}/${Date.now()}-${fichierImage.name.replace(/\s+/g, '_')}`

    const { error: uploadError } = await supabase.storage
      .from('images-offres')
      .upload(chemin, fichierImage, {
        contentType: fichierImage.type,
        upsert: false,
      })

    if (uploadError) {
      return { error: 'Erreur lors de l’upload de l’image.' }
    }

    const { data: urlData } = supabase.storage
      .from('images-offres')
      .getPublicUrl(chemin)

    champsModification.image_url = urlData.publicUrl
  } else if (imageUrlExistante) {
    champsModification.image_url = imageUrlExistante
  }

  const { error: updateError } = await supabase
    .from('offres')
    .update(champsModification)
    .eq('id', offreId)

  if (updateError) {
    return { error: updateError.message || 'Erreur lors de la modification de l’offre.' }
  }

  // Mise à jour des critères : on supprime les anciens et on recrée
  await supabase.from('criteres_selection').delete().eq('offre_id', offreId)

  let criteres: { libelle: string; valeur: string; type: string }[] = []
  try {
    criteres = JSON.parse(criteresJson)
    if (!Array.isArray(criteres)) {
      criteres = []
    }
  } catch {
    criteres = []
  }

  const criteresAEnregistrer = criteres
    .filter((c) => c.libelle.trim() && c.valeur.trim())
    .map((c) => ({
      offre_id: offreId,
      critere: c.libelle.trim(),
      type: c.type || 'competence',
      valeur_attendue: c.valeur.trim(),
      est_obligatoire: true,
    }))

  if (criteresAEnregistrer.length > 0) {
    const { error: criteresError } = await supabase
      .from('criteres_selection')
      .insert(criteresAEnregistrer)

    if (criteresError) {
      return { error: criteresError.message || 'Erreur lors de l’enregistrement des critères.' }
    }
  }

  revalidatePath(`/offres/${offreId}/modifier`)
  revalidatePath('/offres')
  revalidatePath('/')

  await journaliser({ acteur: utilisateur, action: 'offre_modifiee', cibleType: 'offre', cibleId: offreId, entrepriseId: utilisateur.entreprise_id })
  return { success: true }
}

/**
 * Passe une offre au statut 'publiee'.
 */
export async function publierOffre(formData: FormData) {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour publier une offre.' }
  }

  const offreId = (formData.get('offreId') as string)?.trim()

  if (!offreId) {
    return { error: 'Identifiant de l’offre manquant.' }
  }

  const supabase = createSupabaseServerClient()

  const { data: offre, error: offreError } = await supabase
    .from('offres')
    .select('id, entreprise_id')
    .eq('id', offreId)
    .single()

  if (offreError || !offre) {
    return { error: 'Offre introuvable.' }
  }

  try {
    await verifierRecruteurEntreprise(offre.entreprise_id, utilisateur)
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Accès non autorisé.' }
  }

  const { error } = await supabase
    .from('offres')
    .update({ statut: 'publiee', updated_at: new Date().toISOString() })
    .eq('id', offreId)

  if (error) {
    return { error: error.message || 'Erreur lors de la publication de l’offre.' }
  }

  revalidatePath('/offres')
  revalidatePath('/')

  await journaliser({ acteur: utilisateur, action: 'offre_publiee', cibleType: 'offre', cibleId: offreId, entrepriseId: utilisateur.entreprise_id })
  return { success: true }
}

/**
 * Passe une offre au statut 'archivee' (retire l'offre).
 */
export async function archiverOffre(formData: FormData) {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour archiver une offre.' }
  }

  const offreId = (formData.get('offreId') as string)?.trim()

  if (!offreId) {
    return { error: 'Identifiant de l’offre manquant.' }
  }

  const supabase = createSupabaseServerClient()

  const { data: offre, error: offreError } = await supabase
    .from('offres')
    .select('id, entreprise_id')
    .eq('id', offreId)
    .single()

  if (offreError || !offre) {
    return { error: 'Offre introuvable.' }
  }

  try {
    await verifierRecruteurEntreprise(offre.entreprise_id, utilisateur)
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Accès non autorisé.' }
  }

  const { error } = await supabase
    .from('offres')
    .update({ statut: 'archivee', updated_at: new Date().toISOString() })
    .eq('id', offreId)

  if (error) {
    return { error: error.message || 'Erreur lors de l’archivage de l’offre.' }
  }

  revalidatePath('/offres')
  revalidatePath('/')

  await journaliser({ acteur: utilisateur, action: 'offre_archivee', cibleType: 'offre', cibleId: offreId, entrepriseId: utilisateur.entreprise_id })
  return { success: true }
}

/**
 * Liste les offres publiées (visible par tous, candidates inclus).
 * Utilise le cache Redis avec un TTL de 5 minutes.
 *
 * Retourne : { offres: [{ id, titre, description, localisation, statut, image_url, entreprise, criteres[] }] }
 */
export async function listerOffresPubliques() {
  const CACHE_KEY = 'offres:publiques'
  const TTL_SECONDES = 300 // 5 minutes

  const redis = createRedisClient()

  try {
    const cache = await redis.get(CACHE_KEY)
    if (cache) {
      return { offres: JSON.parse(cache as string) }
    }
  } catch {
    // Si Redis est indisponible, on continue sans cache
  }

  const supabase = createSupabaseServerClient()
  const parametres = await getParametres()

  const { data: offres, error } = await supabase
    .from('offres')
    .select(
      `
      id,
      titre,
      description,
      localisation,
      statut,
      image_url,
      created_at,
      entreprises!inner ( nom, statut_compte ),
      criteres_selection ( id, critere, type, valeur_attendue, est_obligatoire )
    `
    )
    .eq('statut', 'publiee')
    .eq('entreprises.statut_compte', 'actif')
    .or(conditionAccesEntreprise(parametres), { referencedTable: 'entreprises' })
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message || 'Erreur lors de la récupération des offres.' }
  }

  const offresFormatees = (offres || []).map((o: any) => ({
    id: o.id,
    titre: o.titre,
    description: o.description,
    localisation: o.localisation,
    statut: o.statut,
    imageUrl: o.image_url ?? null,
    entreprise: o.entreprises?.nom || '',
    createdAt: o.created_at,
    criteres: (o.criteres_selection || []).map((c: any) => ({
      id: c.id,
      libelle: c.critere,
      valeur: c.valeur_attendue,
      type: c.type,
      obligatoire: c.est_obligatoire,
    })),
  }))

  // Mise en cache Redis (TTL 5 minutes)
  try {
    await redis.setex(CACHE_KEY, TTL_SECONDES, JSON.stringify(offresFormatees))
  } catch {
    // Ignore si Redis indisponible
  }

  return { offres: offresFormatees }
}

/**
 * Liste les offres de l'entreprise du recruteur connecté,
 * avec le nombre de candidatures par offre.
 *
 * Retourne : { offres: [{ id, titre, statut, image_url, nbCandidatures, createdAt }] }
 */
export async function listerMesOffres() {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur) {
    return { error: 'Vous devez être connecté pour consulter vos offres.' }
  }

  if (!utilisateur.entreprise_id) {
    return { offres: [] }
  }

  const supabase = createSupabaseServerClient()

  const { data: offres, error } = await supabase
    .from('offres')
    .select(
      `
      id,
      titre,
      statut,
      image_url,
      created_at,
      candidatures ( id )
    `
    )
    .eq('entreprise_id', utilisateur.entreprise_id)
    .order('created_at', { ascending: false })

  if (error) {
    return { error: error.message || 'Erreur lors de la récupération de vos offres.' }
  }

  const offresFormatees = (offres || []).map((o: any) => ({
    id: o.id,
    titre: o.titre,
    statut: o.statut,
    imageUrl: o.image_url ?? null,
    nbCandidatures: (o.candidatures || []).length,
    createdAt: o.created_at,
  }))

  return { offres: offresFormatees }
}

/**
 * Récupère une offre détaillée avec ses critères (pour la page publique /offres/[id]).
 * Retourne null si l'offre n'existe pas ou n'est pas publiée.
 */
export async function getOffrePublique(id: string) {
  const supabase = createSupabaseServerClient()
  const parametres = await getParametres()

  const { data: offre, error } = await supabase
    .from('offres')
    .select(
      `
      id,
      titre,
      description,
      localisation,
      statut,
      image_url,
      created_at,
      entreprises!inner ( nom, statut_compte ),
      criteres_selection ( id, critere, type, valeur_attendue, est_obligatoire )
    `
    )
    .eq('id', id)
    .eq('statut', 'publiee')
    .eq('entreprises.statut_compte', 'actif')
    .or(conditionAccesEntreprise(parametres), { referencedTable: 'entreprises' })
    .single()

  if (error || !offre) {
    return null
  }

  return {
    id: offre.id,
    titre: offre.titre,
    description: offre.description,
    localisation: offre.localisation,
    statut: offre.statut,
    imageUrl: offre.image_url ?? null,
    entreprise: (Array.isArray(offre.entreprises) ? offre.entreprises[0] : (offre.entreprises as any))?.nom || '',
    createdAt: offre.created_at,
    criteres: (offre.criteres_selection || []).map((c: any) => ({
      id: c.id,
      libelle: c.critere,
      valeur: c.valeur_attendue,
      type: c.type,
      obligatoire: c.est_obligatoire,
    })),
  }
}

/**
 * Récupère une offre avec ses critères pour modification (page recruteur).
 * Retourne null si l'offre n'existe pas ou n'appartient pas à l'utilisateur.
 */
export async function getOffrePourModification(id: string) {
  const utilisateur = await getUtilisateurConnecte()

  if (!utilisateur || !utilisateur.entreprise_id) {
    return null
  }

  const supabase = createSupabaseServerClient()

  const { data: offre, error } = await supabase
    .from('offres')
    .select(
      `
      id,
      titre,
      description,
      localisation,
      statut,
      image_url,
      criteres_selection ( id, critere, type, valeur_attendue, est_obligatoire )
    `
    )
    .eq('id', id)
    .eq('entreprise_id', utilisateur.entreprise_id)
    .single()

  if (error || !offre) {
    return null
  }

  return {
    id: offre.id,
    titre: offre.titre,
    description: offre.description,
    localisation: offre.localisation,
    statut: offre.statut,
    imageUrl: offre.image_url ?? null,
    criteres: (offre.criteres_selection || []).map((c: any) => ({
      id: c.id,
      libelle: c.critere,
      valeur: c.valeur_attendue,
      type: c.type,
    })),
  }
}
