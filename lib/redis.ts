import { Redis } from '@upstash/redis'

/**
 * Client Upstash Redis (côté serveur uniquement).
 *
 * Utilisé pour mettre en cache les pages publiques (liste des offres
 * publiées, TTL 5 minutes) et les profils récurrents.
 *
 * Variables d'environnement : UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN.
 * Si elles sont absentes, le cache est simplement désactivé (client factice) :
 * l'application fonctionne, avec une requête base de données à chaque appel.
 */
export function createRedisClient(): Redis {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN

  if (!url || !token) {
    const clientFactice = {
      get: async () => null,
      set: async () => 'OK',
      setex: async () => 'OK',
      del: async () => 0,
    }
    return clientFactice as unknown as Redis
  }

  return new Redis({ url, token })
}
