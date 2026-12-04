/** Modèles d'e-mails (français). Le contenu variable est toujours échappé. */

function echapper(texte: string) {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function pluriel(n: number, mot: string) {
  return `${n} ${mot}${n > 1 ? 's' : ''}`
}

function habiller(titre: string, paragraphes: string[], bouton: { libelle: string; lien: string } | null, pied: string) {
  const corps = paragraphes.map((p) => `<p style="margin:0 0 14px;line-height:1.55;color:#1f2937">${p}</p>`).join('')
  const cta = bouton
    ? `<p style="margin:22px 0"><a href="${echapper(bouton.lien)}" style="background:#1f4e79;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;display:inline-block">${echapper(bouton.libelle)}</a></p>`
    : ''
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f3f4f6;padding:24px;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;padding:28px">
<tr><td>
<p style="margin:0 0 18px;font-size:18px;font-weight:700;color:#1f4e79">ATS Select RH</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#111827">${titre}</h1>
${corps}${cta}
<p style="margin:24px 0 0;font-size:12px;color:#6b7280;line-height:1.5">${pied}</p>
</td></tr></table></td></tr></table></body></html>`
}

export interface ContexteRappel {
  type: string // essai_j7, essai_j3, essai_j1, abonnement_j7, abonnement_j3, abonnement_j1, expire
  nomEntreprise: string
  prenom: string | null
  jours: number
  finLisible: string
  lien: string
}

export function modeleRappel(c: ContexteRappel) {
  const entreprise = echapper(c.nomEntreprise)
  const bonjour = c.prenom ? `Bonjour ${echapper(c.prenom)},` : 'Bonjour,'
  const pied = `Vous recevez cet e-mail car vous êtes administrateur de « ${entreprise} » sur ATS Select RH.`
  const estExpire = c.type === 'expire'
  const estEssai = c.type.startsWith('essai')

  let sujet: string
  let titre: string
  let paragraphes: string[]
  let libelleBouton: string
  let texte: string

  if (estExpire) {
    sujet = 'Votre accès à ATS Select RH est terminé'
    titre = 'Votre accès est terminé'
    paragraphes = [
      bonjour,
      `L'accès de <strong>${entreprise}</strong> à ATS Select RH est arrivé à son terme. Vos offres ne sont plus visibles par les candidats et la gestion de vos candidatures est suspendue.`,
      'Rien n\'est perdu : vos offres et vos candidatures sont conservées et redeviennent disponibles dès le paiement de l\'abonnement.',
    ]
    libelleBouton = "S'abonner maintenant"
    texte = `${c.prenom ? `Bonjour ${c.prenom},` : 'Bonjour,'}\n\nL'accès de ${c.nomEntreprise} à ATS Select RH est terminé. Vos offres ne sont plus visibles et la gestion des candidatures est suspendue. Rien n'est perdu : tout redevient disponible dès le paiement.\n\nS'abonner : ${c.lien}\n`
  } else {
    const nature = estEssai ? "votre période d'essai gratuite" : 'votre abonnement'
    const delai = c.jours <= 1 ? 'demain ou aujourd\'hui' : `dans ${pluriel(c.jours, 'jour')}`
    sujet = c.jours <= 1 ? `Dernier jour : ${nature} se termine` : `${estEssai ? 'Votre essai gratuit se termine' : 'Votre abonnement expire'} dans ${pluriel(c.jours, 'jour')}`
    titre = estEssai ? "Votre essai gratuit se termine bientôt" : 'Votre abonnement expire bientôt'
    paragraphes = [
      bonjour,
      `${estEssai ? 'La période d\'essai gratuite' : 'L\'abonnement'} de <strong>${entreprise}</strong> se termine ${c.jours <= 1 ? 'très bientôt' : delai}, le <strong>${echapper(c.finLisible)}</strong>.`,
      'Pour continuer à publier des offres et traiter vos candidatures sans interruption, ' + (estEssai ? 'abonnez-vous' : 'renouvelez votre abonnement') + ' dès maintenant. Le paiement est sécurisé et prend quelques instants.',
      estEssai ? '' : "La nouvelle période s'ajoute à la fin de la période en cours : vous ne perdez aucun jour.",
    ].filter(Boolean)
    libelleBouton = estEssai ? "S'abonner" : "Renouveler l'abonnement"
    texte = `${c.prenom ? `Bonjour ${c.prenom},` : 'Bonjour,'}\n\n${estEssai ? "La période d'essai gratuite" : "L'abonnement"} de ${c.nomEntreprise} se termine le ${c.finLisible}.\nPour continuer sans interruption : ${c.lien}\n`
  }

  return {
    sujet,
    texte: `${texte}\n--\n${pied.replace(/&laquo;|«|»/g, '"')}`,
    html: habiller(titre, paragraphes, { libelle: libelleBouton, lien: c.lien }, pied),
  }
}

export function modeleConfirmationPaiement(c: { nomEntreprise: string; prenom: string | null; finLisible: string; lien: string }) {
  const entreprise = echapper(c.nomEntreprise)
  const sujet = 'Paiement reçu : votre abonnement est actif'
  const pied = `Vous recevez cet e-mail car vous êtes administrateur de « ${entreprise} » sur ATS Select RH.`
  return {
    sujet,
    texte: `${c.prenom ? `Bonjour ${c.prenom},` : 'Bonjour,'}\n\nNous avons bien reçu votre paiement. L'abonnement de ${c.nomEntreprise} est actif jusqu'au ${c.finLisible}.\n\nMerci de votre confiance.\n${c.lien}\n`,
    html: habiller(
      'Paiement reçu, merci !',
      [
        c.prenom ? `Bonjour ${echapper(c.prenom)},` : 'Bonjour,',
        `Nous avons bien reçu votre paiement. L'abonnement de <strong>${entreprise}</strong> est actif jusqu'au <strong>${echapper(c.finLisible)}</strong>.`,
        'Merci de votre confiance.',
      ],
      { libelle: 'Voir mon abonnement', lien: c.lien },
      pied
    ),
  }
}

export function modeleTest() {
  return {
    sujet: "Test d'envoi : ATS Select RH",
    texte: "Si vous lisez ce message, l'envoi d'e-mails de votre plateforme fonctionne.",
    html: habiller(
      'Test réussi',
      ["Si vous lisez ce message, l'envoi d'e-mails de votre plateforme ATS Select RH fonctionne."],
      null,
      'Message de test envoyé depuis l’espace super admin.'
    ),
  }
}
