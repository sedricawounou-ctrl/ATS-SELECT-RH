/** Libellés lisibles des événements du journal et groupes de filtres. */
export const LIBELLES_ACTIONS: Record<string, string> = {
  inscription: 'Inscription',
  connexion: 'Connexion',
  connexion_refusee_suspendu: 'Connexion refusée (compte suspendu)',
  mot_de_passe_modifie: 'Mot de passe modifié',
  offre_creee: 'Offre créée',
  offre_modifiee: 'Offre modifiée',
  offre_publiee: 'Offre publiée',
  offre_archivee: 'Offre archivée',
  candidature_recue: 'Candidature reçue',
  candidature_statut_modifie: 'Statut de candidature modifié',
  recruteur_ajoute: 'Recruteur ajouté',
  recruteur_supprime: 'Recruteur supprimé',
  entreprise_modifiee: 'Entreprise modifiée',
  admin_utilisateur_suspendu: 'Compte suspendu (super admin)',
  admin_utilisateur_reactive: 'Compte réactivé (super admin)',
  admin_entreprise_suspendue: 'Entreprise suspendue (super admin)',
  admin_entreprise_reactivee: 'Entreprise réactivée (super admin)',
  admin_entreprise_verifiee: 'Entreprise vérifiée (super admin)',
  admin_entreprise_verification_retiree: 'Vérification retirée (super admin)',
  admin_abonnement_modifie: 'Abonnement modifié (super admin)',
  admin_abonnement_obligatoire_active: "Exigence d'abonnement activée (super admin)",
  admin_abonnement_obligatoire_desactive: "Exigence d'abonnement désactivée (super admin)",
  admin_parametres_abonnement_modifies: "Paramètres d'abonnement modifiés (super admin)",
  admin_entreprise_exemption_activee: 'Exemption accordée (super admin)',
  admin_entreprise_exemption_retiree: 'Exemption retirée (super admin)',
  admin_paiement_rattache: 'Paiement rattaché à une entreprise (super admin)',
  admin_export_contacts: 'Export de contacts (super admin)',
  admin_offre_externe_creee: 'Offre externe créée (super admin)',
  admin_offre_externe_modifiee: 'Offre externe modifiée (super admin)',
  admin_offre_externe_statut: 'Statut d’une offre externe modifié (super admin)',
  admin_offre_externe_supprimee: 'Offre externe supprimée (super admin)',
  abonnement_paiement_recu: "Paiement d'abonnement reçu",
  rappel_abonnement_envoye: "Rappel d'abonnement envoyé par e-mail",
  abonnement_paiement_non_attribue: 'Paiement reçu sans entreprise identifiée',
}

export const GROUPES_ACTIONS: Record<string, { libelle: string; actions: string[] }> = {
  comptes: {
    libelle: 'Comptes et connexions',
    actions: ['inscription', 'connexion', 'connexion_refusee_suspendu', 'mot_de_passe_modifie'],
  },
  offres: {
    libelle: 'Offres',
    actions: ['offre_creee', 'offre_modifiee', 'offre_publiee', 'offre_archivee'],
  },
  candidatures: {
    libelle: 'Candidatures',
    actions: ['candidature_recue', 'candidature_statut_modifie'],
  },
  entreprises: {
    libelle: 'Entreprises et équipes',
    actions: ['recruteur_ajoute', 'recruteur_supprime', 'entreprise_modifiee'],
  },
  abonnements: {
    libelle: 'Abonnements et paiements',
    actions: [
      'abonnement_paiement_recu',
      'rappel_abonnement_envoye',
      'abonnement_paiement_non_attribue',
      'admin_abonnement_modifie',
      'admin_abonnement_obligatoire_active',
      'admin_abonnement_obligatoire_desactive',
      'admin_parametres_abonnement_modifies',
      'admin_entreprise_exemption_activee',
      'admin_entreprise_exemption_retiree',
      'admin_paiement_rattache',
    ],
  },
  administration: {
    libelle: 'Actions du super admin',
    actions: [
      'admin_export_contacts',
      'admin_offre_externe_creee',
      'admin_offre_externe_modifiee',
      'admin_offre_externe_statut',
      'admin_offre_externe_supprimee',
      'admin_utilisateur_suspendu',
      'admin_utilisateur_reactive',
      'admin_entreprise_suspendue',
      'admin_entreprise_reactivee',
      'admin_entreprise_verifiee',
      'admin_entreprise_verification_retiree',
      'admin_abonnement_modifie',
    ],
  },
}

export function libelleAction(action: string) {
  return LIBELLES_ACTIONS[action] ?? action
}

export function formaterDate(date: string | null | undefined) {
  if (!date) return '—'
  return new Date(date).toLocaleString('fr-FR', {
    timeZone: 'Africa/Porto-Novo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formaterJour(date: string | null | undefined) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('fr-FR', {
    timeZone: 'Africa/Porto-Novo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function resumerDetails(details: unknown) {
  if (!details || typeof details !== 'object') return ''
  return Object.entries(details as Record<string, unknown>)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${k} : ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' · ')
}
