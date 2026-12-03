import { describe, expect, it } from 'vitest'
import { loadApiConfig } from '../src/config'

const base = { DATABASE_URL: 'postgresql://localhost/haru_test', AUTH_SECRET: 'test-only-secret-0123456789abcdef' }
describe('API deployment configuration', () => {
  it('rejects malformed ports rather than truncating them', () => {
    for (const PORT of ['3001junk', '1.5', '-1', '65536']) {
      expect(() => loadApiConfig({ ...base, PORT })).toThrow('PORT')
    }
  })
  it('requires explicit HTTPS origins and a real secret in production', () => {
    expect(() => loadApiConfig({ ...base, NODE_ENV: 'production' })).toThrow('CORS_ORIGINS')
    expect(() => loadApiConfig({ ...base, NODE_ENV: 'production', CORS_ORIGINS: 'http://localhost:5173' })).toThrow('HTTPS')
    expect(() => loadApiConfig({ ...base, NODE_ENV: 'production', CORS_ORIGINS: 'https://haru.example', AUTH_SECRET: 'replace-with-a-random-64-char-server-secret' })).toThrow('AUTH_SECRET')
    expect(loadApiConfig({ ...base, NODE_ENV: 'production', CORS_ORIGINS: 'https://haru.example' }).corsOrigins).toEqual(['https://haru.example'])
  })
  it('rejects wildcard, path and credential origins', () => {
    for (const CORS_ORIGINS of ['*', 'https://app.example/path', 'https://user:password@app.example']) {
      expect(() => loadApiConfig({ ...base, CORS_ORIGINS })).toThrow('CORS_ORIGINS')
    }
  })
})
