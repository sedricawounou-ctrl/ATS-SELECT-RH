import { Redis } from '@upstash/redis'

/**
 * Client Upstash Redis (côté serveur uniquement).
 *
 * Utilisé pour mettre en cache les pages publiques (liste des offres
 * publiées, TTL 5 minutes) et les profils récurrents.
 *
 * Nécessite les variables d'environnement : UPSTASH_REDIS_REST_URL et
 * UPSTASH_REDIS_REST_TOKEN (côté serveur uniquement, jamais dans le code).
 */
export function createRedisClient(): Redis {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!url || !token) {
    throw new Error(
      'Les variables d\'environnement UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN sont requises côté serveur.'
    )
  }

  return new Redis({ url, token })
}
