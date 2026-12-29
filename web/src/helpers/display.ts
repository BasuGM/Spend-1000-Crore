import { START_INR } from '../data/products.ts'
import { money } from './report.ts'

/** Display only. Use remaining(game) === 0 to decide victory. */
export function progressLabel(spent: number): string {
  if (!Number.isSafeInteger(spent) || spent < 0 || spent > START_INR)
    throw new RangeError('Expected spent rupees inside the starting budget')
  if (spent === 0) return '0%'
  if (spent === START_INR) return '100%'
  const hundredths = Math.round(spent * 10000 / START_INR)
  if (hundredths === 0) return '<0.01%'
  if (hundredths === 10000) return '>99.99%'
  return (hundredths / 100).toFixed(2) + '%'
}

export function balanceFeedback(before: number, after: number) {
  for (const n of [before, after]) {
    if (!Number.isSafeInteger(n) || n < 0 || n > START_INR)
      throw new RangeError('Invalid balance')
  }
  const change = after - before
  return {
    balance: money(after),
    delta: change === 0 ? '' : (change < 0 ? '−' : '+') + money(Math.abs(change)),
    spent: progressLabel(START_INR - after),
    complete: after === 0,
  }
}
