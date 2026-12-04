import Link from 'next/link'
import { exigerSuperAdmin } from '@/lib/superadmin'
import { createSupabaseServerClient } from '@/lib/supabase'
import { changerStatutOffreExterne, supprimerOffreExterne } from '@/actions/offres-externes'
import { urlPubliqueExterne, aujourdhui } from '@/lib/offres-externes'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { BoutonConfirmation } from '@/components/super-admin/BoutonConfirmation'
import { formaterJour } from '@/lib/journal-libelles'

export const dynamic = 'force-dynamic'

const TAILLE_PAGE = 25
const STATUTS: Record<string, string> = { brouillon: 'Brouillon', publiee: 'Publiée', archivee: 'Archivée' }

export default async function OffresExternesPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; page?: string; error?: string; message?: string }>
}) {
  await exigerSuperAdmin()
  const { statut, page, error, message } = await searchParams
  const numero = Math.max(1, Number.parseInt(page ?? '1', 10) || 1)
  const supabase = createSupabaseServerClient()

  let requete = supabase
    .from('offres_externes')
    .select('id, titre, entreprise_nom, localisation, image_chemin, statut, nb_clics, date_limite, created_at, documents', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range((numero - 1) * TAILLE_PAGE, numero * TAILLE_PAGE - 1)
  if (statut && STATUTS[statut]) requete = requete.eq('statut', statut)

  const { data, count } = await requete
  const liste = data ?? []
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / TAILLE_PAGE))
  const lien = (p: number) => `?page=${p}${statut ? `&statut=${statut}` : ''}`
  const aujourdhuiStr = aujourdhui()

  const bouton = 'text-sm font-medium hover:underline'

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
          <h1 className="text-2xl font-bold text-texte-principal">Offres externes</h1>
          <Link href="/super-admin/offres-externes/nouvelle" className="bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90">
            + Nouvelle offre
          </Link>
        </div>
        <p className="text-texte-secondaire mb-6">
          Offres d'autres recruteurs, publiées par vous. Le bouton « Postuler » renvoie le candidat vers la plateforme du recruteur. {total} offre(s).
        </p>
        <NavSuperAdmin actif="offres-externes" />
        <MessageAlerte erreur={error} message={message} />

        <div className="mb-6 flex flex-wrap gap-2">
          {[{ cle: '', libelle: 'Toutes' }, ...Object.entries(STATUTS).map(([cle, libelle]) => ({ cle, libelle }))].map((o) => (
            <a
              key={o.cle}
              href={o.cle ? `?statut=${o.cle}` : '?'}
              className={
                (statut ?? '') === o.cle
                  ? 'px-3 py-1.5 text-sm rounded-4px bg-texte-principal text-white'
                  : 'px-3 py-1.5 text-sm rounded-4px bg-white border border-fond-secondaire text-texte-secondaire hover:text-primaire'
              }
            >
              {o.libelle}
            </a>
          ))}
        </div>

        <div className="space-y-4">
          {liste.map((o: any) => {
            const image = urlPubliqueExterne(o.image_chemin)
            const echue = o.date_limite && o.date_limite < aujourdhuiStr
            const nbDocs = Array.isArray(o.documents) ? o.documents.length : 0
            return (
              <article key={o.id} className="bg-white rounded-8px border border-fond-secondaire p-4 shadow-sm flex flex-col sm:flex-row gap-4">
                {image ? (
                  <img src={image} alt="" className="w-full sm:w-40 h-28 object-cover rounded-6px bg-fond-secondaire" loading="lazy" />
                ) : (
                  <div className="w-full sm:w-40 h-28 rounded-6px bg-fond-secondaire flex items-center justify-center text-xs text-texte-secondaire">Sans image</div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h2 className="text-base font-semibold text-texte-principal">{o.titre}</h2>
                    <span
                      className={
                        o.statut === 'publiee'
                          ? 'px-2 py-0.5 text-xs rounded-4px bg-green-50 text-green-700 border border-green-200'
                          : 'px-2 py-0.5 text-xs rounded-4px bg-fond-secondaire text-texte-secondaire border border-secondaire'
                      }
                    >
                      {STATUTS[o.statut] ?? o.statut}
                    </span>
                    {echue && o.statut === 'publiee' && (
                      <span className="px-2 py-0.5 text-xs rounded-4px bg-yellow-50 text-yellow-800 border border-yellow-200">Date limite dépassée (masquée)</span>
                    )}
                  </div>
                  <p className="text-sm text-texte-secondaire">
                    {o.entreprise_nom}{o.localisation ? ` · ${o.localisation}` : ''}
                  </p>
                  <p className="text-xs text-texte-secondaire mt-1">
                    {o.nb_clics} clic(s) sur « Postuler » · {nbDocs} document(s) · créée le {formaterJour(o.created_at)}
                    {o.date_limite ? ` · limite ${formaterJour(o.date_limite)}` : ''}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Link href={`/super-admin/offres-externes/${o.id}`} className={`${bouton} text-primaire`}>Modifier</Link>
                    {o.statut === 'publiee' && (
                      <a href={`/offres-externes/${o.id}`} target="_blank" rel="noopener noreferrer" className={`${bouton} text-primaire`}>Voir sur le site</a>
                    )}
                    {o.statut !== 'publiee' && (
                      <form action={changerStatutOffreExterne}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="statut" value="publiee" />
                        <button type="submit" className={`${bouton} text-primaire`}>Publier</button>
                      </form>
                    )}
                    {o.statut === 'publiee' && (
                      <form action={changerStatutOffreExterne}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="statut" value="brouillon" />
                        <button type="submit" className={`${bouton} text-texte-secondaire`}>Dépublier</button>
                      </form>
                    )}
                    {o.statut !== 'archivee' && (
                      <form action={changerStatutOffreExterne}>
                        <input type="hidden" name="id" value={o.id} />
                        <input type="hidden" name="statut" value="archivee" />
                        <button type="submit" className={`${bouton} text-texte-secondaire`}>Archiver</button>
                      </form>
                    )}
                    <form action={supprimerOffreExterne}>
                      <input type="hidden" name="id" value={o.id} />
                      <BoutonConfirmation
                        libelle="Supprimer"
                        message="Supprimer définitivement cette offre et ses fichiers ?"
                        className={`${bouton} text-attention`}
                      />
                    </form>
                  </div>
                </div>
              </article>
            )
          })}
          {liste.length === 0 && (
            <p className="text-texte-secondaire italic">Aucune offre externe pour le moment. Cliquez sur « Nouvelle offre » pour en publier une.</p>
          )}
        </div>

        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-texte-secondaire">Page {numero} sur {pages}</span>
            <div className="flex gap-3">
              {numero > 1 && <a href={lien(numero - 1)} className="text-primaire hover:underline">← Précédente</a>}
              {numero < pages && <a href={lien(numero + 1)} className="text-primaire hover:underline">Suivante →</a>}
            </div>
          </div>
        )}
      </main>
      <PiedDePage />
    </div>
  )
}
