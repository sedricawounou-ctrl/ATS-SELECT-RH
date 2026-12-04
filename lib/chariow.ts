/**
 * Connexion à l'API Chariow (https://chariow.dev).
 * La clé d'API (CHARIOW_API_KEY) n'est jamais exposée au navigateur.
 * Portées nécessaires : products.read, checkout.write, sales.read.
 */
const BASE = 'https://api.chariow.com/v1'

export function chariowConfigure() {
  return Boolean(process.env.CHARIOW_API_KEY)
}

export function webhookConfigure() {
  return Boolean(process.env.CHARIOW_PULSE_SECRET)
}

type Resultat<T> = { ok: true; data: T } | { ok: false; erreur: string; statut?: number }

async function appeler<T>(chemin: string, init?: RequestInit): Promise<Resultat<T>> {
  const cle = process.env.CHARIOW_API_KEY
  if (!cle) return { ok: false, erreur: "La clé d'API Chariow n'est pas configurée." }

  let reponse: Response
  try {
    reponse = await fetch(`${BASE}${chemin}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${cle}`,
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    return { ok: false, erreur: 'Chariow ne répond pas pour le moment. Veuillez réessayer.' }
  }

  let corps: any = null
  try {
    corps = await reponse.json()
  } catch {
    corps = null
  }

  if (reponse.ok) return { ok: true, data: corps?.data ?? corps }

  const statut = reponse.status
  if (statut === 401) return { ok: false, statut, erreur: "La clé d'API Chariow est invalide." }
  if (statut === 403) {
    const manquantes = corps?.errors?.scopes
    return {
      ok: false,
      statut,
      erreur: `Permission manquante sur la clé d'API Chariow${
        Array.isArray(manquantes) ? ` : ${manquantes.join(', ')}` : ''
      }.`,
    }
  }
  if (statut === 404) return { ok: false, statut, erreur: 'Produit ou vente introuvable (le produit est-il publié ?).' }
  if (statut === 429) return { ok: false, statut, erreur: 'Trop de requêtes. Veuillez patienter un instant.' }
  const detail =
    corps?.errors && typeof corps.errors === 'object' && Object.keys(corps.errors).length > 0
      ? Object.values(corps.errors).flat().join(' ')
      : corps?.message
  return { ok: false, statut, erreur: typeof detail === 'string' && detail ? detail : 'Erreur Chariow inattendue.' }
}

export interface ProduitAbonnement {
  id: string
  nom: string
  type: string
  statut: string
  montant: number
  devise: string
  montantFormate: string
  tarification: string
}

/** Lit le produit d'abonnement (prix compris) directement chez Chariow. */
export async function lireProduit(productId: string): Promise<Resultat<ProduitAbonnement>> {
  const res = await appeler<any>(`/products/${encodeURIComponent(productId)}`)
  if (!res.ok) return res
  const p = res.data
  const prix = p?.pricing?.current_price ?? p?.pricing?.effective ?? p?.pricing?.price
  return {
    ok: true,
    data: {
      id: String(p?.id ?? productId),
      nom: String(p?.name ?? ''),
      type: String(p?.type ?? ''),
      statut: String(p?.status ?? ''),
      montant: Number(prix?.value ?? 0),
      devise: String(prix?.currency ?? ''),
      montantFormate: String(prix?.formatted ?? ''),
      tarification: String(p?.pricing?.type ?? ''),
    },
  }
}

export interface DemandeCheckout {
  produitId: string
  email: string
  prenom: string
  nom: string
  telephone: { numero: string; pays: string }
  redirectUrl: string
  metadata: Record<string, string>
}

export interface Checkout {
  url: string
  venteId: string
  montant: number | null
  devise: string | null
}

/** Crée une session de paiement hébergée par Chariow. */
export async function creerCheckout(d: DemandeCheckout): Promise<Resultat<Checkout>> {
  const res = await appeler<any>('/checkout', {
    method: 'POST',
    body: JSON.stringify({
      product_id: d.produitId,
      email: d.email,
      first_name: d.prenom.slice(0, 50),
      last_name: d.nom.slice(0, 50),
      phone: { number: d.telephone.numero, country_code: d.telephone.pays },
      redirect_url: d.redirectUrl,
      custom_metadata: d.metadata,
    }),
  })
  if (!res.ok) return res
  const etape = res.data?.step
  if (etape === 'payment' && res.data?.payment?.checkout_url) {
    return {
      ok: true,
      data: {
        url: String(res.data.payment.checkout_url),
        venteId: String(res.data.purchase?.id ?? ''),
        montant: res.data.purchase?.amount?.value ?? null,
        devise: res.data.purchase?.amount?.currency ?? null,
      },
    }
  }
  if (etape === 'completed') {
    return { ok: false, erreur: 'Le produit configuré est gratuit : vérifiez son prix dans Chariow.' }
  }
  return { ok: false, erreur: res.data?.message || 'Impossible de démarrer le paiement.' }
}

export interface Vente {
  id: string
  statut: string
  montant: number | null
  devise: string | null
  produitId: string | null
}

/** Lit une vente (pour vérifier un paiement sans attendre la notification). */
export async function lireVente(venteId: string): Promise<Resultat<Vente>> {
  const res = await appeler<any>(`/sales/${encodeURIComponent(venteId)}`)
  if (!res.ok) return res
  const v = res.data
  return {
    ok: true,
    data: {
      id: String(v?.id ?? venteId),
      statut: String(v?.status ?? ''),
      montant: v?.amount?.value ?? null,
      devise: v?.amount?.currency ?? null,
      produitId: v?.product?.id ?? null,
    },
  }
}
