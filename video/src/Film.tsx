import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion'

export const FPS = 30
export const FILM_FRAMES = 120 * FPS

const voidColor = '#100c09'
const candle = '#e39b3a'
const bone = '#f3ecdf'
const ash = '#b7ab9a'

type Beat = {
  /** Save the Cat beat. Shown in the studio timeline, not on screen. */
  beat: string
  seconds: number
  clip?: string
  still?: string
  /** Seconds to skip at the head of the recording. */
  skip: number
  kicker: string
  line: string
  card?: boolean
  /** Push in on the inspector as the reasons pile up. */
  zoom?: boolean
  /** How many seconds of the beat play the clip before a still holds. */
  clipSeconds?: number
  /** Landing copy sits at the bottom, so the line goes on top. */
  captionTop?: boolean
}

/**
 * Two minutes, cut on the Save the Cat spine.
 * The opening image and the final image are the same crypt.
 * The midpoint, at 1:00, is the score: checkout.ts is a 92.
 * Fun and games is the long middle: filters, then search.
 * The séance is the B story, the past that made the file haunted.
 * All is lost names the stake. The finale is the Kiro spec.
 */
const BEATS: Beat[] = [
  { beat: 'Opening Image', seconds: 6, clip: 'opening.webm', skip: 1.8, kicker: 'The crypt', line: 'A checkout nobody wants to touch.', card: true },
  { beat: 'Theme Stated', seconds: 5, still: 'opening.jpg', skip: 0, kicker: 'The promise', line: 'Every light is a real number.', card: true },
  { beat: 'Set-up', seconds: 8, clip: 'landing.webm', skip: 2, kicker: 'The world', line: 'Ghosts. Relics. Tombstones. Each one is a number.', captionTop: true },
  { beat: 'Catalyst', seconds: 7, clip: 'summon.webm', skip: 1.2, kicker: 'Summon', line: 'Type the repository. Open the crypt.' },
  { beat: 'Debate', seconds: 6, clip: 'map.webm', skip: 2, kicker: 'The map', line: 'Which of these lights is real?' },
  { beat: 'Break into Two', seconds: 5, clip: 'filters.webm', skip: 5, kicker: 'The relic', line: 'Follow the cursed one.' },
  { beat: 'B Story', seconds: 10, clip: 'seance.webm', skip: 3.5, kicker: 'The séance', line: 'Twelve weeks. Watch it become haunted.' },
  { beat: 'Fun and Games', seconds: 13, clip: 'filters.webm', skip: 1.5, kicker: 'The lights', line: 'Filter them. Then search for the file.' },
  { beat: 'Midpoint', seconds: 10, clip: 'inspector.webm', skip: 2, kicker: 'The score', line: 'checkout.ts. Haunting score 92.' },
  { beat: 'Bad Guys Close In', seconds: 10, clip: 'inspector.webm', skip: 3.5, zoom: true, kicker: 'The reasons', line: '28 commits. 14 TODOs. Six files import it.' },
  { beat: 'All Is Lost', seconds: 8, still: 'inspector.jpg', skip: 0, kicker: 'The stake', line: 'The file most likely to break next.', card: true },
  { beat: 'Dark Night of the Soul', seconds: 7, still: 'opening.jpg', skip: 0, kicker: 'The choice', line: 'You could leave it in the dark.', card: true },
  { beat: 'Break into Three', seconds: 4, clip: 'exorcise.webm', skip: 1.8, kicker: 'Exorcise', line: 'Or write the spec.' },
  { beat: 'Finale', seconds: 11, clip: 'exorcise.webm', skip: 5.8, kicker: 'The spec', line: 'requirements.md. design.md. tasks.md.' },
  { beat: 'Final Image', seconds: 10, clip: 'final.webm', still: 'exorcised.jpg', skip: 5.8, clipSeconds: 4.5, kicker: 'After', line: 'Same crypt. Now the file has a spec.', card: true },
]

const starts = BEATS.reduce<number[]>((acc, beat, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + BEATS[i - 1].seconds * FPS)
  return acc
}, [])

