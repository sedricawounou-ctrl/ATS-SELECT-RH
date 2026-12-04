'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signOut } from '@/actions/auth'

/**
 * Type pour le profil utilisateur
 */
export interface UtilisateurProfil {
  id: string
  email: string
  nom_complet: string | null
  role: string | null
  entreprise_id: string | null
  est_super_admin: boolean
  compte_suspendu: boolean
}

/**
 * En-tête de page adaptatif selon l'état de connexion et le rôle.
 * - Public (non connecté) : Connexion, Inscription
 * - Connecté recruteur : Tableau de bord, Offres, Candidatures, Déconnexion
 * - Connecté administrateur : + Entreprise, Recruteurs
 * - Connecté candidat : Profil, Mes candidatures, Déconnexion
 */
export function EnTetePageClient({ utilisateur }: { utilisateur: UtilisateurProfil | null }) {
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false)
  const [menuUtilisateurOuvert, setMenuUtilisateurOuvert] = useState(false)

  // Navigation publique (non connecté)
  if (!utilisateur) {
    return (
      <header className="bg-white border-b border-fond-secondaire sticky top-0 z-10" role="banner">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2" aria-label="ATS Select RH - Accueil">
                <span className="text-xl font-bold text-primaire">ATS Select RH</span>
                <span className="text-texte-secondaire text-sm hidden sm:inline">Recrutement</span>
              </Link>
            </div>
            <nav className="flex items-center gap-3" aria-label="Navigation principale">
              <Link
                href="/connexion"
                className="text-sm text-texte-secondaire hover:text-primaire hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded px-2 py-1"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="text-sm font-medium text-white bg-primaire px-3 py-1.5 rounded-4px hover:bg-opacity-90 transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                S'inscrire
              </Link>
            </nav>
          </div>
        </div>
      </header>
    )
  }

  // Navigation connectée selon le rôle
  const estRecruteurOuAdmin = utilisateur.role === 'recruteur' || utilisateur.role === 'administrateur'
  const estAdmin = utilisateur.role === 'administrateur'
  const estSuperAdmin = utilisateur.est_super_admin

  const nomAffichage = utilisateur.nom_complet || utilisateur.email

  return (
    <header className="bg-white border-b border-fond-secondaire sticky top-0 z-10" role="banner">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo et nom entreprise */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 -ml-2 text-texte-secondaire hover:text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
              onClick={() => setMenuMobileOuvert(!menuMobileOuvert)}
              aria-expanded={menuMobileOuvert}
              aria-controls="menu-mobile"
              aria-label={menuMobileOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {menuMobileOuvert ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>

            <Link href="/" className="flex items-center gap-2" aria-label="ATS Select RH - Accueil">
              <span className="text-xl font-bold text-primaire">ATS Select RH</span>
              <span className="text-texte-secondaire text-sm hidden sm:inline">Recrutement</span>
            </Link>

            {utilisateur.compte_suspendu && (
              <span className="px-2 py-0.5 text-xs font-medium bg-red-50 text-red-700 border border-red-200 rounded-4px">
                Compte suspendu
              </span>
            )}

            {estRecruteurOuAdmin && utilisateur.entreprise_id && (
              <span className="hidden sm:inline px-2 py-0.5 text-xs font-medium bg-fond-secondaire text-texte-secondaire rounded-4px">
                {utilisateur.role === 'administrateur' ? 'Administrateur' : 'Recruteur'}
              </span>
            )}
          </div>

          {/* Navigation principale (desktop) */}
          <nav
            id="menu-mobile"
            className={`${menuMobileOuvert ? 'flex' : 'hidden lg:flex'} gap-1 fixed lg:static top-16 left-0 right-0 bottom-0 lg:inset-auto bg-white lg:bg-transparent flex-col lg:flex-row justify-start lg:justify-end items-start lg:items-center p-4 lg:p-0 z-50 lg:z-auto w-full lg:w-auto h-auto lg:h-16 overflow-y-auto`}
            aria-label="Navigation principale"
          >
            {estRecruteurOuAdmin && (
              <>
                <Link
                  href="/tableau-debord"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Tableau de bord
                </Link>
                <Link
                  href="/offres"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Offres
                </Link>
                <Link
                  href="/candidatures"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Candidatures
                </Link>
              </>
            )}

            {estSuperAdmin && (
              <Link
                href="/super-admin"
                className="px-3 py-2 text-sm font-medium text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
              >
                Super admin
              </Link>
            )}

            {estAdmin && (
              <>
                <Link
                  href="/entreprise"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Entreprise
                </Link>
                <Link
                  href="/recruteurs"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Recruteurs
                </Link>
                <Link
                  href="/abonnement"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Abonnement
                </Link>
              </>
            )}

            {/* Menu utilisateur (desktop) */}
            <div className="relative ml-2 lg:ml-4">
              <button
                type="button"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-texte-principal hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                onClick={() => setMenuUtilisateurOuvert(!menuUtilisateurOuvert)}
                aria-expanded={menuUtilisateurOuvert}
                aria-haspopup="true"
                aria-label={`Menu utilisateur : ${nomAffichage}`}
              >
                <div className="w-8 h-8 rounded-full bg-primaire text-white flex items-center justify-center text-sm font-medium">
                  {nomAffichage.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline">{nomAffichage}</span>
                <svg
                  className="w-4 h-4 text-texte-secondaire"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {menuUtilisateurOuvert && (
                <>
                  <div
                    className="fixed inset-0 z-10 lg:hidden"
                    onClick={() => setMenuUtilisateurOuvert(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-1 w-48 bg-white border border-fond-secondaire rounded-8px shadow-lg py-1 z-20">
                    <div className="px-3 py-2 border-b border-fond-secondaire">
                      <p className="text-sm font-medium text-texte-principal truncate">{nomAffichage}</p>
                      <p className="text-xs text-texte-secondaire truncate">{utilisateur.email}</p>
                      <p className="text-xs text-texte-secondaire capitalize">{utilisateur.role}</p>
                    </div>
                    <hr className="my-1 border-fond-secondaire" />
                    <form action={signOut}>
                      <button type="submit" className="w-full text-left px-3 py-2 text-sm text-attention hover:bg-fond-secondaire focus:outline-none focus:bg-fond-secondaire">
                        Déconnexion
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Bouton hamburger pour mobile (navigation principale) */}
          <div className="lg:hidden">
            <button
              type="button"
              className="p-2 -mr-2 text-texte-secondaire hover:text-texte-principal focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
              onClick={() => setMenuMobileOuvert(!menuMobileOuvert)}
              aria-expanded={menuMobileOuvert}
              aria-controls="menu-mobile"
              aria-label={menuMobileOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                {menuMobileOuvert ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}