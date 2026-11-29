import type { HauntingGrade } from '@/types'

export const GRADES: Record<HauntingGrade, { label: string; className: string }> = {
  sanctified: { label: 'Sanctified', className: 'text-violet-400' },
  restless: { label: 'Restless', className: 'text-tomb' },
  haunted: { label: 'Haunted', className: 'text-cursed' },
  cursed: { label: 'Cursed', className: 'text-red-400' },
}
