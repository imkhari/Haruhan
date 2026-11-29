import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto'

export function enableOAuthCrypto() {
  // Supabase uses Web Crypto for the PKCE verifier and the SHA-256 challenge.
  const crypto = globalThis.crypto ?? ({} as Crypto)
  if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: crypto, configurable: true })
  if (!crypto.getRandomValues) Object.defineProperty(crypto, 'getRandomValues', { value: getRandomValues })
  if (!crypto.subtle) {
    Object.defineProperty(crypto, 'subtle', {
      value: {
        digest(algorithm: string, data: BufferSource) {
          if (algorithm !== 'SHA-256') return Promise.reject(new Error('Unsupported digest algorithm.'))
          return digest(CryptoDigestAlgorithm.SHA256, data)
        },
      },
    })
  }
}