const Fade: React.FC<{ children: React.ReactNode; duration: number }> = ({ children, duration }) => {
  const frame = useCurrentFrame()
  const fade = Math.min(8, Math.floor(duration / 8))
  const opacity = interpolate(frame, [0, fade, Math.max(fade + 1, duration - fade), duration], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
}

const Stage: React.FC<{ beat: Beat; duration: number }> = ({ beat, duration }) => {
  const frame = useCurrentFrame()
  const clipFrames = Math.round((beat.clipSeconds ?? beat.seconds) * FPS)
  const scale = beat.zoom
    ? interpolate(frame, [0, duration], [1, 1.16], { extrapolateRight: 'clamp' })
    : 1
  const origin = beat.zoom ? '84% 28%' : 'center center'
  return (
    <AbsoluteFill style={{ background: voidColor, overflow: 'hidden', transform: `scale(${scale})`, transformOrigin: origin }}>
      {beat.still ? (
        <Img src={staticFile(`stills/${beat.still}`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : null}
      {beat.clip ? (
        <Sequence durationInFrames={Math.min(clipFrames, duration)}>
          <OffthreadVideo
            src={staticFile(`clips/${beat.clip}`)}
            startFrom={Math.round(beat.skip * FPS)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  )
}

const Caption: React.FC<{ beat: Beat }> = ({ beat }) => {
  const frame = useCurrentFrame()
  const rise = interpolate(frame, [0, 10], [18, 0], { extrapolateRight: 'clamp' })
  if (beat.card) {
    return (
      <AbsoluteFill
        style={{
          background: 'linear-gradient(180deg, rgba(16,12,9,0.25) 0%, rgba(16,12,9,0.78) 70%)',
          justifyContent: 'flex-end',
          padding: '0 120px 120px',
        }}
      >
        <div style={{ transform: `translateY(${rise}px)`, maxWidth: 1400 }}>
          <div style={kickerStyle}>{beat.kicker}</div>
          <div style={{ ...titleStyle, fontSize: 68, marginTop: 14 }}>{beat.line}</div>
          {beat.beat === 'Final Image' ? (
            <div style={{ ...kickerStyle, color: ash, marginTop: 28, letterSpacing: '0.08em' }}>
              codebase-crypt.vercel.app
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    )
  }
  if (beat.captionTop) {
    return (
      <AbsoluteFill style={{ justifyContent: 'flex-start', padding: '36px 64px 0' }}>
        <div
          style={{
            transform: `translateY(${rise}px)`,
            alignSelf: 'flex-start',
            maxWidth: 920,
            background: 'rgba(16,12,9,0.82)',
            border: '1px solid rgba(227,155,58,0.4)',
            borderRadius: 16,
            padding: '16px 26px 20px',
          }}
        >
          <div style={kickerStyle}>{beat.kicker}</div>
          <div style={{ ...titleStyle, fontSize: 40, marginTop: 6 }}>{beat.line}</div>
        </div>
      </AbsoluteFill>
    )
  }
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', padding: '0 64px 56px' }}>
      <div
        style={{
          transform: `translateY(${rise}px)`,
          maxWidth: 980,
          background: 'rgba(16,12,9,0.82)',
          border: '1px solid rgba(227,155,58,0.4)',
          borderRadius: 16,
          padding: '16px 26px 20px',
        }}
      >
        <div style={kickerStyle}>{beat.kicker}</div>
        <div style={{ ...titleStyle, fontSize: 40, marginTop: 6 }}>{beat.line}</div>
      </div>
    </AbsoluteFill>
  )
}

const kickerStyle: React.CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 18,
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: candle,
}

const titleStyle: React.CSSProperties = {
  fontFamily: 'Georgia, "Iowan Old Style", Palatino, serif',
  color: bone,
  lineHeight: 1.08,
}

export const Film: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: voidColor }}>
      {BEATS.map((beat, i) => {
        const duration = beat.seconds * FPS
        return (
          <Sequence key={beat.beat} from={starts[i]} durationInFrames={duration} name={beat.beat}>
            <Fade duration={duration}>
              <Stage beat={beat} duration={duration} />
              <Caption beat={beat} />
            </Fade>
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
