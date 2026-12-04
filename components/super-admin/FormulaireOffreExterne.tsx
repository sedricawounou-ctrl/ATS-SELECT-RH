'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase'
import {
  abandonnerTeleversement,
  enregistrerOffreExterne,
  preparerTeleversement,
} from '@/actions/offres-externes'

const BUCKET = 'offres-externes'
const MAX_IMAGE = 5 * 1024 * 1024
const MAX_DOCUMENT = 10 * 1024 * 1024
const MAX_DOCUMENTS = 5
const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp']
const TYPES_DOCUMENT = ['application/pdf', 'image/jpeg', 'image/png']

interface DocumentExterne {
  chemin: string
  nom: string
  type: string
}

export interface OffreExterneInitiale {
  id: string
  statut: string
  titre: string
  entreprise_nom: string
  localisation: string
  description: string
  lien_candidature: string
  date_limite: string
  image_chemin: string | null
  documents: DocumentExterne[]
}

/** Type d'un fichier (certains navigateurs ne le renseignent pas pour les PDF). */
function typeDuFichier(f: File) {
  if (f.type) return f.type
  const nom = f.name.toLowerCase()
  if (nom.endsWith('.pdf')) return 'application/pdf'
  if (nom.endsWith('.jpg') || nom.endsWith('.jpeg')) return 'image/jpeg'
  if (nom.endsWith('.png')) return 'image/png'
  return ''
}

function taille(octets: number) {
  return octets > 1024 * 1024 ? `${(octets / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1024))} Ko`
}

const CHAMP =
  'w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors'
const LABEL = 'block text-sm font-medium text-texte-principal mb-1'

