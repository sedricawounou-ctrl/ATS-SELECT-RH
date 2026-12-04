import Link from 'next/link'
import { getOffreExternePublique } from '@/lib/offres-externes'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

/**
 * Page publique d'une offre publiée par un recruteur partenaire.
 * Le bouton « Postuler » redirige vers la plateforme du recruteur (ou ouvre la messagerie).
 */
export default async function OffreExternePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const offre = await getOffreExternePublique(id)

  if (!offre) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">Cette offre n'est plus disponible</h1>
            <p className="text-texte-secondaire mb-6">L'offre n'existe pas, n'est plus publiée ou sa date limite est dépassée.</p>
            <Link href="/" className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
              Retour à la liste des offres
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  const hrefPostuler = offre.estEmail ? offre.lien : `/offres-externes/${offre.id}/postuler`

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-texte-secondaire mb-6 hover:underline">
          ← Retour aux offres
        </Link>

        {offre.imageUrl && (
          <div className="mb-6 rounded-6px overflow-hidden bg-fond-secondaire shadow-sm">
            <img src={offre.imageUrl} alt={`Image de l'offre : ${offre.titre}`} className="w-full max-h-72 object-cover" decoding="async" />
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0">
            <span className="inline-block text-xs font-medium uppercase px-2 py-0.5 rounded-4px bg-primaire/10 text-primaire mb-2">
              Offre d'un recruteur partenaire
            </span>
            <h1 className="text-3xl font-bold text-texte-principal mb-1">{offre.titre}</h1>
            <p className="text-lg text-texte-secondaire mb-2">{offre.entreprise}</p>
            {offre.localisation && (
              <p className="text-sm text-texte-principal mb-1">
                <span aria-hidden="true">📍</span> {offre.localisation}
              </p>
            )}
            {offre.dateLimite && (
              <p className="text-sm text-texte-secondaire mb-4">À postuler avant le {formaterJour(offre.dateLimite)}</p>
            )}

            {offre.description && (
              <div className="mt-6 mb-6">
                <h2 className="text-lg font-semibold text-texte-principal mb-3">Description de l'offre</h2>
                <div className="text-texte-secondaire leading-relaxed">
                  {offre.description.split('\n').map((ligne, i) =>
                    ligne.trim() ? (
                      <p key={i} className="mb-3 break-words">{ligne}</p>
                    ) : (
                      <div key={i} className="h-2" />
                    )
                  )}
                </div>
              </div>
            )}

            {offre.documents.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-texte-principal mb-3">
                  {offre.documents.length > 1 ? "Documents de l'offre" : "Document de l'offre"}
                </h2>
                <ul className="space-y-4">
                  {offre.documents.map((d) =>
                    d.type === 'application/pdf' ? (
                      <li key={d.chemin}>
                        <a
                          href={d.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 rounded-6px border border-fond-secondaire bg-white p-4 shadow-sm hover:border-primaire transition-colors"
                        >
                          <span className="text-2xl" aria-hidden="true">📄</span>
                          <span className="flex-1 min-w-0">
                            <span className="block font-medium text-texte-principal break-words">{d.nom}</span>
                            <span className="block text-xs text-texte-secondaire">Document PDF · s'ouvre dans un nouvel onglet</span>
                          </span>
                        </a>
                      </li>
                    ) : (
                      <li key={d.chemin}>
                        <a href={d.url} target="_blank" rel="noopener noreferrer">
                          <img src={d.url} alt={d.nom} className="w-full rounded-6px border border-fond-secondaire bg-white" loading="lazy" decoding="async" />
                        </a>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}
          </div>

          <div className="w-full lg:w-72 flex-shrink-0">
            <div className="bg-white rounded-8px border border-fond-secondaire p-5 shadow-sm sticky top-24">
              <h3 className="text-base font-semibold text-texte-principal mb-3">Postuler à cette offre</h3>
              <p className="text-sm text-texte-secondaire mb-4">
                {offre.estEmail
                  ? `Cette offre est publiée par ${offre.entreprise}. Le bouton ouvre votre messagerie pour écrire directement au recruteur.`
                  : `Cette offre est publiée par ${offre.entreprise}. Le bouton vous redirige vers sa plateforme de candidature.`}
              </p>
              <a
                href={hrefPostuler}
                {...(offre.estEmail ? {} : { target: '_blank', rel: 'noopener noreferrer nofollow' })}
                className="w-full inline-block text-center bg-primaire text-white text-sm font-medium px-4 py-3 rounded-4px hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Postuler
              </a>
              <p className="text-xs text-texte-secondaire mt-3">
                Votre candidature est reçue par le recruteur, pas par ATS Select RH.
              </p>
            </div>
          </div>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}
