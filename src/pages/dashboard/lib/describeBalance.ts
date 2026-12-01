/** One sentence comparing what was spent with what came in. */
export function describeBalance(income: number, expense: number): string {
  if (income === 0 && expense === 0) return 'Nothing recorded yet.'
  if (income === 0) return 'No income recorded this month.'
  const share = Math.round((expense / income) * 100)
  if (share > 100) return `You spent ${share - 100}% more than came in.`
  return `You spent ${share}% of what came in.`
}
