import { describe, expect, it } from 'vitest'
import { toEmbed } from '../embed'

describe('toEmbed', () => {
  it('parses Instagram reels with tracking params', () => {
    expect(toEmbed('https://www.instagram.com/reel/DXCLqP1Ez3x/?utm_source=ig_web_copy_link')).toEqual({
      kind: 'instagram',
      id: 'DXCLqP1Ez3x',
      src: 'https://www.instagram.com/reel/DXCLqP1Ez3x/embed',
    })
  })

  it('parses YouTube watch, short and youtu.be links', () => {
    expect(toEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ')?.id).toBe('dQw4w9WgXcQ')
    expect(toEmbed('https://youtube.com/shorts/abcDEF12345')?.id).toBe('abcDEF12345')
    expect(toEmbed('https://youtu.be/dQw4w9WgXcQ', true)?.src).toContain('autoplay=1')
  })

  it('parses TikTok videos', () => {
    expect(toEmbed('https://www.tiktok.com/@someone/video/7234567890123456789')?.kind).toBe('tiktok')
  })

  it('rejects junk', () => {
    expect(toEmbed('not a url')).toBeNull()
    expect(toEmbed('https://example.com/reel/abc')).toBeNull()
  })
})
