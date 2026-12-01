'use client'

import { useState, useRef, useCallback } from 'react'
import { soumettreCandidature } from '@/actions/candidatures'

/**
 * Formulaire de candidature à une offre d'emploi.
 *
 * Props :
 *   offreId : identifiant de l'offre à laquelle le candidat postule
 *
 * Champs :
 *   - nom (obligatoire)
 *   - email (obligatoire)
 *   - telephone (obligatoire)
 *   - CV : upload de fichier PDF uniquement, taille max 5 Mo (obligatoire)
 *   - Lettre de motivation : champ texte OU upload de fichier (au choix)
 *
 * Messages d'erreur en français, états de chargement et de confirmation.
 */
export default function FormulaireCandidature({ offreId }: { offreId: string }) {
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoye, setEnvoye] = useState(false)

  // Valeurs des champs texte
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [telephone, setTelephone] = useState('')
  const [lettreTexte, setLettreTexte] = useState('')

  // Fichiers sélectionnés
  const [cvFichier, setCvFichier] = useState<File | null>(null)
  const [lettreFichier, setLettreFichier] = useState<File | null>(null)

  const cvInputRef = useRef<HTMLInputElement>(null)
  const lettreInputRef = useRef<HTMLInputElement>(null)

  const MAX_TAILLE_OCTETS = 5 * 1024 * 1024 // 5 Mo

  const validerChamps = useCallback(() => {
    if (!nom.trim()) {
      setErreur('Le nom est obligatoire.')
      return false
    }
    if (!email.trim()) {
      setErreur('L\'adresse e-mail est obligatoire.')
      return false
    }
    // Validation simple du format e-mail
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      setErreur('L\'adresse e-mail n\'est pas valide.')
      return false
    }
    if (!telephone.trim()) {
      setErreur('Le numéro de téléphone est obligatoire.')
      return false
    }
    if (!cvFichier) {
      setErreur('Le CV est obligatoire.')
      return false
    }
    if (cvFichier.type !== 'application/pdf') {
      setErreur('Le CV doit être un fichier PDF.')
      return false
    }
    if (cvFichier.size > MAX_TAILLE_OCTETS) {
      setErreur('Le CV ne doit pas dépasser 5 Mo.')
      return false
    }
    // Lettre : soit du texte, soit un fichier, au moins un des deux si la lettre est requise
    // (ici la lettre est optionnelle ; on vérifie juste la taille si un fichier est fourni)
    if (lettreFichier && lettreFichier.size > MAX_TAILLE_OCTETS) {
      setErreur('La lettre de motivation ne doit pas dépasser 5 Mo.')
      return false
    }
    setErreur(null)
    return true
  }, [nom, email, telephone, cvFichier, lettreFichier])

  const handleSoumission = async (e: React.FormEvent) => {
    e.preventDefault()
    setChargement(true)
    setErreur(null)

    if (!validerChamps()) {
      setChargement(false)
      return
    }

    const formData = new FormData()
    formData.append('offreId', offreId)
    formData.append('nom', nom.trim())
    formData.append('email', email.trim())
    formData.append('telephone', telephone.trim())
    if (cvFichier) {
      formData.append('cv', cvFichier)
    }
    // Lettre : texte ou fichier
    if (lettreTexte.trim()) {
      formData.append('lettreTexte', lettreTexte.trim())
    }
    if (lettreFichier) {
      formData.append('lettreFichier', lettreFichier)
    }

    try {
      const resultat = await soumettreCandidature(formData)

      if (resultat.success) {
        setEnvoye(true)
        setNom('')
        setEmail('')
        setTelephone('')
        setLettreTexte('')
        setCvFichier(null)
        setLettreFichier(null)
      } else {
        setErreur(resultat.erreur || 'Une erreur est survenue lors de l\'envoi de votre candidature.')
      }
    } catch {
      setErreur('Une erreur inattendue est survenue. Veuillez réessayer plus tard.')
    } finally {
      setChargement(false)
    }
  }

  if (envoye) {
    return (
      <div className="bg-white rounded-8px border border-fond-secondaire p-6 shadow-sm max-w-md mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-succes font-bold">✓</span>
          <h3 className="text-lg font-bold text-texte-principal">Candidature envoyée</h3>
        </div>
        <p className="text-texte-secondaire mb-6">
          Votre candidature a bien été enregistrée. Vous allez être redirigé vers la page de confirmation.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSoumission} className="space-y-5 max-w-xl">
      <h2 className="text-xl font-bold text-texte-principal">Postuler à cette offre</h2>

      {erreur && (
        <div className="rounded-4px bg-attention text-white p-4 text-sm">
          {erreur}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-texte-principal mb-1">
            Nom complet <span className="text-attention">*</span>
          </label>
          <input
            type="text"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            className="w-full border border-fond-secondaire rounded-4px px-3 py-2 text-sm focus:ring-2 focus:ring-primaire focus:border-primaire outline-none"
            placeholder="Jean Dupont"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-texte-principal mb-1">
            E-mail <span className="text-attention">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-fond-secondaire rounded-4px px-3 py-2 text-sm focus:ring-2 focus:ring-primaire focus:border-primaire outline-none"
            placeholder="jean.dupont@example.com"
            required
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-texte-principal mb-1">
            Téléphone <span className="text-attention">*</span>
          </label>
          <input
            type="tel"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            className="w-full border border-fond-secondaire rounded-4px px-3 py-2 text-sm focus:ring-2 focus:ring-primaire focus:border-primaire outline-none"
            placeholder="01 23 45 67 89"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-texte-principal mb-1">
          CV (PDF uniquement) <span className="text-attention">*</span>
        </label>
        <div className="flex items-center gap-3 mt-1">
          <button
            type="button"
            onClick={() => cvInputRef.current?.click()}
            className="flex-1 border border-fond-secondaire rounded-4px px-3 py-2 text-sm hover:bg-fond-secondaire transition-colors"
          >
            Choisir un fichier
          </button>
          <input
            ref={cvInputRef}
            type="file"
            accept="application/pdf"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setCvFichier(f)
            }}
            className="hidden"
            required
          />
          {cvFichier && (
            <span className="text-sm text-succes font-medium">
              {cvFichier.name} ({(cvFichier.size / 1024).toFixed(1)} Ko)
            </span>
          )}
        </div>
        <p className="text-xs text-texte-secondaire mt-1">
          Fichier PDF uniquement, taille maximale 5 Mo.
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-texte-principal mb-1">
          Lettre de motivation
        </label>
        <p className="text-xs text-texte-secondaire mb-2">
          Saisissez un texte ci-dessous, ou upload un fichier (PDF, Word, texte). Optionnel.
        </p>
        <textarea
          value={lettreTexte}
          onChange={(e) => setLettreTexte(e.target.value)}
          className="w-full border border-fond-secondaire rounded-4px px-3 py-2 text-sm focus:ring-2 focus:ring-primaire focus:border-primaire outline-none"
          rows={4}
          placeholder="Présentez votre parcours et votre motivation pour ce poste..."
        />
        <div className="flex items-center gap-3 mt-3">
          <button
            type="button"
            onClick={() => lettreInputRef.current?.click()}
            className="flex-1 border border-fond-secondaire rounded-4px px-3 py-2 text-sm hover:bg-fond-secondaire transition-colors"
          >
            Choisir un fichier
          </button>
          <input
            ref={lettreInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null
              setLettreFichier(f)
            }}
            className="hidden"
          />
          {lettreFichier && (
            <span className="text-sm text-succes font-medium">
              {lettreFichier.name} ({(lettreFichier.size / 1024).toFixed(1)} Ko)
            </span>
          )}
        </div>
        <p className="text-xs text-texte-secondaire mt-1">
          Fichier texte ou document, taille maximale 5 Mo.
        </p>
      </div>

      <button
        type="submit"
        disabled={chargement}
        className="w-full bg-primaire text-white text-sm font-medium px-4 py-3 rounded-4px hover:bg-opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {chargement ? 'Envoi en cours...' : 'Envoyer ma candidature'}
      </button>
    </form>
  )
}
