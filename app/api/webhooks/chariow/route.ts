import { createHmac, timingSafeEqual } from 'node:crypto'
import { createSupabaseServerClient } from '@/lib/supabase'
import { getParametres } from '@/lib/abonnement'
import { appliquerPaiementReussi } from '@/lib/paiement'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function reponse(statut: number, corps: string) {
  return new Response(corps, { status: statut, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

/** Compare deux chaînes en temps constant. */
function egales(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

/**
 * Notifications (« Pulses ») envoyées par Chariow.
 * Sécurité : la signature HMAC-SHA256 du corps brut est vérifiée avant toute action,
 * et chaque livraison n'est traitée qu'une seule fois (x-pulse-delivery-id).
 */
export async function POST(request: Request) {
  const secret = process.env.CHARIOW_PULSE_SECRET
  if (!secret) return reponse(503, 'Webhook non configuré')

  // Corps brut : ne jamais le re-sérialiser, c'est lui qui est signé.
  const brut = await request.text()
  const recue = request.headers.get('x-chariow-signature') ?? ''
  const attendue = 'sha256=' + createHmac('sha256', secret).update(brut, 'utf8').digest('hex')
  if (!egales(recue, attendue)) return reponse(401, 'Signature invalide')

  let charge: any
  try {
    charge = JSON.parse(brut)
  } catch {
    return reponse(400, 'Corps invalide')
  }

  const evenement = String(request.headers.get('x-pulse-event') ?? charge?.event ?? '')
  const livraisonId = request.headers.get('x-pulse-delivery-id')
  const venteId = String(charge?.sale?.id ?? '')

  // Événements d'essai envoyés depuis le tableau de bord Chariow : on accuse réception.
  if (venteId.startsWith('test_')) return reponse(200, 'Test reçu')

  const supabase = createSupabaseServerClient()

  // Livraison déjà traitée (nouvelle tentative de Chariow)
  if (livraisonId) {
    const { data: deja } = await supabase.from('paiements').select('id').eq('livraison_id', livraisonId).limit(1)
    if (deja && deja.length > 0) return reponse(200, 'Déjà traité')
  }

  if (!venteId) return reponse(200, 'Ignoré')

  // Ventes échouées ou abandonnées : on met à jour l'historique
  if (evenement === 'failed.sale' || evenement === 'abandoned.sale') {
    await supabase
      .from('paiements')
      .update({
        statut: evenement === 'failed.sale' ? 'echec' : 'abandonne',
        ...(livraisonId ? { livraison_id: livraisonId } : {}),
      })
      .eq('vente_id', venteId)
      .eq('statut', 'initie')
    return reponse(200, 'OK')
  }

  if (evenement !== 'successful.sale') return reponse(200, 'Ignoré')

  // Seules les ventes du produit d'abonnement comptent (la boutique peut vendre autre chose)
  const parametres = await getParametres()
  const produitId = String(charge?.product?.id ?? '')
  if (!parametres.chariow_product_id || produitId !== parametres.chariow_product_id) {
    // Le produit peut aussi être configuré par son « slug » : on tolère si l'URL le contient
    const url = String(charge?.product?.url ?? '')
    const slugOk = parametres.chariow_product_id && url.endsWith(`/${parametres.chariow_product_id}`)
    if (!slugOk) return reponse(200, 'Autre produit : ignoré')
  }

  const email = charge?.customer?.email ? String(charge.customer.email).toLowerCase() : null
  const montant = typeof charge?.sale?.amount?.value === 'number' ? charge.sale.amount.value : null
  const devise = charge?.sale?.amount?.currency ? String(charge.sale.amount.currency) : null

  // Entreprise : d'abord via l'identifiant transmis au moment du paiement…
  let entrepriseId: string | null = null
  const meta = charge?.sale?.custom_metadata?.entreprise_id
  if (typeof meta === 'string' && UUID.test(meta)) entrepriseId = meta

  // …sinon via l'e-mail de l'administrateur (achat lancé directement sur la boutique)
  if (!entrepriseId && email) {
    const { data: admin } = await supabase
      .from('utilisateurs')
      .select('entreprise_id')
      .eq('email', email)
      .eq('role', 'administrateur')
      .not('entreprise_id', 'is', null)
      .limit(1)
      .maybeSingle()
    entrepriseId = admin?.entreprise_id ?? null
  }

  const issue = await appliquerPaiementReussi({
    venteId,
    entrepriseId,
    montant,
    devise,
    email,
    livraisonId,
    origine: 'webhook',
  })

  return reponse(200, issue.statut)
}
