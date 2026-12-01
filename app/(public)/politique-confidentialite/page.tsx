import Link from 'next/link'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page Politique de confidentialité.
 * Conforme au RGPD - Informations sur le traitement des données personnelles.
 * Accessible depuis le footer de toutes les pages publiques.
 */
export default function PagePolitiqueConfidentialite() {
  return (
    <div className="min-h-screen bg-fond-secondaire">
      <EnTetePage />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-texte-secondaire hover:text-primaire hover:underline mb-8"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Retour à l&apos;accueil
        </Link>

        <article className="bg-white rounded-8px border border-fond-secondaire p-6 sm:p-8 shadow-sm">
          <header className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-texte-principal">
              Politique de confidentialité
            </h1>
            <p className="text-texte-secondaire mt-2">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <p className="text-texte-secondaire mt-4">
              La présente politique de confidentialité explique quelles données
              personnelles sont collectées lorsque vous utilisez ATS Select RH,
              pourquoi elles le sont, comment elles sont utilisées et quels sont
              vos droits.
            </p>
          </header>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              1. Responsable du traitement
            </h2>
            <dl className="space-y-2 text-texte-secondaire">
              <div>
                <dt className="font-medium text-texte-principal">Identité :</dt>
                <dd className="mt-1">ATS Select RH (SARL)</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Adresse :</dt>
                <dd className="mt-1">
                  123 Rue de la Recrutement, 75001 Paris, France
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Email DPO (Délégué à la protection des données) :</dt>
                <dd className="mt-1">
                  <a
                    href="mailto:dpo@ats-select-rh.fr"
                    className="text-primaire hover:underline"
                  >
                    dpo@ats-select-rh.fr
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              2. Données collectées
            </h2>
            <p className="text-texte-secondaire mb-4">
              Nous collectons uniquement les données strictement nécessaires aux
              finalités décrites ci-dessous.
            </p>

            <h3 className="font-medium text-texte-principal mb-3">
              2.1 Lors de la création de compte (recruteur ou administrateur)
            </h3>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire mb-6">
              <li>Nom complet</li>
              <li>Adresse email</li>
              <li>Mot de passe (haché, jamais stocké en clair)</li>
              <li>Rôle (recruteur ou administrateur)</li>
              <li>Identifiant de l&apos;entreprise de rattachement</li>
            </ul>

            <h3 className="font-medium text-texte-principal mb-3">
              2.2 Lors d&apos;une candidature (candidat)
            </h3>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire mb-6">
              <li>Nom complet</li>
              <li>Adresse email</li>
              <li>Numéro de téléphone (optionnel)</li>
              <li>CV (fichier PDF, stocké de façon sécurisée)</li>
              <li>Lettre de motivation (texte ou fichier, optionnel)</li>
              <li>Réponses aux critères obligatoires de l&apos;offre (diplôme, expérience, compétences)</li>
            </ul>

            <h3 className="font-medium text-texte-principal mb-3">
              2.3 Lors de la navigation (données techniques)
            </h3>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire mb-6">
              <li>Adresse IP (anonymisée dans les logs)</li>
              <li>Type et version du navigateur</li>
              <li>Système d&apos;exploitation</li>
              <li>Pages visitées et durée de visite</li>
              <li>Référent (page d&apos;origine)</li>
            </ul>
            <p className="text-texte-secondaire text-sm">
              Ces données techniques sont collectées via les logs serveur standards
              et ne sont pas croisées avec les données d&apos;identification.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              3. Finalités du traitement
            </h2>
            <p className="text-texte-secondaire mb-4">
              Vos données sont traitées pour les finalités suivantes, sur la base
              juridique indiquée :
            </p>
            <dl className="space-y-4 text-texte-secondaire">
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Gestion des candidatures et du processus de recrutement
                </dt>
                <dd className="mt-1">
                  <strong>Base légale :</strong> Exécution de mesures
                  précontractuelles (article 6.1.b RGPD) — vous postulez à une
                  offre, nous traitons votre candidature.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Gestion des comptes recruteur et administrateur
                </dt>
                <dd className="mt-1">
                  <strong>Base légale :</strong> Exécution du contrat
                  (article 6.1.b RGPD) — création et utilisation de votre espace
                  recruteur.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Communication liée au recrutement
                </dt>
                <dd className="mt-1">
                  <strong>Base légale :</strong> Intérêt légitime (article 6.1.f
                  RGPD) — vous contacter au sujet de votre candidature ou de
                  votre compte.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Sécurité et prévention de la fraude
                </dt>
                <dd className="mt-1">
                  <strong>Base légale :</strong> Intérêt légitime (article 6.1.f
                  RGPD) — protéger la plateforme contre les abus.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Respect des obligations légales
                </dt>
                <dd className="mt-1">
                  <strong>Base légale :</strong> Obligation légale (article 6.1.c
                  RGPD) — conservation des pièces justificatives, réponse aux
                  autorités.
                </dd>
              </div>
            </dl>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              4. Durée de conservation des données
            </h2>
            <dl className="space-y-4 text-texte-secondaire">
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Données de compte (recruteur, administrateur)
                </dt>
                <dd className="mt-1">
                  Conservées tant que le compte est actif. Supprimées sous
                  30 jours après fermeture du compte sur demande, ou après 3 ans
                  d&apos;inactivité (conformément aux recommandations CNIL).
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Candidatures (CV, lettre, coordonnées, réponses aux critères)
                </dt>
                <dd className="mt-1">
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>
                      <strong>Candidature refusée :</strong> 2 ans maximum après
                      la décision de refus (durée légale de prescription pour
                      discrimination à l&apos;embauche).
                    </li>
                    <li>
                      <strong>Candidature acceptée :</strong> Transférées dans
                      le dossier salarié, conservées selon la législation du
                      travail (5 ans après départ).
                    </li>
                    <li>
                      <strong>Candidature retirée par le candidat :</strong>
                      Supprimées sous 30 jours.
                    </li>
                  </ul>
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Logs de navigation (adresse IP, navigateur, pages visitées)
                </dt>
                <dd className="mt-1">
                  13 mois maximum (conformément à la directive ePrivacy et
                  recommandations CNIL), puis anonymisés ou supprimés.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Documents comptables et factures
                </dt>
                <dd className="mt-1">
                  10 ans (obligation légale, Code de commerce).
                </dd>
              </div>
            </dl>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              5. Destinataires des données
            </h2>
            <p className="text-texte-secondaire mb-4">
              Vos données ne sont jamais vendues ni louées à des tiers. Elles
              peuvent être communiquées à :
            </p>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire">
              <li>
                <strong>Les recruteurs de votre entreprise :</strong> pour
                l&apos;instruction de votre candidature (accès limité aux candidatures
                de leurs offres).
              </li>
              <li>
                <strong>L&apos;administrateur de l&apos;entreprise :</strong> pour la
                gestion globale du recrutement.
              </li>
              <li>
                <strong>Nos sous-traitants techniques :</strong> Vercel
                (hébergement), Supabase (base de données, authentification,
                stockage fichiers), Upstash (cache Redis). Ils traitent les
                données pour notre compte uniquement, sous contrat de
                sous-traitance RGPD (DPA).
              </li>
              <li>
                <strong>Autorités judiciaires ou administratives :</strong> sur
                réquisition légale.
              </li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              6. Transferts hors Union européenne
            </h2>
            <p className="text-texte-secondaire mb-4">
              Certains de nos sous-traitants sont basés hors UE (Vercel, Supabase
              aux États-Unis). Les transferts sont encadrés par :
            </p>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire">
              <li>Des clauses contractuelles types (CCT) de la Commission européenne</li>
              <li>Les certifications des prestataires (Data Privacy Framework pour les USA)</li>
              <li>Des mesures techniques et organisationnelles supplémentaires (chiffrement au repos et en transit)</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              7. Vos droits (RGPD)
            </h2>
            <p className="text-texte-secondaire mb-4">
              Conformément au Règlement Général sur la Protection des Données
              (RGPD), vous disposez des droits suivants :
            </p>
            <dl className="space-y-4 text-texte-secondaire">
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit d&apos;accès (article 15)
                </dt>
                <dd className="mt-1">
                  Obtenir la confirmation que vos données sont traitées, et en
                  recevoir une copie lisible.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit de rectification (article 16)
                </dt>
                <dd className="mt-1">
                  Faire corriger des données inexactes ou incomplètes.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit à l&apos;effacement / « droit à l&apos;oubli » (article 17)
                </dt>
                <dd className="mt-1">
                  Demander la suppression de vos données quand elles ne sont
                  plus nécessaires, ou si vous retirez votre consentement (sauf
                  obligation légale de conservation).
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit à la portabilité (article 20)
                </dt>
                <dd className="mt-1">
                  Recevoir vos données dans un format structuré, couramment
                  utilisé et lisible par machine, pour les transmettre à un
                  autre responsable de traitement.
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit à la limitation du traitement (article 18)
                </dt>
                <dd className="mt-1">
                  Demander le gel de l&apos;utilisation de vos données (ex. le temps
                  de vérifier leur exactitude).
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit d&apos;opposition (article 21)
                </dt>
                <dd className="mt-1">
                  Vous opposer à un traitement fondé sur l&apos;intérêt légitime
                  (ex. prospection, profilage).
                </dd>
              </div>
              <div className="bg-fond-secondaire p-4 rounded-6px">
                <dt className="font-medium text-texte-principal">
                  Droit de définir des directives post-mortem
                </dt>
                <dd className="mt-1">
                  Organiser le sort de vos données après votre décès (article 40-1
                  loi Informatique et Libertés).
                </dd>
              </div>
            </dl>

            <h3 className="font-medium text-texte-principal mb-3 mt-6">
              Comment exercer vos droits ?
            </h3>
            <p className="text-texte-secondaire mb-2">
              Adressez votre demande par email à :
              <a
                href="mailto:dpo@ats-select-rh.fr"
                className="font-medium text-primaire hover:underline"
              >
                dpo@ats-select-rh.fr
              </a>
            </p>
            <p className="text-texte-secondaire text-sm">
              Nous y répondrons dans un délai d&apos;un mois (prolongeable de deux
              mois pour les demandes complexes, dont nous vous informerons).
              Une pièce d&apos;identité pourra vous être demandée en cas de doute
              raisonnable sur votre identité.
            </p>
            <p className="text-texte-secondaire text-sm mt-2">
              En cas de désaccord, vous pouvez introduire une réclamation auprès
              de la CNIL (Commission Nationale de l&apos;Informatique et des Libertés)
              : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-primaire hover:underline">https://www.cnil.fr</a>
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              8. Sécurité des données
            </h2>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire">
              <li>
                <strong>Mots de passe :</strong> hachés avec bcrypt (coût 12),
                jamais stockés en clair.
              </li>
              <li>
                <strong>Fichiers (CV, lettres) :</strong> stockés dans un bucket
                Supabase Storage privé, accessibles uniquement via URLs signées
                à durée limitée (1 heure).
              </li>
              <li>
                <strong>Communications :</strong> HTTPS/TLS 1.2+ sur tout le
                site, HSTS activé.
              </li>
              <li>
                <strong>Base de données :</strong> chiffrement au repos (AES-256)
                et en transit (TLS), politiques RLS (Row Level Security) pour
                isoler les données par entreprise.
              </li>
              <li>
                <strong>Accès administrateur :</strong> limité aux comptes
                administrateur authentifiés, journalisé.
              </li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              9. Cookies et traceurs
            </h2>
            <p className="text-texte-secondaire mb-4">
              ATS Select RH n&apos;utilise <strong>aucun cookie publicitaire, de tracking,
              d&apos;analyse tiers ou de réseaux sociaux</strong>.
            </p>
            <p className="text-texte-secondaire mb-4">
              Seuls des cookies <strong>strictement techniques et nécessaires</strong>
              sont déposés :
            </p>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire mb-6">
              <li>
                <strong>Session Supabase Auth (sb-*-auth-token) :</strong>
                cookie HTTP-only, sécurisé, SameSite=Lax, durée de vie de la
                session. Permet de vous maintenir connecté.
              </li>
              <li>
                <strong>Cookie de consentement (optionnel) :</strong> si une
                bannière cookie est affichée, conservation du choix pendant 6 mois.
              </li>
            </ul>
            <p className="text-texte-secondaire">
              Vous pouvez configurer votre navigateur pour refuser ces cookies
              techniques, mais la connexion et l&apos;utilisation de l&apos;espace
              recruteur ne fonctionneront plus.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              10. Mineurs
            </h2>
            <p className="text-texte-secondaire">
              ATS Select RH n&apos;est pas destiné aux personnes de moins de 16 ans.
              Nous ne collectons pas sciemment de données concernant des mineurs.
              Si vous êtes parent ou tuteur légal et pensez que nous avons
              collecté des données d&apos;un mineur, contactez-nous à
              <a href="mailto:dpo@ats-select-rh.fr" className="text-primaire hover:underline">dpo@ats-select-rh.fr</a>
              pour que nous les supprimions.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              11. Modifications de la politique
            </h2>
            <p className="text-texte-secondaire">
              Cette politique peut être mise à jour pour refléter les évolutions
              légales, réglementaires ou techniques. La date de « Dernière mise à
              jour » en haut de page sera modifiée. En cas de changement
              significatif, une notification sera affichée sur le site ou envoyée
              par email aux utilisateurs connectés.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              12. Contact
            </h2>
            <p className="text-texte-secondaire mb-2">
              Pour toute question relative à cette politique ou à vos données
              personnelles :
            </p>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire">
              <li>
                Délégué à la protection des données (DPO) :
                <a href="mailto:dpo@ats-select-rh.fr" className="text-primaire hover:underline">dpo@ats-select-rh.fr</a>
              </li>
              <li>
                Par courrier : ATS Select RH — À l&apos;attention du DPO — 123 Rue de la
                Recrutement, 75001 Paris, France
              </li>
            </ul>
          </section>
        </article>
      </main>

      <PiedDePage />
    </div>
  )
}

// Les composants sont maintenant importés depuis @/components