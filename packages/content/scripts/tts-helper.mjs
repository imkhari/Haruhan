import { execFileSync } from 'node:child_process'
import { rename, rm, writeFile } from 'node:fs/promises'

export const GOOGLE_TTS_VOICE = 'ko-KR-Neural2-A'

export function createGoogleTtsCredit(reviewer) {
  return {
    id: 'google-cloud-neural2-a',
    author: 'Google Cloud Text-to-Speech',
    sourceUrl: 'https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types',
    license: 'Điều khoản Google Cloud',
    licenseUrl: 'https://cloud.google.com/terms',
    changes: `Tổng hợp bằng giọng ${GOOGLE_TTS_VOICE}.`,
    synthetic: true,
    ...(reviewer ? { review: reviewer } : {}),
  }
}

export function getGcloudAccessToken() {
  return execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim()
}

export async function synthesizeKoreanMp3(text, { projectId, token, voice = GOOGLE_TTS_VOICE }) {
  const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-goog-user-project': projectId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ko-KR', name: voice },
      audioConfig: { audioEncoding: 'MP3' },
    }),
    signal: AbortSignal.timeout(30_000),
  })
  const result = await response.json()
  if (!response.ok) {
    throw new Error(`Google Cloud TTS reported ${response.status}: ${result.error?.message ?? 'unknown error'}`)
  }
  if (typeof result.audioContent !== 'string') {
    throw new Error(`No audio returned for ${text}.`)
  }
  const audio = Buffer.from(result.audioContent, 'base64')
  const hasMp3Header = audio.subarray(0, 3).toString() === 'ID3' ||
    (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0)
  if (!hasMp3Header || audio.length < 512) {
    throw new Error(`Invalid MP3 returned for ${text}.`)
  }
  return audio
}

export async function writeJsonAtomic(targetUrl, data) {
  const pending = new URL(`${targetUrl.href}.${process.pid}.tmp`)
  try {
    await writeFile(pending, `${JSON.stringify(data, null, 2)}\n`)
    await rename(pending, targetUrl)
  } finally {
    await rm(pending, { force: true })
  }
}
