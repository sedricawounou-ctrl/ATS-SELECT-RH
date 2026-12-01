'use client'

import { useState, useEffect } from 'react'
import { creerOffre, modifierOffre } from '@/actions/offres'

/**
 * Champ d'un critère obligatoire de sélection.
 */
interface CriteresForm {
  libelle: string
  valeur: string
  type: 'diplome' | 'experience' | 'competence'
}

/**
 * Formulaire de création ou de modification d'une offre d'emploi.
 *
 * Props :
 *   mode - 'creer' pour une nouvelle offre, 'modifier' pour une offre existante
 *   offreExistante - données de l'offre à modifier (undefined pour une création)
 *
 * Champs gérés :
 *   - titre, description, localisation, statut (brouillon / publiee)
 *   - image récapitulative (upload dans le bucket images-offres)
 *   - critères obligatoires (liste dynamique : libellé, valeur, type)
 */
export interface FormulaireOffreProps {
  mode: 'creer' | 'modifier'
  offreExistante?: {
    id: string
    titre: string
    description: string
    localisation: string
    statut: string
    imageUrl?: string | null
    criteres: { id: string; libelle: string; valeur: string; type: string }[]
  }
}

export function FormulaireOffre({
  mode,
  offreExistante,
}: FormulaireOffreProps) {
  const isModification = mode === 'modifier'
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [messageSucces, setMessageSucces] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  // État des champs du formulaire
  const [titre, setTitre] = useState(offreExistante?.titre ?? '')
  const [description, setDescription] = useState(offreExistante?.description ?? '')
  const [localisation, setLocalisation] = useState(offreExistante?.localisation ?? '')
  const [statut, setStatut] = useState(
    offreExistante?.statut === 'publiee' ? 'publiee' : 'brouillon'
  )
  const [imageUrl, setImageUrl] = useState(offreExistante?.imageUrl ?? null)
  const [fichierImage, setFichierImage] = useState<File | null>(null)

  // Liste des critères obligatoires
  const [criteres, setCriteres] = useState<CriteresForm[]>(
    offreExistante?.criteres.map((c) => ({
      libelle: c.libelle,
      valeur: c.valeur,
      type: (c.type as 'diplome' | 'experience' | 'competence') || 'competence',
    })) ?? [{ libelle: '', valeur: '', type: 'competence' }]
  )

  // Réinitialiser les messages quand le formulaire est remonté
  useEffect(() => {
    setMessageErreur(null)
    setMessageSucces(null)
  }, [isModification])

  const ajouterCritere = () => {
    setCriteres([...criteres, { libelle: '', valeur: '', type: 'competence' }])
  }

  const supprimerCritere = (index: number) => {
    setCriteres(criteres.filter((_, i) => i !== index))
  }

  const mettreAJourCritere = (index: number, champ: keyof CriteresForm, valeur: string) => {
    const nouveau = [...criteres]
    nouveau[index] = { ...nouveau[index], [champ]: valeur }
    setCriteres(nouveau)
  }

  const traiterEnvoi = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessageErreur(null)
    setMessageSucces(null)
    setEnCours(true)

    const formData = new FormData()
    formData.append('titre', titre)
    formData.append('description', description)
    formData.append('localisation', localisation)
    formData.append('statut', statut)

    // Si c'est une modification, on transmet l'ID de l'offre
    if (isModification && offreExistante) {
      formData.append('offreId', offreExistante.id)
    }

    // Image récapitulative : on envoie soit le nouveau fichier, soit l'URL existante
    if (fichierImage) {
      formData.append('image', fichierImage)
    } else if (imageUrl && isModification) {
      formData.append('imageUrlExistante', imageUrl)
    }

    // Critères obligatoires (sérialisés en JSON pour le traitement côté serveur)
    formData.append('criteres', JSON.stringify(criteres))

    try {
      const resultat = isModification
        ? await modifierOffre(formData)
        : await creerOffre(formData)

      if (resultat.error) {
        setMessageErreur(resultat.error)
        setEnCours(false)
        return
      }

      setMessageSucces(
        isModification
          ? "L'offre a été modifiée avec succès."
          : "L'offre a été créée avec succès."
      )
    } catch {
      setMessageErreur(
        "Une erreur est survenue lors de l'enregistrement. Veuillez réessayer."
      )
    } finally {
      setEnCours(false)
    }
  }

  const estValide = () => {
    if (!titre.trim() || !description.trim() || !localisation.trim()) {
      return false
    }
    // Chaque critère rempli doit avoir libellé et valeur
    for (const c of criteres) {
      if ((c.libelle.trim() || c.valeur.trim()) && (!c.libelle.trim() || !c.valeur.trim())) {
        return false
      }
    }
    return true
  }

  return (
    <form onSubmit={traiterEnvoi} className="space-y-5 max-w-2xl">
      {messageErreur && (
        <div className="rounded-4px bg-attention/10 p-3 border border-attention/20 text-sm text-attention">
          {messageErreur}
        </div>
      )}
      {messageSucces && (
        <div className="rounded-4px bg-succes/10 p-3 border border-succes/20 text-sm text-succes">
          {messageSucces}
        </div>
      )}

      <div>
        <label htmlFor="titre" className="block text-sm font-medium text-texte-principal mb-1">
          Titre du poste *
        </label>
        <input
          id="titre"
          type="text"
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          required
          className="w-full p-2 border border-secondaire rounded-4px text-texte-principal focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
          placeholder="Ex. Développeur Web Fullstack"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-texte-principal mb-1">
          Description du poste *
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          rows={6}
          className="w-full p-2 border border-secondaire rounded-4px text-texte-principal focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
          placeholder="Décrivez les missions, le profil recherché et l'environnement de travail..."
        />
      </div>

      <div>
        <label htmlFor="localisation" className="block text-sm font-medium text-texte-principal mb-1">
          Localisation *
        </label>
        <input
          id="localisation"
          type="text"
          value={localisation}
          onChange={(e) => setLocalisation(e.target.value)}
          required
          className="w-full p-2 border border-secondaire rounded-4px text-texte-principal focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
          placeholder="Ex. Lyon, Paris ou Télétravail"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="statut" className="block text-sm font-medium text-texte-principal mb-1">
            Statut de l'offre
          </label>
          <select
            id="statut"
            value={statut}
            onChange={(e) => setStatut(e.target.value as 'brouillon' | 'publiee')}
            className="w-full p-2 border border-secondaire rounded-4px text-texte-principal focus:border-primaire focus:outline-none focus:ring-1 focus:ring-primaire"
          >
            <option value="brouillon">Brouillon (visible uniquement par vous)</option>
            <option value="publiee">Publiée (visible des candidats)</option>
          </select>
        </div>

        <div className="flex items-end">
          <label htmlFor="image" className="block text-sm font-medium text-texte-principal mb-1">
            Image récapitulative
          </label>
        </div>
        <div className="flex flex-col gap-2">
          <input
            id="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null
              setFichierImage(file)
              if (file) {
                setImageUrl(URL.createObjectURL(file))
              }
            }}
            className="block w-full text-sm text-texte-principal file:mr-4 file:py-2 file:px-4 file:rounded-4px file:border-0 file:text-sm file:font-medium file:bg-primaire file:text-white hover:file:bg-opacity-90"
          />
          {imageUrl && !fichierImage && (
            <p className="text-xs text-texte-secondaire">Image actuelle conservée</p>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-fond-secondaire">
        <h3 className="text-base font-semibold text-texte-principal mb-3">
          Critères obligatoires de sélection
        </h3>
        <p className="text-sm text-texte-secondaire mb-3">
          Ces critères servent à présélectionner automatiquement les candidats. Un critère
          est considéré rempli uniquement si son libellé et sa valeur sont renseignés.
        </p>

        <div className="space-y-3">
          {criteres.map((c, i) => (
            <div key={i} className="flex gap-2 items-start bg-fond-secondaire rounded-6px p-3">
              <div className="flex-1 space-y-1">
                <div className="flex gap-2">
                  <input
                    value={c.libelle}
                    onChange={(e) => mettreAJourCritere(i, 'libelle', e.target.value)}
                    placeholder="Libellé (ex. Diplôme)"
                    className="flex-1 p-1.5 border border-secondaire rounded-4px text-sm text-texte-principal focus:border-primaire focus:outline-none"
                  />
                  <input
                    value={c.valeur}
                    onChange={(e) => mettreAJourCritere(i, 'valeur', e.target.value)}
                    placeholder="Valeur (ex. Bac+3)"
                    className="flex-1 p-1.5 border border-secondaire rounded-4px text-sm text-texte-principal focus:border-primaire focus:outline-none"
                  />
                </div>
                <select
                  value={c.type}
                  onChange={(e) =>
                    mettreAJourCritere(i, 'type', e.target.value as CriteresForm['type'])
                  }
                  className="w-full p-1.5 border border-secondaire rounded-4px text-sm text-texte-principal focus:border-primaire focus:outline-none"
                >
                  <option value="diplome">Diplôme</option>
                  <option value="experience">Expérience</option>
                  <option value="competence">Compétence</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => supprimerCritere(i)}
                className="p-1.5 text-attention hover:bg-attention/10 rounded-4px"
                aria-label="Supprimer ce critère"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={ajouterCritere}
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primaire hover:underline"
        >
          + Ajouter un critère
        </button>
      </div>

      <div className="pt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => {
            // Réinitialiser le formulaire si modification annulée
            if (offreExistante) {
              setTitre(offreExistante.titre)
              setDescription(offreExistante.description)
              setLocalisation(offreExistante.localisation)
              setStatut(
                offreExistante.statut === 'publiee' ? 'publiee' : 'brouillon'
              )
              setImageUrl(offreExistante.imageUrl ?? null)
              setFichierImage(null)
              setCriteres(
                offreExistante.criteres.map((c) => ({
                  libelle: c.libelle,
                  valeur: c.valeur,
                  type: (c.type as CriteresForm['type']) || 'competence',
                }))
              )
            }
          }}
          disabled={enCours}
          className="px-4 py-2 rounded-4px border border-secondaire text-texte-secondaire hover:bg-fond-secondaire disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={!estValide() || enCours}
          className="w-full md:w-auto px-6 py-2 rounded-4px bg-primaire text-white font-medium hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {enCours
            ? 'Enregistrement...'
            : isModification
            ? 'Enregistrer l’offre'
            : 'Créer l’offre'}
        </button>
      </div>
    </form>
  )
}
