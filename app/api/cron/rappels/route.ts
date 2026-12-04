import { timingSafeEqual } from 'node:crypto'
import { executerRappels } from '@/lib/rappels'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function egales(a: string, b: string) {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

/**
 * Appelée chaque jour par la planification Vercel (vercel.json).
 * Vercel envoie automatiquement « Authorization: Bearer <CRON_SECRET> ».
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return new Response('CRON_SECRET non configuré', { status: 503 })

  const recu = request.headers.get('authorization') ?? ''
  if (!egales(recu, `Bearer ${secret}`)) return new Response('Non autorisé', { status: 401 })

  const resume = await executerRappels()
  return Response.json(resume)
}
