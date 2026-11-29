import type { HauntingGrade } from '@/types'

export const GRADES: Record<HauntingGrade, { label: string; className: string }> = {
  sanctified: { label: 'Sanctified', className: 'text-ash' },
  restless: { label: 'Restless', className: 'text-moss' },
  haunted: { label: 'Haunted', className: 'text-candle' },
  cursed: { label: 'Cursed', className: 'text-ember' },
}
