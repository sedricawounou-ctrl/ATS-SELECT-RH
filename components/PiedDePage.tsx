/**
 * Pied de page réutilisable pour toutes les pages publiques.
 * Contient les liens vers mentions légales, politique de confidentialité et le copyright.
 */
export function PiedDePage() {
  const annee = new Date().getFullYear()

  return (
    <footer className="bg-white border-t border-fond-secondaire py-6" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-texte-secondaire">
          <p>&copy; {annee} ATS Select RH — Application de suivi des candidatures</p>
          <nav className="flex gap-4" aria-label="Liens légaux">
            <a
              href="/mentions-legales"
              className="hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Mentions légales
            </a>
            <a
              href="/politique-confidentialite"
              className="hover:underline focus:outline-none focus:ring-2 focus:ring-primaire focus:ring-offset-2 rounded"
            >
              Politique de confidentialité
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}