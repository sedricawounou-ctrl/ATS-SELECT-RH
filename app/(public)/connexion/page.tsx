import { signIn } from '@/actions/auth'
import Link from 'next/link'
import { EnTetePage } from '@/components/EnTetePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { PiedDePage } from '@/components/PiedDePage'

export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const { error, message } = await searchParams

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-texte-principal mb-6">Connexion</h1>
          <MessageAlerte erreur={error} message={message} />
          <form action={signIn} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-texte-principal mb-1">
                Email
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
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-texte-principal mb-1">
                Mot de passe
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                autoComplete="current-password"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primaire text-white py-2.5 rounded-4px font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 transition-colors"
            >
              Se connecter
            </button>
          </form>
          <div className="mt-6 space-y-3 text-sm text-texte-secondaire">
            <Link
              href="/inscription"
              className="text-primaire hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Pas encore de compte ? S'inscrire
            </Link>
            <Link
              href="/mot-de-passe-oublie"
              className="text-primaire hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Mot de passe oublié ?
            </Link>
          </div>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}