import { ImageResponse } from 'next/og'
import { getFixture } from '@/lib/fixtures'
import { GRADES } from '@/lib/grades'
import { countByType } from '@/lib/filter'

export const alt = 'Codebase Crypt repository map'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>
}) {
  const { owner, repo } = await params
  const fixture = getFixture(owner, repo)
  const grade = fixture ? GRADES[fixture.hauntingGrade].label : 'Crypt'
  const counts = fixture ? countByType(fixture.nodes) : null

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 56,
          background: 'linear-gradient(150deg, #17111F 0%, #0B0712 55%, #2a1408 100%)',
          color: '#F4E8D4',
          fontFamily: 'ui-monospace, monospace',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', fontSize: 24, color: '#FF9A1F' }}>Codebase Crypt</div>
          <div style={{ display: 'flex', fontSize: 28, color: '#FF9A1F', fontFamily: 'Georgia, serif' }}>{grade}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', fontSize: 54, fontFamily: 'Georgia, serif', lineHeight: 1.1 }}>
            {owner}/{repo}
          </div>
          <div style={{ display: 'flex', fontSize: 26, color: '#B8A89C' }}>
            {counts
              ? `${counts.ghost} Ghosts · ${counts['cursed-relic']} Cursed Relics · ${counts.tombstone} Tombstones`
              : 'Summon this repository to map its Hauntings'}
          </div>
        </div>
        <div style={{ display: 'flex', fontSize: 22, color: '#B8A89C' }}>
          Light = Haunting · Exorcise into a Kiro spec
        </div>
      </div>
    ),
    { ...size },
  )
}
