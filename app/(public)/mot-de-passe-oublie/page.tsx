import { resetPassword } from '@/actions/auth'
import Link from 'next/link'
import { EnTetePage } from '@/components/EnTetePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { PiedDePage } from '@/components/PiedDePage'

export default async function MotDePasseOubliePage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const { error, message } = await searchParams

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-texte-principal mb-2">Mot de passe oublié</h1>
          <p className="text-texte-secondaire mb-6">
            Entrez votre adresse email pour recevoir un lien de réinitialisation.
          </p>
          <MessageAlerte erreur={error} message={message} />
          <form action={resetPassword} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-texte-principal mb-1">
                Email <span className="text-attention" aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="vous@exemple.com"
                required
                autoComplete="email"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primaire text-white py-2.5 rounded-4px font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 transition-colors"
            >
              Réinitialiser mon mot de passe
            </button>
          </form>
          <p className="mt-6 text-sm text-texte-secondaire text-center">
            <Link
              href="/connexion"
              className="text-primaire hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Retour à la connexion
            </Link>
          </p>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}