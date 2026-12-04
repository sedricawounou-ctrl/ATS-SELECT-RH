import { signUp } from '@/actions/auth'
import Link from 'next/link'
import { EnTetePage } from '@/components/EnTetePage'
import { MessageAlerte } from '@/components/MessageAlerte'
import { PiedDePage } from '@/components/PiedDePage'

export default async function InscriptionPage({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const { error, message } = await searchParams

  return (
    <div className="min-h-screen bg-fond-secondaire flex flex-col">
      <EnTetePage />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-8px bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-texte-principal mb-6">Inscription</h1>
          <MessageAlerte erreur={error} message={message} />
          <form action={signUp} className="space-y-4">
            <div>
              <label htmlFor="nom" className="block text-sm font-medium text-texte-principal mb-1">
                Nom complet <span className="text-attention" aria-hidden="true">*</span>
              </label>
              <input
                id="nom"
                name="nom"
                type="text"
                placeholder="Jean Dupont"
                required
                autoComplete="name"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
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
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-texte-principal mb-1">
                Mot de passe <span className="text-attention" aria-hidden="true">*</span>
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                autoComplete="new-password"
                minLength={8}
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-texte-principal mb-1">
                Je m'inscris en tant que <span className="text-attention" aria-hidden="true">*</span>
              </label>
              <select
                id="role"
                name="role"
                required
                className="w-full px-3 py-2 border border-secondaire rounded-4px bg-white text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              >
                <option value="">Choisir un rôle</option>
                <option value="candidat">Candidat — Je cherche un emploi</option>
                <option value="recruteur">Recruteur — Je recrute pour mon entreprise</option>
              </select>
            </div>
            <div>
              <label htmlFor="telephone" className="block text-sm font-medium text-texte-principal mb-1">
                Téléphone <span className="text-texte-secondaire font-normal">(obligatoire pour un recruteur)</span>
              </label>
              <input
                id="telephone"
                name="telephone"
                type="tel"
                placeholder="01 97 00 00 00 ou +33 6 12 34 56 78"
                autoComplete="tel"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <div>
              <label htmlFor="entreprise" className="block text-sm font-medium text-texte-principal mb-1">
                Nom de votre entreprise <span className="text-texte-secondaire font-normal">(obligatoire pour un recruteur)</span>
              </label>
              <input
                id="entreprise"
                name="entreprise"
                type="text"
                placeholder="Ma société SARL"
                autoComplete="organization"
                className="w-full px-3 py-2 border border-secondaire rounded-4px text-texte-principal placeholder-texte-secondaire focus:outline-none focus:ring-2 focus:ring-primaire focus:border-transparent transition-colors"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-primaire text-white py-2.5 rounded-4px font-medium hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 transition-colors"
            >
              Créer mon compte
            </button>
          </form>
          <p className="mt-6 text-sm text-texte-secondaire text-center">
            <Link
              href="/connexion"
              className="text-primaire hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Déjà un compte ? Se connecter
            </Link>
          </p>
        </div>
      </main>

      <PiedDePage />
    </div>
  )
}