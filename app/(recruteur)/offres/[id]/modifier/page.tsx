import Link from 'next/link'
import { FormulaireOffre } from '@/components/offres/FormulaireOffre'
import { modifierOffre, getOffrePourModification } from '@/actions/offres'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'

/**
 * Page recruteur : modification d'une offre existante (/offres/[id]/modifier).
 *
 * Si l'offre a déjà reçu des candidatures, la modification est bloquée
 * (géré côté serveur par modifierOffre, et l'affichage ici prévient l'utilisateur).
 *
 * Accessible uniquement aux recruteurs et administrateurs connectés, propriétaires
 * de l'offre de leur entreprise.
 */
export default async function ModifierOffrePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const offre = await getOffrePourModification(id)

  if (!offre) {
    return (
      <div className="min-h-screen bg-fond-secondaire flex flex-col">
        <EnTetePage />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm text-center">
            <h1 className="text-2xl font-bold text-texte-principal mb-4">
              Offre introuvable
            </h1>
            <p className="text-texte-secondaire mb-6">
              Cette offre n'existe pas ou vous n'avez pas le droit de la modifier.
            </p>
            <Link
              href="/offres"
              className="inline-block bg-primaire text-white px-4 py-2 rounded-4px text-sm font-medium hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
            >
              Retour à mes offres
            </Link>
          </div>
        </main>
        <PiedDePage />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-texte-principal">
            Modifier l'offre
          </h1>
          <p className="text-texte-secondaire mt-1">
            Modifiez les informations de l'offre. Une offre qui a déjà reçu des
            candidatures ne peut plus être modifiée.
          </p>
        </div>

        <FormulaireOffre
          mode="modifier"
          offreExistante={{
            id: offre.id,
            titre: offre.titre,
            description: offre.description,
            localisation: offre.localisation,
            statut: offre.statut,
            imageUrl: offre.imageUrl,
            criteres: offre.criteres.map((c) => ({
              id: c.id,
              libelle: c.libelle,
              valeur: c.valeur,
              type: c.type,
            })),
          }}
        />
      </main>

      <PiedDePage />
    </div>
  )
}