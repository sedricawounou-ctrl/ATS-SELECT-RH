import Link from 'next/link'

/**
 * Carte d'une offre publiée par un recruteur partenaire (candidature sur sa propre plateforme).
 * Même présentation que CarteOffre, avec la mention « Offre partenaire ».
 */
export function CarteOffreExterne({
  id,
  titre,
  entreprise,
  localisation,
  imageUrl,
}: {
  id: string
  titre: string
  entreprise: string
  localisation: string
  imageUrl?: string
}) {
  return (
    <article className="rounded-8px border border-fond-secondaire bg-white p-4 shadow-sm hover:shadow-md transition-colors">
      {imageUrl ? (
        <div className="mb-3 rounded-6px overflow-hidden bg-fond-secondaire">
          <img src={imageUrl} alt={`Image de l'offre : ${titre}`} className="w-full h-32 object-cover" loading="lazy" decoding="async" />
        </div>
      ) : (
        <div className="mb-3 h-32 rounded-6px bg-fond-secondaire flex items-center justify-center">
          <span className="text-texte-secondaire text-sm">Offre sans image</span>
        </div>
      )}

      <div className="flex justify-between items-start gap-2 mb-1">
        <h3 className="text-lg font-semibold text-texte-principal">{titre}</h3>
        <span className="text-xs font-medium uppercase px-2 py-0.5 rounded-4px bg-primaire/10 text-primaire whitespace-nowrap">
          Partenaire
        </span>
      </div>

      <p className="text-sm text-texte-secondaire mb-1">{entreprise}</p>
      {localisation && <p className="text-sm text-texte-principal mb-3">{localisation}</p>}

      <Link
        href={`/offres-externes/${id}`}
        className="w-full inline-block text-center bg-primaire text-white text-sm font-medium px-4 py-2 rounded-4px hover:bg-opacity-90 transition-colors"
      >
        Voir l'offre
      </Link>
    </article>
  )
}
