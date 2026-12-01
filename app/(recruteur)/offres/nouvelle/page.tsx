import { FormulaireOffre } from '@/components/offres/FormulaireOffre'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page recruteur : création d'une nouvelle offre d'emploi.
 * Affiche le formulaire de création (titre, description, localisation, statut,
 * image récapitulative, critères obligatoires).
 *
 * Accessible uniquement aux recruteurs et administrateurs connectés.
 */
export default function NouvelleOffrePage() {
  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-texte-principal">Nouvelle offre d'emploi</h1>
          <p className="text-texte-secondaire mt-1">
            Remplissez le formulaire ci-dessous pour créer votre offre.
          </p>
        </div>

        <FormulaireOffre mode="creer" />
      </main>

      <PiedDePage />
    </div>
  )
}