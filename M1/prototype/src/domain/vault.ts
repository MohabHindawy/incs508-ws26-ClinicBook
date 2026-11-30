// R08 demonstration: real AES-256-GCM through the Web Crypto API.
// The approved University IT baseline is still open (TBD-01), and key management is simulated.

export interface Sealed {
  iv: string
  data: string
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

export const newKey = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

export async function encryptRecord(key: CryptoKey, record: unknown): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12)) // a fresh IV for every record
  const plain = new TextEncoder().encode(JSON.stringify(record))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
  return { iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) }
}

export async function decryptRecord(key: CryptoKey, sealed: Sealed): Promise<unknown> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) }, key, fromBase64(sealed.data))
  return JSON.parse(new TextDecoder().decode(plain))
}
