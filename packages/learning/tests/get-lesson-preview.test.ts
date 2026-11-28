import { describe, expect, it } from 'vitest'
import { getLessonPreview } from '../src/index'

describe('getLessonPreview', () => {
  it('provides the same introductory lesson to both apps', () => {
    expect(getLessonPreview('nguyen-am-co-ban')?.glyphs).toEqual(['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'])
  })

  it('treats an unknown slug as missing', () => {
    expect(getLessonPreview('chua-co-bai')).toBeUndefined()
  })
})
