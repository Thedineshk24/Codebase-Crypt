/**
 * POST /api/exorcise
 *
 * Generates refactoring guidance (requirements, design, tasks) for a file
 * using Gemini 2.5 Flash. Always answers 200 with a spec bundle:
 *   - a cached Gemini bundle when this owner/repo/path + content hash was
 *     Exorcised before (no LLM call, does not count against the limit);
 *   - the template fallback with a `note` when no API key is configured, the
 *     visitor is over 10 Exorcises per hour, or the model fails or times out.
 * Rate limit and cache live in Vercel Runtime Cache; see src/lib/exorcise-guard.ts.
 *
 * Env: GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY).
 */
import { generateObject } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { z } from 'zod'
import { buildFallbackSpec, type ExorciseMetrics } from '@/lib/exorcise-fallback'
import { fetchRawFile } from '@/lib/raw-file'
import {
  cacheSpec,
  consumeExorcise,
  EXORCISE_LIMIT,
  getCachedSpec,
  minutesUntil,
  specCacheKey,
  visitorId,
} from '@/lib/exorcise-guard'
import { createRuntimeCacheStore } from '@/lib/runtime-cache-store'

const ExorciseSchema = z.object({
  requirements: z.string(),
  design: z.string(),
  tasks: z.string(),
})

const LLM_TIMEOUT_MS = 7500
const MIN_LLM_MS = 4000

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0

export async function POST(request: Request) {
  const startedAt = Date.now()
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

  const fallback = (note: string) =>
    Response.json({ ...buildFallbackSpec(path, m), source: 'fallback' as const, note })

  const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY
  if (!apiKey) return fallback('AI is not configured on this server, so this spec bundle comes from the template.')

  const fetched = typeof fileContent === 'string' ? fileContent : await fetchRawFile(owner, repo, path)
  const content = fetched ?? ''

  const store = createRuntimeCacheStore()
  // Only cache when we actually had the file: a failed fetch must not pin a weak answer.
  const cacheKey = fetched === null ? null : specCacheKey(owner, repo, path, content)
  if (cacheKey) {
    const cached = await getCachedSpec(store, cacheKey)
    if (cached) return Response.json({ ...cached, source: 'gemini' as const, cached: true })
  }

  const now = Date.now()
  const limit = await consumeExorcise(store, visitorId(request.headers), now)
  if (!limit.allowed) {
    const mins = minutesUntil(limit.resetAt, now)
    return fallback(
      `You have used all ${EXORCISE_LIMIT} AI Exorcises for this hour, so this spec bundle comes from the template. AI Exorcise is available again in ${mins} min.`,
    )
  }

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
3. tasks — Markdown checklist of concrete refactoring steps

Be specific to this file and brief: at most 180 words per section, 3–6 acceptance criteria, 4–8 tasks.`

  const google = createGoogleGenerativeAI({ apiKey })
  const controller = new AbortController()
  // The 8 s budget covers the whole request, including the file fetch above.
  const llmBudget = Math.max(MIN_LLM_MS, LLM_TIMEOUT_MS - (Date.now() - startedAt))
  const timer = setTimeout(() => controller.abort(), llmBudget)

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: ExorciseSchema,
      prompt,
      abortSignal: controller.signal,
      maxOutputTokens: 1600,
      // Thinking adds several seconds; a refactoring plan for one file does not need it.
      providerOptions: { google: { thinkingConfig: { thinkingBudget: 0 } } },
    })
    if (cacheKey) await cacheSpec(store, cacheKey, object)
    return Response.json({ ...object, source: 'gemini' as const })
  } catch {
    const note = controller.signal.aborted
      ? `Gemini did not answer within ${LLM_TIMEOUT_MS / 1000} s, so this spec bundle comes from the template.`
      : 'Gemini could not generate a spec bundle (error or rate limit), so this one comes from the template.'
    return fallback(note)
  } finally {
    clearTimeout(timer)
  }
}
