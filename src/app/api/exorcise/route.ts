/**
 * POST /api/exorcise
 *
 * Generates refactoring guidance (requirements, design, tasks) for a file
 * using Gemini 2.5 Flash. Falls back to a deterministic template when no API
 * key is configured or the model call fails or times out.
 *
 * Env: GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY).
 */

import { generateObject } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { z } from 'zod'
import { buildFallbackSpec, type ExorciseMetrics } from '@/lib/exorcise-fallback'
import { fetchRawFile } from '@/lib/raw-file'

const ExorciseSchema = z.object({
  requirements: z.string(),
  design: z.string(),
  tasks: z.string(),
})

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (typeof parsed !== 'object' || parsed === null) throw new Error('not an object')
    body = parsed as Record<string, unknown>
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { owner, repo, path, fileContent, metrics } = body
  if (!nonEmpty(owner) || !nonEmpty(repo) || !nonEmpty(path)) {
    return Response.json({ error: 'owner, repo and path must be non-empty strings' }, { status: 400 })
  }
  if (typeof metrics !== 'object' || metrics === null) {
    return Response.json({ error: 'metrics is required' }, { status: 400 })
  }
  const m = metrics as ExorciseMetrics

  const fallback = () => Response.json({ ...buildFallbackSpec(path, m), source: 'fallback' as const })

  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY
  if (!apiKey) return fallback()

  const content = typeof fileContent === 'string' ? fileContent : (await fetchRawFile(owner, repo, path)) ?? ''
  const truncatedContent = content.slice(0, 4000)

  const prompt = `You are a senior software engineer performing a code review and refactoring plan.

File: ${path}
Haunting Score: ${m.score}/100 (type: ${m.type})
Commits in last 90 days: ${m.commits90d}
Lines of code: ${m.loc ?? 'unknown'}
TODO count: ${m.todoCount ?? 0}

File content (truncated to 4000 chars):
\`\`\`
${truncatedContent}
\`\`\`

Generate a concise refactoring plan with three sections:
1. requirements — Markdown with problem statement and acceptance criteria using WHEN/THEN format
2. design — Markdown with current state analysis and proposed changes
3. tasks — Markdown checklist of concrete refactoring steps`

  const google = createGoogleGenerativeAI({ apiKey })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: ExorciseSchema,
      prompt,
      abortSignal: controller.signal,
    })
    return Response.json({ ...object, source: 'gemini' as const })
  } catch {
    return fallback()
  } finally {
    clearTimeout(timer)
  }
}
