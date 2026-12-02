import { updatePassword } from '@/actions/auth'
import { EnTetePage } from '@/components/EnTetePage'
import { PiedDePage } from '@/components/PiedDePage'
import { MessageAlerte } from '@/components/MessageAlerte'

export const dynamic = 'force-dynamic'

export default async function MotDePasseReinitialiserPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>
}) {
  const { error, message } = await searchParams

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-texte-principal mb-2">Nouveau mot de passe</h1>
          <p className="text-texte-secondaire mb-6">
            Choisissez un nouveau mot de passe d’au moins 8 caractères.
          </p>
          <MessageAlerte erreur={error} message={message} />
          <form action={updatePassword} className="space-y-4">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-texte-principal mb-1">
                Nouveau mot de passe
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div>
              <label htmlFor="confirmation" className="block text-sm font-medium text-texte-principal mb-1">
                Confirmer le mot de passe
              </label>
              <input
                id="confirmation"
                name="confirmation"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primaire text-white py-2.5 rounded-4px font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 transition-colors"
            >
              Enregistrer le mot de passe
            </button>
          </form>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}
