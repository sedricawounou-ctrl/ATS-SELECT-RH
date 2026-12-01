import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Fusionne des classes CSS Tailwind de manière intelligente.
 *
 * Utilise clsx pour gérer les classes conditionnelles et tailwind-merge
 * pour résoudre les conflits entre classes Tailwind (la dernière classe
 * l'emporte en cas de conflit).
 *
 * Exemple d'utilisation :
 *   cn('p-4', isActive && 'bg-blue-500', 'text-white')
 *
 * @param classes - Classes CSS à fusionner (chaînes, objets conditionnels, tableaux)
 * @returns Chaîne de classes CSS fusionnée et optimisée
 */
export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes))
}
