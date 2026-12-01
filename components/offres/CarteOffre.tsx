import Link from 'next/link'

/**
 * Carte d'affichage d'une offre d'emploi.
 * Affiche l'image récapitulative, le titre, le nom de l'entreprise,
 * la localisation, un badge de statut et un bouton "Voir l'offre".
 *
 * Utilisée sur la page publique d'accueil (liste des offres publiées)
 * et sur la page recruteur (liste de ses offres).
 */
export interface CarteOffreProps {
  id: string
  titre: string
  entreprise?: string
  localisation: string
  statut?: 'brouillon' | 'publiee' | 'archivee'
  imageUrl?: string
  nbCandidatures?: number
}

export function CarteOffre({
  id,
  titre,
  entreprise,
  localisation,
  statut,
  imageUrl,
  nbCandidatures,
}: CarteOffreProps) {
  const badgeConfig: Record<string, { bg: string; text: string }> = {
    brouillon: { bg: 'bg-secondaire/10', text: 'text-secondaire' },
    publiee: { bg: 'bg-succes/10', text: 'text-succes' },
    archivee: { bg: 'bg-attention/10', text: 'text-attention' },
  }

  const badge = badgeConfig[statut || 'brouillon']

  return (
    <article className="rounded-8px border border-fond-secondaire bg-white p-4 shadow-sm hover:shadow-md transition-colors">
      {imageUrl ? (
        <div className="mb-3 rounded-6px overflow-hidden bg-fond-secondaire">
          <img
            src={imageUrl}
            alt={`Image de l'offre : ${titre}`}
            className="w-full h-32 object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <div className="mb-3 h-32 rounded-6px bg-fond-secondaire flex items-center justify-center">
          <span className="text-texte-secondaire text-sm">Image indisponible</span>
        </div>
      )}

      <div className="flex justify-between items-start mb-1">
        <h3 className="text-lg font-semibold text-texte-principal">{titre}</h3>
        {statut && (
          <span className={`text-xs font-medium uppercase px-2 py-0.5 rounded-4px ${badge.bg} ${badge.text}`}>
            {statut === 'brouillon' ? 'Brouillon' : statut === 'publiee' ? 'Publiée' : 'Archivée'}
          </span>
        )}
      </div>

      {entreprise && (
        <p className="text-sm text-texte-secondaire mb-1">{entreprise}</p>
      )}

      <p className="text-sm text-texte-principal mb-3">
        {localisation}
      </p>

      {nbCandidatures !== undefined && (
        <p className="text-xs text-texte-secondaire mb-3">
          {nbCandidatures === 0 ? 'Aucune candidature' : `${nbCandidatures} candidature${nbCandidatures > 1 ? 's' : ''}`}
        </p>
      )}

      <Link
        href={`/offres/${id}`}
        className="w-full inline-block text-center bg-primaire text-white text-sm font-medium px-4 py-2 rounded-4px hover:bg-opacity-90 transition-colors"
      >
        Voir l'offre
      </Link>
    </article>
  )
}
