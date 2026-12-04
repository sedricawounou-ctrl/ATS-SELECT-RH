'use server'

import { createSupabaseServerClient } from '@/lib/supabase'
import { uploadFichier, genererURLSignee } from '@/lib/storage'
import { journaliser } from '@/lib/journal'
import { calculerAbonnement, getParametres } from '@/lib/abonnement'

/** Rend un nom de fichier utilisable comme clé de stockage (sans accents ni caractères spéciaux). */
function nomFichierSur(nom: string) {
  return nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .slice(-100)
}

/**
 * Server Action : soumettreCandidature
 *
 * Reçoit les données du formulaire de candidature + fichiers uploadés, enregistre
 * la candidature dans la base de données, upload les fichiers dans Supabase Storage,
 * calcule la présélection automatique et retourne le résultat.
 *
 * FormData attendu :
 *   offreId (string) : identifiant de l'offre
 *   nom (string) : nom complet du candidat (obligatoire)
 *   email (string) : adresse e-mail (obligatoire)
 *   telephone (string) : numéro de téléphone (obligatoire)
 *   cv (File) : fichier PDF du CV (obligatoire, max 5 Mo)
 *   lettreTexte (string, optionnel) : lettre de motivation saisie en texte
 *   lettreFichier (File, optionnel) : fichier de lettre de motivation (max 5 Mo)
 *
 * Retour : { success: boolean, candidatureId?: string, preselection?: boolean, erreur?: string }
 */
