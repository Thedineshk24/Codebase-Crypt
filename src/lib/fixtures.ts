import expressData from '../../fixtures/expressjs-express.json'
import fastapiData from '../../fixtures/fastapi-fastapi.json'
import reactData from '../../fixtures/facebook-react.json'
import hauntedCheckoutData from '../../fixtures/codebase-crypt-haunted-checkout.json'
import { storySeance, unavailableSeance } from '@/lib/seance'
import type { CryptData } from '@/types'

const SNAPSHOT_NOTE =
  'This demo is a snapshot. Open codebase-crypt/haunted-checkout for a story séance.'

const FIXTURES: Record<string, CryptData> = {
  'expressjs/express': expressData as unknown as CryptData,
  'fastapi/fastapi': fastapiData as unknown as CryptData,
  'facebook/react': reactData as unknown as CryptData,
  'codebase-crypt/haunted-checkout': hauntedCheckoutData as unknown as CryptData,
}

export function getFixture(owner: string, repo: string): CryptData | null {
  const data = FIXTURES[`${owner}/${repo}`]
  if (!data) return null
  if (`${owner}/${repo}` === 'codebase-crypt/haunted-checkout') {
    return { ...data, seance: storySeance(data.nodes) }
  }
  return { ...data, seance: unavailableSeance(SNAPSHOT_NOTE) }
}

export const DEMO_REPOS = [
  { owner: 'codebase-crypt', repo: 'haunted-checkout', language: 'TypeScript', featured: true },
  { owner: 'expressjs', repo: 'express', language: 'JavaScript' },
  { owner: 'fastapi', repo: 'fastapi', language: 'Python' },
  { owner: 'facebook', repo: 'react', language: 'TypeScript' },
] as const

export type DemoRepo = (typeof DEMO_REPOS)[number]
