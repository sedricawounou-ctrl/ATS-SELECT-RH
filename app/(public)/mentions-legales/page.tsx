import Link from 'next/link'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page Mentions légales.
 * Informations légales obligatoires sur l'éditeur et l'hébergeur du site.
 * Accessible depuis le footer de toutes les pages publiques.
 */
export default function PageMentionsLegales() {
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
          Retour à l'accueil
        </Link>

        <article className="bg-white rounded-8px border border-fond-secondaire p-6 sm:p-8 shadow-sm">
          <header className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-texte-principal">
              Mentions légales
            </h1>
            <p className="text-texte-secondaire mt-2">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </header>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              1. Éditeur du site
            </h2>
            <dl className="space-y-3 text-texte-secondaire">
              <div>
                <dt className="font-medium text-texte-principal">Nom de l'entreprise :</dt>
                <dd className="mt-1">ATS Select RH</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Forme juridique :</dt>
                <dd className="mt-1">SARL</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Adresse du siège social :</dt>
                <dd className="mt-1">
                  123 Rue de la Recrutement<br />
                  75001 Paris<br />
                  France
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Email de contact :</dt>
                <dd className="mt-1">
                  <a
                    href="mailto:contact@ats-select-rh.fr"
                    className="text-primaire hover:underline"
                  >
                    contact@ats-select-rh.fr
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Numéro de téléphone :</dt>
                <dd className="mt-1">
                  <a
                    href="tel:+33123456789"
                    className="text-primaire hover:underline"
                  >
                    +33 1 23 45 67 89
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">SIRET :</dt>
                <dd className="mt-1">123 456 789 00012</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Code APE :</dt>
                <dd className="mt-1">6201Z — Programmation informatique</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Numéro TVA intracommunautaire :</dt>
                <dd className="mt-1">FR 12 123456789</dd>
              </div>
            </dl>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              2. Directeur de la publication
            </h2>
            <p className="text-texte-secondaire">
              Le directeur de la publication du site est l&apos;administrateur de
              l&apos;entreprise ATS Select RH, en sa qualité de représentant légal.
            </p>
            <p className="text-texte-secondaire mt-2">
              Contact : <a href="mailto:admin@ats-select-rh.fr" className="text-primaire hover:underline">admin@ats-select-rh.fr</a>
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              3. Hébergeur du site
            </h2>
            <dl className="space-y-3 text-texte-secondaire">
              <div>
                <dt className="font-medium text-texte-principal">Hébergeur principal :</dt>
                <dd className="mt-1">Vercel Inc.</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Adresse :</dt>
                <dd className="mt-1">340 S Lemon Ave, Walnut, CA 91789, États-Unis</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Site web :</dt>
                <dd className="mt-1">
                  <a
                    href="https://vercel.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primaire hover:underline"
                  >
                    https://vercel.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Base de données et authentification :</dt>
                <dd className="mt-1">Supabase</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Adresse :</dt>
                <dd className="mt-1">
                  Supabase Inc., 543 Howard St, San Francisco, CA 94105,
                  États-Unis
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Site web :</dt>
                <dd className="mt-1">
                  <a
                    href="https://supabase.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primaire hover:underline"
                  >
                    https://supabase.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Cache et files d'attente :</dt>
                <dd className="mt-1">Upstash (Redis)</dd>
              </div>
              <div>
                <dt className="font-medium text-texte-principal">Site web :</dt>
                <dd className="mt-1">
                  <a
                    href="https://upstash.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primaire hover:underline"
                  >
                    https://upstash.com
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              4. Propriété intellectuelle
            </h2>
            <p className="text-texte-secondaire mb-4">
              L'ensemble des éléments composant ce site (textes, images, logos,
              structure, code source, charte graphique) sont la propriété
              exclusive de ATS Select RH, sauf mentions contraires.
            </p>
            <p className="text-texte-secondaire">
              Toute reproduction, représentation, modification, publication,
              adaptation de tout ou partie des éléments du site, quel que soit
              le moyen ou le procédé utilisé, est interdite sans autorisation
              préalable écrite de ATS Select RH, et constituerait une contrefaçon
              sanctionnée par les articles L.335-2 et suivants du Code de la
              propriété intellectuelle.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              5. Responsabilité
            </h2>
            <p className="text-texte-secondaire mb-4">
              ATS Select RH s'efforce de fournir sur ce site des informations aussi
              précises que possible. Toutefois, ATS Select RH ne pourra être tenue
              responsable des omissions, inexactitudes ou carences dans la mise
              à jour, qu'elles soient de son fait ou du fait des tiers partenaires
              qui lui fournissent ces informations.
            </p>
            <p className="text-texte-secondaire">
              Tous les informations indiquées sur le site sont données à titre
              indicatif, sont non exhaustives, et sont susceptibles d'évoluer.
              Elles sont données sous réserve de modifications ayant été
              apportées depuis leur mise en ligne.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              6. Liens hypertextes
            </h2>
            <p className="text-texte-secondaire">
              Le site peut contenir des liens hypertextes vers d'autres sites
              web. ATS Select RH n'exerce aucun contrôle sur le contenu de ces sites
              et décline toute responsabilité quant aux informations qui y sont
              présentées. L'utilisateur assume l'entière responsabilité de
              l'utilisation qu'il fait de ces liens.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              7. Droit applicable et juridiction compétente
            </h2>
            <p className="text-texte-secondaire">
              Les présentes mentions légales sont régies par le droit français.
              En cas de litige, et à défaut de résolution amiable, les tribunaux
              français seront seuls compétents.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-texte-principal mb-4">
              8. Contact
            </h2>
            <p className="text-texte-secondaire">
              Pour toute question relative aux présentes mentions légales, vous
              pouvez nous contacter :
            </p>
            <ul className="list-disc list-inside space-y-2 text-texte-secondaire mt-2">
              <li>
                Par email : <a href="mailto:contact@ats-select-rh.fr" className="text-primaire hover:underline">contact@ats-select-rh.fr</a>
              </li>
              <li>
                Par courrier : ATS Select RH — 123 Rue de la Recrutement, 75001 Paris,
                France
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