import expressData from '../../fixtures/expressjs-express.json'
import fastapiData from '../../fixtures/fastapi-fastapi.json'
import reactData from '../../fixtures/facebook-react.json'
import type { CryptData } from '@/types'

const FIXTURES: Record<string, CryptData> = {
  'expressjs/express': expressData as unknown as CryptData,
  'fastapi/fastapi': fastapiData as unknown as CryptData,
  'facebook/react': reactData as unknown as CryptData,
}

export function getFixture(owner: string, repo: string): CryptData | null {
  return FIXTURES[`${owner}/${repo}`] ?? null
}

export const DEMO_REPOS = [
  { owner: 'expressjs', repo: 'express', language: 'JavaScript' },
  { owner: 'fastapi', repo: 'fastapi', language: 'Python' },
  { owner: 'facebook', repo: 'react', language: 'TypeScript' },
]