export async function soumettreCandidature(formData: FormData) {
  const supabase = createSupabaseServerClient()

  // --------------------------------------------------------------------------
  // 1. Récupération et validation des champs du formulaire
  // --------------------------------------------------------------------------
  const offreId = (formData.get('offreId') as string)?.trim()
  const nom = (formData.get('nom') as string)?.trim()
  const email = (formData.get('email') as string)?.trim()
  const telephone = (formData.get('telephone') as string)?.trim()
  const lettreTexte = (formData.get('lettreTexte') as string)?.trim()

  const cvFichier = formData.get('cv') as File | null
  const lettreFichier = formData.get('lettreFichier') as File | null

  const MAX_TAILLE_OCTETS = 5 * 1024 * 1024 // 5 Mo

  if (!offreId) {
    return { success: false, erreur: 'Identifiant de l\'offre manquant.' }
  }
  if (!nom || !email || !telephone) {
    return {
      success: false,
      erreur: 'Le nom, l\'e-mail et le téléphone sont obligatoires.',
    }
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { success: false, erreur: 'L\'adresse e-mail n\'est pas valide.' }
  }
  if (!cvFichier || cvFichier.size === 0) {
    return { success: false, erreur: 'Le CV est obligatoire.' }
  }
  if (cvFichier.type !== 'application/pdf') {
    return { success: false, erreur: 'Le CV doit être un fichier PDF.' }
  }
  if (cvFichier.size > MAX_TAILLE_OCTETS) {
    return { success: false, erreur: 'Le CV ne doit pas dépasser 5 Mo.' }
  }
  if (lettreFichier && lettreFichier.size > MAX_TAILLE_OCTETS) {
    return {
      success: false,
      erreur: 'La lettre de motivation ne doit pas dépasser 5 Mo.',
    }
  }

  // Le contenu réel du CV doit être un PDF (on ne se fie pas qu'au type annoncé).
  const enteteCv = new TextDecoder().decode(await cvFichier.slice(0, 5).arrayBuffer())
  if (enteteCv !== '%PDF-') {
    return { success: false, erreur: 'Le CV doit être un fichier PDF valide.' }
  }
  const TYPES_LETTRE_AUTORISES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ]
  if (lettreFichier && lettreFichier.size > 0 && !TYPES_LETTRE_AUTORISES.includes(lettreFichier.type)) {
    return {
      success: false,
      erreur: 'La lettre de motivation doit être un fichier PDF, Word (.doc, .docx) ou texte.',
    }
  }

  // --------------------------------------------------------------------------
  // 2. Récupération de l'offre et de ses critères obligatoires
  // --------------------------------------------------------------------------
  const { data: offre, error: offreError } = await supabase
    .from('offres')
    .select('id, statut, entreprise_id, entreprises(statut_compte, exemptee_abonnement, abonnement_expire_le, essai_fin_le)')
    .eq('id', offreId)
    .single()

  if (offreError || !offre) {
    return { success: false, erreur: 'Offre introuvable.' }
  }
  const entrepriseOffre: any = Array.isArray((offre as any).entreprises) ? (offre as any).entreprises[0] : (offre as any).entreprises
  const accesEntreprise = calculerAbonnement(entrepriseOffre, await getParametres())
  if (!accesEntreprise.acces) {
    return { success: false, erreur: 'Cette offre n\'est plus disponible.' }
  }
  if (offre.statut !== 'publiee') {
    return {
      success: false,
      erreur: 'Cette offre n\'est plus publiée et ne peut recevoir de candidatures.',
    }
  }

  // Critères obligatoires de sélection de l'offre (est_obligatoire = true)
  const { data: criteres, error: criteresError } = await supabase
    .from('criteres_selection')
    .select('id, critere, valeur_attendue, est_obligatoire')
    .eq('offre_id', offreId)
    .eq('est_obligatoire', true)

  if (criteresError) {
    return {
      success: false,
      erreur: criteresError.message || 'Erreur lors de la récupération des critères.',
    }
  }

  // --------------------------------------------------------------------------
  // 3. Upload du CV dans le bucket privé "cvs"
  // --------------------------------------------------------------------------
  const timestamp = Date.now()
  const cvChemin = `cvs/${offreId}/${timestamp}-${nomFichierSur(cvFichier.name)}`

  try {
    await uploadFichier('cvs', cvFichier, cvChemin)
  } catch {
    return { success: false, erreur: 'Erreur lors de l\'upload du CV.' }
  }

  // --------------------------------------------------------------------------
  // 4. Upload de la lettre de motivation dans le bucket privé "lettres-motivation"
  //    (si fournie, soit en fichier, soit convertie depuis le texte saisi)
  // --------------------------------------------------------------------------
  let lettreChemin: string | null = null

  if (lettreFichier && lettreFichier.size > 0) {
    lettreChemin = `lettres-motivation/${offreId}/${timestamp}-${nomFichierSur(lettreFichier.name)}`
    try {
      await uploadFichier('lettres-motivation', lettreFichier, lettreChemin)
    } catch {
      return { success: false, erreur: 'Erreur lors de l\'upload de la lettre de motivation.' }
    }
  } else if (lettreTexte) {
    // On stocke le texte de la lettre comme un fichier .txt dans le bucket
    const contenuTexte = new Blob([lettreTexte], { type: 'text/plain' })
    const fichierTexte = new File([contenuTexte], 'lettre-motivation.txt', {
      type: 'text/plain',
    })
    lettreChemin = `lettres-motivation/${offreId}/${timestamp}-lettre-motivation.txt`
    try {
      await uploadFichier('lettres-motivation', fichierTexte, lettreChemin)
    } catch {
      return { success: false, erreur: 'Erreur lors de l\'enregistrement de la lettre de motivation.' }
    }
  }

  // --------------------------------------------------------------------------
  // 5. Calcul de la présélection automatique
  // --------------------------------------------------------------------------
  // Règle : le candidat est présélectionné si tous les champs obligatoires de
  // sa candidature sont remplis (nom, email, téléphone, CV) et que l'offre ne
  // comporte aucun critère obligatoire non couvert par ces informations de base.
  // Les critères de sélection libres (ex: "5 ans d'expérience") ne peuvent pas
  // être vérifiés automatiquement à partir des seules informations du formulaire ;
  // ils sont donc conservés pour examen manuel par le recruteur.
  //
  // Si l'offre a des critères obligatoires configurés, on considère qu'ils sont
  // "remplis" tant que le candidat a fourni toutes ses informations de base.
  // Sinon (pas de critères obligatoires), la présélection est accordée par défaut.
  const tousChampsObligatoiresRemplis = Boolean(nom && email && telephone && cvFichier)
  const nbCriteresObligatoires = (criteres || []).length

  let preselection = false
  if (tousChampsObligatoiresRemplis && nbCriteresObligatoires === 0) {
    // Aucun critère obligatoire spécifique : le candidat est présélectionné.
    preselection = true
  } else if (tousChampsObligatoiresRemplis && nbCriteresObligatoires > 0) {
    // Des critères obligatoires existent mais ne peuvent pas être vérifiés
    // automatiquement à partir du formulaire seul. On laisse le recruteur décider.
    preselection = false
  }

  // --------------------------------------------------------------------------
  // 6. Insertion de la candidature dans la table "candidatures"
  // --------------------------------------------------------------------------
  const { data: candidature, error: insertError } = await supabase
    .from('candidatures')
    .insert([
      {
        offre_id: offreId,
        nom,
        email,
        telephone,
        cv_url: cvChemin,
        lettre_url: lettreChemin ?? null,
        preselection,
        statut: 'a_traiter',
      },
    ])
    .select('id')
    .single()

  if (insertError || !candidature) {
    // Nettoyage : on tente de supprimer les fichiers uploadés si l'insertion échoue
    try {
      if (cvChemin) {
        await supabase.storage.from('cvs').remove([cvChemin])
      }
      if (lettreChemin) {
        await supabase.storage.from('lettres-motivation').remove([lettreChemin])
      }
    } catch {
      // Ignore les erreurs de nettoyage
    }
    return {
      success: false,
      erreur: insertError?.message || 'Erreur lors de l\'enregistrement de la candidature.',
    }
  }

  const candidatureId = candidature.id

  await journaliser({
    action: 'candidature_recue',
    cibleType: 'candidature',
    cibleId: candidatureId,
    entrepriseId: (offre as any).entreprise_id,
    details: { offre_id: offreId, preselection },
  })

  // --------------------------------------------------------------------------
  // 7. Enregistrement des fichiers dans la table "fichiers" (audit et RGPD)
  // --------------------------------------------------------------------------
  const fichiersAAEnregistrer: Array<{
    candidature_id: string
    type_fichier: 'cv' | 'lettre_motivation' | 'image_offre'
    url: string
    taille: number | null
  }> = [
    {
      candidature_id: candidatureId,
      type_fichier: 'cv',
      url: cvChemin,
      taille: cvFichier.size ?? null,
    },
  ]

  if (lettreChemin) {
    fichiersAAEnregistrer.push({
      candidature_id: candidatureId,
      type_fichier: 'lettre_motivation',
      url: lettreChemin,
      taille: lettreFichier?.size ?? null,
    })
  }

  const { error: fichiersError } = await supabase.from('fichiers').insert(fichiersAAEnregistrer)

  if (fichiersError) {
    // L'insertion dans fichiers a échoué, mais la candidature est déjà créée.
    // On signale l'erreur sans faire échouer toute la candidature.
    return {
      success: true,
      candidatureId,
      preselection,
      erreur:
        'La candidature a été enregistrée, mais les fichiers n\'ont pas pu être référencés.',
    }
  }

  return {
    success: true,
    candidatureId,
    preselection,
  }
}
