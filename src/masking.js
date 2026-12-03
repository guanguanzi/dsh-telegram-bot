/**
 * Credential recognition for text the bot posts, so a value the Web UI draws
 * masked is not echoed into a Telegram chat (or the sent-message log) in clear
 * text. The patterns follow `@deepseek-ai/dsh-client-ui-secret-mask`; masking
 * changes only what is drawn, never what reaches the session or the model.
 */

/** Recognized credentials: model keys, host tokens, cloud ids, webhooks, JWTs. */
const PATTERNS = [
  /\bsk-[A-Za-z0-9_-]{20,}/gu,
  /\bAIza[0-9A-Za-z_-]{35}/gu,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/gu,
  /\bgithub_pat_[A-Za-z0-9_]{22,}/gu,
  /\bglpat-[A-Za-z0-9_-]{20,}/gu,
  /\bhf_[A-Za-z0-9]{30,}/gu,
  /\bnpm_[A-Za-z0-9]{30,}/gu,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/gu,
  /\bLTAI[A-Za-z0-9]{12,}/gu,
  /\bAKID[A-Za-z0-9]{28,}/gu,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/gu,
  /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/gu,
  /\bwhsec_[A-Za-z0-9]{24,}/gu,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/gu,
]

/**
 * Keep a credential's first eight characters readable and star the rest, the
 * way the Web UI draws it.
 * @param value - matched credential.
 * @returns the masked text.
 */
function maskValue(value) {
  if (value.length <= 8) return '*'.repeat(value.length)
  return `${value.slice(0, 8)}${'*'.repeat(value.length - 8)}`
}

/**
 * Mask every recognized credential in a text.
 * @param text - text about to be shown in Telegram.
 * @returns the text with credentials masked.
 */
export function maskSecrets(text) {
  let masked = String(text ?? '')
  if (masked.length === 0) return masked
  for (const pattern of PATTERNS) masked = masked.replace(pattern, maskValue)
  return masked
}
