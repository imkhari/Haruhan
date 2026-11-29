import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'

const SCRYPT_KEY_LENGTH = 64
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 } as const
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

function deriveScryptKey(password: string, saltHex: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, Buffer.from(saltHex, 'hex'), SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS, (error, derivedKey) => {
      if (error) reject(error)
      else resolve(derivedKey)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  const saltHex = randomBytes(16).toString('hex')
  const derivedKey = await deriveScryptKey(password, saltHex)
  return `scrypt$${saltHex}$${derivedKey.toString('hex')}`
}

let dummyHashPromise: Promise<string> | undefined

export function getDummyPasswordHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword('haru-constant-time-dummy-password')
  }
  return dummyHashPromise
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$')
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false
  }
  const [, saltHex, hashHex] = parts
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) {
    return false
  }

  const expected = Buffer.from(hashHex, 'hex')
  const actual = await deriveScryptKey(password, saltHex)
  if (expected.length !== actual.length) {
    return false
  }
  return timingSafeEqual(expected, actual)
}

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(rawToken: string, authSecret: string): string {
  return createHmac('sha256', authSecret).update(rawToken).digest('hex')
}

export function parseBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) return null
  const [scheme, token, ...rest] = authorizationHeader.trim().split(/\s+/)
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
    return null
  }
  return token
}