export function FormulaireOffreExterne({
  initial,
  urlBase,
}: {
  initial?: OffreExterneInitiale
  urlBase: string
}) {
  const router = useRouter()
  const intention = useRef<'enregistrer' | 'publier'>('enregistrer')
  const [enCours, setEnCours] = useState(false)
  const [etape, setEtape] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  const [imageActuelle, setImageActuelle] = useState<string | null>(initial?.image_chemin ?? null)
  const [docsActuels, setDocsActuels] = useState<DocumentExterne[]>(initial?.documents ?? [])
  const [nouvelleImage, setNouvelleImage] = useState<File | null>(null)
  const [nouveauxDocs, setNouveauxDocs] = useState<File[]>([])

  const estPubliee = initial?.statut === 'publiee'

  function choisirImage(f: File | null) {
    setErreur(null)
    if (!f) return setNouvelleImage(null)
    if (!TYPES_IMAGE.includes(typeDuFichier(f))) return setErreur("L'image doit être au format JPG, PNG ou WebP.")
    if (f.size > MAX_IMAGE) return setErreur("L'image dépasse 5 Mo.")
    setNouvelleImage(f)
  }

  function ajouterDocuments(liste: FileList | null) {
    setErreur(null)
    if (!liste) return
    const ajouts: File[] = []
    for (const f of Array.from(liste)) {
      if (!TYPES_DOCUMENT.includes(typeDuFichier(f))) {
        return setErreur(`« ${f.name} » : seuls les fichiers PDF et JPG (PNG accepté) sont autorisés.`)
      }
      if (f.size > MAX_DOCUMENT) return setErreur(`« ${f.name} » dépasse 10 Mo.`)
      ajouts.push(f)
    }
    if (docsActuels.length + nouveauxDocs.length + ajouts.length > MAX_DOCUMENTS) {
      return setErreur(`Vous pouvez joindre ${MAX_DOCUMENTS} documents au maximum.`)
    }
    setNouveauxDocs((anciens) => [...anciens, ...ajouts])
  }

  async function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (enCours) return
    setErreur(null)
    setEnCours(true)

    const f = new FormData(e.currentTarget)
    const aEnvoyer: { fichier: File; role: 'image' | 'document' }[] = []
    if (nouvelleImage) aEnvoyer.push({ fichier: nouvelleImage, role: 'image' })
    for (const fichier of nouveauxDocs) aEnvoyer.push({ fichier, role: 'document' })

    const nouveaux: string[] = []
    let imageChemin = imageActuelle
    const documents = [...docsActuels]

    try {
      if (aEnvoyer.length > 0) {
        setEtape(`Envoi des fichiers (${aEnvoyer.length})…`)
        const prep = await preparerTeleversement(
          aEnvoyer.map(({ fichier, role }) => ({
            nom: fichier.name,
            type: typeDuFichier(fichier),
            taille: fichier.size,
            role,
          }))
        )
        if (!prep.ok) throw new Error(prep.erreur)

        const supabase = createSupabaseBrowserClient()
        for (let i = 0; i < aEnvoyer.length; i++) {
          const { fichier, role } = aEnvoyer[i]
          const { chemin, token } = prep.envois[i]
          const { error } = await supabase.storage
            .from(BUCKET)
            .uploadToSignedUrl(chemin, token, fichier, { contentType: typeDuFichier(fichier) })
          if (error) throw new Error(`L'envoi de « ${fichier.name} » a échoué. Vérifiez votre connexion et réessayez.`)
          nouveaux.push(chemin)
          if (role === 'image') imageChemin = chemin
          else documents.push({ chemin, nom: fichier.name, type: typeDuFichier(fichier) })
        }
      }

      setEtape("Enregistrement de l'offre…")
      const res = await enregistrerOffreExterne({
        id: initial?.id,
        intention: intention.current,
        titre: String(f.get('titre') ?? ''),
        entreprise_nom: String(f.get('entreprise_nom') ?? ''),
        localisation: String(f.get('localisation') ?? ''),
        description: String(f.get('description') ?? ''),
        lien_candidature: String(f.get('lien_candidature') ?? ''),
        date_limite: String(f.get('date_limite') ?? ''),
        image_chemin: imageChemin,
        documents,
        nouveaux,
      })

      if (!res.ok) {
        setErreur(res.erreur)
        setEnCours(false)
        setEtape('')
        return
      }

      router.push(`/super-admin/offres-externes?message=${encodeURIComponent(res.message)}`)
      router.refresh()
    } catch (err: any) {
      if (nouveaux.length > 0) {
        try {
          await abandonnerTeleversement(nouveaux)
        } catch {
          // Nettoyage « au mieux »
        }
      }
      setErreur(err?.message || 'Une erreur est survenue. Veuillez réessayer.')
      setEnCours(false)
      setEtape('')
    }
  }

  return (
    <form onSubmit={soumettre} className="space-y-6">
      {erreur && (
        <div role="alert" className="rounded-4px border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {erreur}
        </div>
      )}

      {/* 1. Offre */}
      <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-texte-principal">L'offre et le recruteur</h2>
        <div>
          <label htmlFor="titre" className={LABEL}>Titre de l'offre *</label>
          <input id="titre" name="titre" type="text" required minLength={3} maxLength={150} defaultValue={initial?.titre} placeholder="Comptable confirmé" className={CHAMP} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="entreprise_nom" className={LABEL}>Recruteur / entreprise *</label>
            <input id="entreprise_nom" name="entreprise_nom" type="text" required minLength={2} maxLength={120} defaultValue={initial?.entreprise_nom} placeholder="Nom du recruteur" className={CHAMP} />
          </div>
          <div>
            <label htmlFor="localisation" className={LABEL}>Localisation</label>
            <input id="localisation" name="localisation" type="text" maxLength={120} defaultValue={initial?.localisation} placeholder="Cotonou, Bénin" className={CHAMP} />
          </div>
        </div>
      </section>

      {/* 2. Image */}
      <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm space-y-3">
        <h2 className="text-lg font-semibold text-texte-principal">Image de l'offre</h2>
        <p className="text-sm text-texte-secondaire">Affichée sur la carte de l'offre et en haut de sa page. JPG, PNG ou WebP, 5 Mo maximum.</p>
        {imageActuelle && !nouvelleImage && (
          <div className="flex items-center gap-4">
            <img src={`${urlBase}${imageActuelle}`} alt="Image actuelle de l'offre" className="h-24 w-40 object-cover rounded-6px border border-fond-secondaire" />
            <button type="button" onClick={() => setImageActuelle(null)} className="text-sm font-medium text-attention hover:underline">
              Retirer l'image
            </button>
          </div>
        )}
        {nouvelleImage && (
          <p className="text-sm text-texte-principal">
            Nouvelle image : <strong>{nouvelleImage.name}</strong> ({taille(nouvelleImage.size)}){' '}
            <button type="button" onClick={() => setNouvelleImage(null)} className="ml-2 text-attention hover:underline">Annuler</button>
          </p>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Choisir l'image de l'offre"
          onChange={(e) => {
            choisirImage(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
          className="block w-full text-sm text-texte-secondaire file:mr-3 file:rounded-4px file:border-0 file:bg-primaire file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-opacity-90"
        />
      </section>

      {/* 3. Informations */}
      <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-texte-principal">Informations de l'offre</h2>
          <p className="text-sm text-texte-secondaire mt-1">
            Écrivez le texte de l'offre, ou joignez un ou plusieurs documents (PDF ou JPG), ou les deux. Il en faut au moins un pour publier.
          </p>
        </div>
        <div>
          <label htmlFor="description" className={LABEL}>Texte de l'offre</label>
          <textarea id="description" name="description" rows={10} maxLength={20000} defaultValue={initial?.description} placeholder="Missions, profil recherché, conditions…" className={CHAMP} />
        </div>

        <div>
          <p className={LABEL}>Documents (PDF ou JPG, 10 Mo maximum chacun, {MAX_DOCUMENTS} au plus)</p>
          {(docsActuels.length > 0 || nouveauxDocs.length > 0) && (
            <ul className="mb-3 divide-y divide-fond-secondaire rounded-6px border border-fond-secondaire text-sm">
              {docsActuels.map((d) => (
                <li key={d.chemin} className="flex items-center justify-between gap-3 px-3 py-2">
                  <a href={`${urlBase}${d.chemin}`} target="_blank" rel="noopener noreferrer" className="text-primaire hover:underline break-all">{d.nom}</a>
                  <button type="button" onClick={() => setDocsActuels((l) => l.filter((x) => x.chemin !== d.chemin))} className="text-attention hover:underline whitespace-nowrap">Retirer</button>
                </li>
              ))}
              {nouveauxDocs.map((d, i) => (
                <li key={`${d.name}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="break-all">{d.name} <span className="text-texte-secondaire">({taille(d.size)}, à envoyer)</span></span>
                  <button type="button" onClick={() => setNouveauxDocs((l) => l.filter((_, k) => k !== i))} className="text-attention hover:underline whitespace-nowrap">Retirer</button>
                </li>
              ))}
            </ul>
          )}
          <input
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png"
            aria-label="Ajouter des documents"
            onChange={(e) => {
              ajouterDocuments(e.target.files)
              e.target.value = ''
            }}
            className="block w-full text-sm text-texte-secondaire file:mr-3 file:rounded-4px file:border-0 file:bg-primaire file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-opacity-90"
          />
        </div>
      </section>

      {/* 4. Candidature */}
      <section className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-semibold text-texte-principal">Bouton « Postuler »</h2>
        <div>
          <label htmlFor="lien_candidature" className={LABEL}>Lien ou e-mail de candidature *</label>
          <input
            id="lien_candidature"
            name="lien_candidature"
            type="text"
            required
            maxLength={500}
            defaultValue={initial?.lien_candidature}
            placeholder="https://recruteur.com/postuler  ou  rh@recruteur.com"
            className={CHAMP}
          />
          <p className="text-xs text-texte-secondaire mt-1">
            Le candidat sera redirigé vers ce lien (ou son application de messagerie s'ouvrira pour une adresse e-mail). Pour une offre qui vient de vous, créez-la plutôt depuis votre tableau de bord recruteur : le candidat postulera directement sur la plateforme.
          </p>
        </div>
        <div className="sm:max-w-xs">
          <label htmlFor="date_limite" className={LABEL}>Date limite de candidature (facultatif)</label>
          <input id="date_limite" name="date_limite" type="date" defaultValue={initial?.date_limite} className={CHAMP} />
          <p className="text-xs text-texte-secondaire mt-1">Après cette date, l'offre disparaît automatiquement du site.</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          onClick={() => (intention.current = 'enregistrer')}
          className="bg-white border border-secondaire text-texte-principal px-5 py-2.5 rounded-4px text-sm font-medium hover:bg-fond-secondaire disabled:opacity-50"
        >
          {initial ? 'Enregistrer' : 'Enregistrer en brouillon'}
        </button>
        {!estPubliee && (
          <button
            type="submit"
            disabled={enCours}
            onClick={() => (intention.current = 'publier')}
            className="bg-primaire text-white px-5 py-2.5 rounded-4px text-sm font-medium hover:bg-opacity-90 disabled:opacity-50"
          >
            Publier maintenant
          </button>
        )}
        <a href="/super-admin/offres-externes" className="text-sm text-texte-secondaire hover:underline">Annuler</a>
        {enCours && <span role="status" className="text-sm text-texte-secondaire">{etape || 'En cours…'}</span>}
      </div>
    </form>
  )
}
