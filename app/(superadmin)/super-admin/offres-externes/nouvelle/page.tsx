import { exigerSuperAdmin } from '@/lib/superadmin'
import { urlPubliqueExterne } from '@/lib/offres-externes'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { NavSuperAdmin } from '@/components/super-admin/NavSuperAdmin'
import { FormulaireOffreExterne } from '@/components/super-admin/FormulaireOffreExterne'

export const dynamic = 'force-dynamic'

export default async function NouvelleOffreExternePage() {
  await exigerSuperAdmin()
  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-texte-principal mb-1">Nouvelle offre externe</h1>
        <p className="text-texte-secondaire mb-6">Publiez l'offre d'un autre recruteur.</p>
        <NavSuperAdmin actif="offres-externes" />
        <FormulaireOffreExterne urlBase={urlPubliqueExterne('') as string} />
      </main>
      <PiedDePage />
    </div>
  )
}
