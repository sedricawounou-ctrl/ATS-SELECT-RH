'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createSupabaseBrowserClient } from '@/lib/supabase'

/**
 * Type pour le profil utilisateur
 */
interface UtilisateurProfil {
  id: string
  email: string
  nom_complet: string | null
  role: 'candidat' | 'recruteur' | 'administrateur'
  entreprise_id: string | null
}

/**
 * En-tête de page adaptatif selon l'état de connexion et le rôle.
 * - Public (non connecté) : Connexion, Inscription
 * - Connecté recruteur : Tableau de bord, Offres, Candidatures, Déconnexion
 * - Connecté administrateur : + Entreprise, Recruteurs
 * - Connecté candidat : Profil, Mes candidatures, Déconnexion
 */
export function EnTetePage() {
  const [utilisateur, setUtilisateur] = useState<UtilisateurProfil | null>(null)
  const [chargement, setChargement] = useState(true)
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false)
  const [menuUtilisateurOuvert, setMenuUtilisateurOuvert] = useState(false)

  useEffect(() => {
    // Récupérer la session au montage
    const recupererSession = async () => {
      const supabase = createSupabaseBrowserClient()

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        // Récupérer le profil complet depuis la table utilisateurs
        const { data: profil } = await supabase
          .from('utilisateurs')
          .select('id, email, nom_complet, role, entreprise_id')
          .eq('id', session.user.id)
          .single()

        if (profil) {
          setUtilisateur(profil)
        }
      }

      setChargement(false)
    }

    recupererSession()

    // Écouter les changements d'authentification
    const supabase = createSupabaseBrowserClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const { data: profil } = await supabase
          .from('utilisateurs')
          .select('id, email, nom_complet, role, entreprise_id')
          .eq('id', session.user.id)
          .single()

        if (profil) {
          setUtilisateur(profil)
        }
      } else {
        setUtilisateur(null)
      }
      setChargement(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const deconnexion = async () => {
    const supabase = createSupabaseBrowserClient()
    await supabase.auth.signOut()
    setUtilisateur(null)
    window.location.href = '/'
  }

  if (chargement) {
    return (
      <header className="bg-white border-b border-fond-secondaire sticky top-0 z-10" role="banner">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-primaire">ATS Select RH</span>
              <span className="text-texte-secondaire text-sm">Recrutement</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 w-20 bg-fond-secondaire animate-pulse rounded-4px" />
              <div className="h-8 w-28 bg-fond-secondaire animate-pulse rounded-4px" />
            </div>
          </div>
        </div>
      </header>
    )
  }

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
  const estCandidat = utilisateur.role === 'candidat'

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

            {estRecruteurOuAdmin && utilisateur.entreprise_id && (
              <span className="hidden sm:inline px-2 py-0.5 text-xs font-medium bg-fond-secondaire text-texte-secondaire rounded-4px">
                {utilisateur.role === 'administrateur' ? 'Administrateur' : 'Recruteur'}
              </span>
            )}
          </div>

          {/* Navigation principale (desktop) */}
          <nav
            id="menu-mobile"
            className={`hidden lg:flex items-center gap-1 ${menuMobileOuvert ? 'lg:hidden' : ''} fixed lg:static inset-0 lg:auto bg-white lg:bg-transparent flex-col lg:flex-row justify-start lg:justify-end items-start lg:items-center p-4 lg:p-0 z-50 lg:z-auto w-full lg:w-auto h-auto lg:h-16 overflow-y-auto`}
            aria-label="Navigation principale"
          >
            {estRecruteurOuAdmin && (
              <>
                <Link
                  href="/recruteur/tableau-debord"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Tableau de bord
                </Link>
                <Link
                  href="/recruteur/offres"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Offres
                </Link>
                <Link
                  href="/recruteur/candidatures"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Candidatures
                </Link>
              </>
            )}

            {estAdmin && (
              <>
                <Link
                  href="/admin/entreprise"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Entreprise
                </Link>
                <Link
                  href="/admin/recruteurs"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Recruteurs
                </Link>
              </>
            )}

            {estCandidat && (
              <>
                <Link
                  href="/profil"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Mon profil
                </Link>
                <Link
                  href="/mes-candidatures"
                  className="px-3 py-2 text-sm font-medium text-texte-secondaire hover:text-primaire hover:bg-fond-secondaire rounded-4px transition-colors focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2"
                >
                  Mes candidatures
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
                    {estCandidat && (
                      <>
                        <Link
                          href="/profil"
                          className="block px-3 py-2 text-sm text-texte-principal hover:bg-fond-secondaire focus:outline-none focus:bg-fond-secondaire"
                          onClick={() => setMenuUtilisateurOuvert(false)}
                        >
                          Mon profil
                        </Link>
                        <Link
                          href="/mes-candidatures"
                          className="block px-3 py-2 text-sm text-texte-principal hover:bg-fond-secondaire focus:outline-none focus:bg-fond-secondaire"
                          onClick={() => setMenuUtilisateurOuvert(false)}
                        >
                          Mes candidatures
                        </Link>
                      </>
                    )}
                    <hr className="my-1 border-fond-secondaire" />
                    <button
                      type="button"
                      onClick={deconnexion}
                      className="w-full text-left px-3 py-2 text-sm text-attention hover:bg-fond-secondaire focus:outline-none focus:bg-fond-secondaire"
                    >
                      Déconnexion
                    </button>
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