import { ImageResponse } from 'next/og'

export const alt = 'Codebase Crypt — walk any repo as a haunted crypt'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
          background: 'linear-gradient(145deg, #1a1024 0%, #0B0712 45%, #23140a 100%)',
          color: '#F4E8D4',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 28, color: '#FF9A1F' }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 999,
              background: '#FF9A1F',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0B0712',
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            🎃
          </div>
          <div style={{ display: 'flex' }}>Codebase Crypt</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 72, lineHeight: 1.05, fontWeight: 600, maxWidth: 980 }}>
            Walk any repo as a <span style={{ color: '#FF9A1F', marginLeft: 16 }}>haunted crypt</span>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#B8A89C', maxWidth: 900, lineHeight: 1.35 }}>
            Ghosts, Cursed Relics, and Tombstones — light only where maintenance debt lives.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 18, fontSize: 22, color: '#B8A89C', alignItems: 'center' }}>
          <span style={{ color: '#9BFFB0' }}>Ghosts</span>
          <span>·</span>
          <span style={{ color: '#FF5533' }}>Cursed Relics</span>
          <span>·</span>
          <span style={{ color: '#9CB86A' }}>Tombstones</span>
          <span style={{ marginLeft: 'auto', color: '#FF9A1F' }}>Kiroween</span>
        </div>
      </div>
    ),
    { ...size },
  )
}
