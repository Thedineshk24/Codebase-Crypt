'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseGitHubUrl } from '@/lib/github-url'

export function SummonForm() {
  const router = useRouter()
  const [value, setValue] = useState('')
  const parsed = parseGitHubUrl(value)
  const showHint = value.trim() !== '' && !parsed

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!parsed) return
    router.push(`/crypt/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`)
  }

  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-xl rounded-xl border border-candle/20 bg-stone/70 p-4 surface-highlight sm:p-5"
      noValidate
    >
      <label htmlFor="repo-url" className="mb-2 block text-left text-sm font-medium text-ash">
        GitHub repository
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          id="repo-url"
          name="repo-url"
          className="font-mono"
          placeholder="https://github.com/owner/repo"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={showHint}
          aria-describedby="repo-url-hint"
        />
        <Button type="submit" size="lg" disabled={!parsed} className="pumpkin-glow-sm shrink-0">
          Summon Crypt
        </Button>
      </div>
      <p id="repo-url-hint" role="status" className="mt-2 min-h-5 text-left text-sm text-ember">
        {showHint ? 'Enter a GitHub URL like https://github.com/owner/repo, or owner/repo.' : ''}
      </p>
    </form>
  )
}
