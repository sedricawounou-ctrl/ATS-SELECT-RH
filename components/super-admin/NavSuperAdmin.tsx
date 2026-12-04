import Link from 'next/link'

const ONGLETS = [
  { cle: 'accueil', href: '/super-admin', libelle: "Vue d'ensemble" },
  { cle: 'comptes', href: '/super-admin/comptes', libelle: 'Comptes' },
  { cle: 'entreprises', href: '/super-admin/entreprises', libelle: 'Entreprises' },
  { cle: 'abonnements', href: '/super-admin/abonnements', libelle: 'Abonnements' },
  { cle: 'paiements', href: '/super-admin/paiements', libelle: 'Paiements' },
  { cle: 'export', href: '/super-admin/export', libelle: 'Export Excel' },
  { cle: 'offres-externes', href: '/super-admin/offres-externes', libelle: 'Offres externes' },
  { cle: 'activite', href: '/super-admin/activite', libelle: "Journal d'activité" },
]

export function NavSuperAdmin({ actif }: { actif: string }) {
  return (
    <nav aria-label="Navigation super admin" className="mb-6 flex flex-wrap gap-2">
      {ONGLETS.map((o) => (
        <Link
          key={o.cle}
          href={o.href}
          aria-current={o.cle === actif ? 'page' : undefined}
          className={
            o.cle === actif
              ? 'px-4 py-2 text-sm font-medium rounded-4px bg-primaire text-white'
              : 'px-4 py-2 text-sm font-medium rounded-4px bg-white text-texte-secondaire border border-fond-secondaire hover:text-primaire'
          }
        >
          {o.libelle}
        </Link>
      ))}
    </nav>
  )
}
