import {
  parsePhoneNumberFromString,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from 'libphonenumber-js/min'

export interface TelephoneNormalise {
  /** Format international, ex. +2290197000000 */
  e164: string
  /** Code pays ISO 3166-1 alpha-2, ex. BJ */
  pays: string
  /** Numéro national (chiffres uniquement), ex. 0197000000 */
  national: string
}

function paysDepuisIndicatif(indicatif: string): string | null {
  for (const pays of getCountries()) {
    if (getCountryCallingCode(pays) === indicatif) return pays
  }
  return null
}

/**
 * Valide et normalise un numéro de téléphone saisi par un utilisateur.
 * Sans indicatif (+...), le Bénin est supposé. Retourne null si le numéro est invalide.
 */
export function normaliserTelephone(
  saisie: string,
  paysParDefaut: CountryCode = 'BJ'
): TelephoneNormalise | null {
  const brut = saisie.trim()
  if (!brut) return null
  const tel = parsePhoneNumberFromString(brut, paysParDefaut)
  if (!tel || !tel.isPossible()) return null
  const pays = tel.country ?? paysDepuisIndicatif(tel.countryCallingCode)
  if (!pays) return null
  return { e164: tel.number, pays, national: String(tel.nationalNumber) }
}

export const MESSAGE_TELEPHONE_INVALIDE =
  'Numéro de téléphone invalide. Au Bénin, les numéros ont 10 chiffres (ex. 01 97 00 00 00). Pour un autre pays, écrivez le numéro avec son indicatif (ex. +33 6 12 34 56 78).'
