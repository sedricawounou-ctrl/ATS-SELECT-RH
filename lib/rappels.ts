import { createSupabaseServerClient } from '@/lib/supabase'
import { getParametres } from '@/lib/abonnement'
import { determinerRappel } from '@/lib/rappels-calcul'
import { emailConfigure, envoyerEmail } from '@/lib/email'
import { modeleConfirmationPaiement, modeleRappel } from '@/lib/email-modeles'
import { journaliser } from '@/lib/journal'
import { formaterJour } from '@/lib/journal-libelles'

const LIMITE_PAR_EXECUTION = 300

function urlAbonnement() {
  const site = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://ats-select-rh.vercel.app').replace(/\/$/, '')
  return `${site}/abonnement`
}

async function administrateursDeLEntreprise(entrepriseId: string) {
  const supabase = createSupabaseServerClient()
  const { data } = await supabase
    .from('utilisateurs')
    .select('email, nom_complet')
    .eq('entreprise_id', entrepriseId)
    .eq('role', 'administrateur')
    .eq('suspendu', false)
  return (data ?? []) as { email: string; nom_complet: string | null }[]
}

export interface ResumeRappels {
  actif: boolean
  raison?: string
  envoyes: number
  entreprises: number
  echecs: number
}

/**
 * Envoie les e-mails de rappel d'abonnement aux administrateurs d'entreprise.
 * - Essai ou abonnement : un rappel à 7, 3 puis 1 jour(s) de la fin.
 * - Accès terminé depuis moins de 3 jours : un seul message « accès terminé ».
 * Chaque rappel n'est envoyé qu'une seule fois par période (table rappels_envoyes) :
 * on peut donc relancer cette fonction autant de fois que l'on veut.
 */
export async function executerRappels(): Promise<ResumeRappels> {
  const vide = { envoyes: 0, entreprises: 0, echecs: 0 }
  const parametres = await getParametres()

  if (!parametres.abonnement_obligatoire) {
    return { actif: false, raison: "L'exigence d'abonnement est désactivée : aucun rappel n'est envoyé.", ...vide }
  }
  if (!emailConfigure()) {
    return { actif: false, raison: "L'envoi d'e-mails n'est pas configuré.", ...vide }
  }

  const supabase = createSupabaseServerClient()
  const maintenant = new Date()
  const resume: ResumeRappels = { actif: true, ...vide }

  for (let de = 0; ; de += 1000) {
    const { data: entreprises, error } = await supabase
      .from('entreprises')
      .select('id, nom, statut_compte, exemptee_abonnement, abonnement_expire_le, essai_fin_le')
      .eq('statut_compte', 'actif')
      .eq('exemptee_abonnement', false)
      .order('id')
      .range(de, de + 999)

    if (error || !entreprises) break

    for (const e of entreprises) {
      if (resume.envoyes >= LIMITE_PAR_EXECUTION) {
        resume.raison = `Limite de ${LIMITE_PAR_EXECUTION} e-mails atteinte : la suite sera envoyée à la prochaine exécution.`
        return resume
      }

      const rappel = determinerRappel(e, parametres, maintenant)
      if (!rappel) continue
      const { type, fin, jours } = rappel

      // Réserver ce rappel (la contrainte d'unicité empêche tout doublon)
      const { error: erreurReservation } = await supabase
        .from('rappels_envoyes')
        .insert([{ entreprise_id: e.id, type, periode_fin: fin }])
      if (erreurReservation) continue // déjà envoyé (ou erreur : on réessaiera)

      const destinataires = await administrateursDeLEntreprise(e.id)
      let reussis = 0

      for (const d of destinataires) {
        const modele = modeleRappel({
          type,
          nomEntreprise: e.nom,
          prenom: d.nom_complet ? d.nom_complet.split(/\s+/)[0] : null,
          jours,
          finLisible: formaterJour(fin),
          lien: urlAbonnement(),
        })
        const res = await envoyerEmail({ a: d.email, sujet: modele.sujet, texte: modele.texte, html: modele.html })
        if (res.ok) reussis++
        else resume.echecs++
      }

      if (reussis === 0) {
        // Rien n'est parti : on libère la réservation pour réessayer à la prochaine exécution
        await supabase.from('rappels_envoyes').delete().eq('entreprise_id', e.id).eq('type', type).eq('periode_fin', fin)
        continue
      }

      await supabase
        .from('rappels_envoyes')
        .update({ destinataires: reussis })
        .eq('entreprise_id', e.id)
        .eq('type', type)
        .eq('periode_fin', fin)
      await journaliser({
        action: 'rappel_abonnement_envoye',
        cibleType: 'entreprise',
        cibleId: e.id,
        entrepriseId: e.id,
        details: { type, destinataires: reussis },
      })
      resume.envoyes += reussis
      resume.entreprises++
    }

    if (entreprises.length < 1000) break
  }

  return resume
}

/** E-mail de confirmation envoyé aux administrateurs quand un paiement est crédité. */
export async function envoyerConfirmationPaiement(entrepriseId: string, nomEntreprise: string, fin: string) {
  if (!emailConfigure()) return
  try {
    for (const d of await administrateursDeLEntreprise(entrepriseId)) {
      const modele = modeleConfirmationPaiement({
        nomEntreprise,
        prenom: d.nom_complet ? d.nom_complet.split(/\s+/)[0] : null,
        finLisible: formaterJour(fin),
        lien: urlAbonnement(),
      })
      await envoyerEmail({ a: d.email, sujet: modele.sujet, texte: modele.texte, html: modele.html })
    }
  } catch {
    // Une confirmation qui échoue ne doit jamais annuler un paiement déjà crédité.
  }
}
