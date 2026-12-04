import { cache } from 'react'
import { createSupabaseServerClient } from '@/lib/supabase'
import type { ParametresPlateforme } from '@/lib/abonnement-calcul'

export * from '@/lib/abonnement-calcul'

const PAR_DEFAUT: ParametresPlateforme = {
  abonnement_obligatoire: false,
  duree_essai_jours: 30,
  duree_abonnement_jours: 30,
  chariow_product_id: null,
}

/** Paramètres de la plateforme (lus une seule fois par requête). */
export const getParametres = cache(async (): Promise<ParametresPlateforme> => {
  const supabase = createSupabaseServerClient()
  const { data } = await supabase
    .from('parametres_plateforme')
    .select('abonnement_obligatoire, duree_essai_jours, duree_abonnement_jours, chariow_product_id')
    .eq('id', true)
    .single()
  return (data as ParametresPlateforme | null) ?? PAR_DEFAUT
})
