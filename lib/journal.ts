import { createSupabaseServerClient } from '@/lib/supabase'

interface Acteur {
  id: string
  email: string
}

/**
 * Enregistre un événement dans le journal d'activité (consultable par le super admin).
 * Ne lève jamais d'erreur : un échec de journalisation ne doit pas bloquer l'action.
 * Ne jamais y placer de mot de passe, de contenu de CV ou de donnée sensible.
 */
export async function journaliser(evenement: {
  acteur?: Acteur | null
  action: string
  cibleType?: string
  cibleId?: string
  entrepriseId?: string | null
  details?: Record<string, unknown>
}) {
  try {
    const supabase = createSupabaseServerClient()
    await supabase.from('journal_activite').insert([
      {
        acteur_id: evenement.acteur?.id ?? null,
        acteur_email: evenement.acteur?.email ?? null,
        action: evenement.action,
        cible_type: evenement.cibleType ?? null,
        cible_id: evenement.cibleId ?? null,
        entreprise_id: evenement.entrepriseId ?? null,
        details: evenement.details ?? {},
      },
    ])
  } catch {
    // Journalisation « au mieux » : on ignore l'erreur.
  }
}
