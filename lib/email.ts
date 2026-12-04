import nodemailer from 'nodemailer'

/**
 * Envoi d'e-mails par SMTP (fonctionne avec Gmail, Brevo, Resend, OVH…).
 * Variables : SMTP_HOST, SMTP_PORT (465 par défaut), SMTP_USER, SMTP_PASSWORD,
 * et EMAIL_EXPEDITEUR (facultatif, ex. « ATS Select RH <contact@exemple.com> »).
 * Les identifiants ne sont jamais affichés ni journalisés.
 */
export function emailConfigure() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD)
}

export type ResultatEmail = { ok: true } | { ok: false; erreur: string }

export async function envoyerEmail(message: {
  a: string
  sujet: string
  texte: string
  html: string
}): Promise<ResultatEmail> {
  if (!emailConfigure()) return { ok: false, erreur: "L'envoi d'e-mails n'est pas configuré." }

  const port = Number(process.env.SMTP_PORT ?? 465)
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })

  try {
    await transport.sendMail({
      from: process.env.EMAIL_EXPEDITEUR || `ATS Select RH <${process.env.SMTP_USER}>`,
      to: message.a,
      subject: message.sujet,
      text: message.texte,
      html: message.html,
    })
    return { ok: true }
  } catch (e: any) {
    const code = String(e?.code ?? '')
    if (code === 'EAUTH')
      return {
        ok: false,
        erreur: "Identifiants SMTP refusés. Pour Gmail, utilisez un « mot de passe d'application », pas votre mot de passe habituel.",
      }
    if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'ENOTFOUND'].includes(code))
      return { ok: false, erreur: 'Impossible de joindre le serveur SMTP (adresse ou port incorrect).' }
    return { ok: false, erreur: "Échec de l'envoi de l'e-mail." }
  }
}
