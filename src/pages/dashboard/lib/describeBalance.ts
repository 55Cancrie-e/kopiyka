/** The sentences `describeBalance` picks from, in one language. */
export interface BalanceTexts {
  nothing: string
  noIncome: string
  over: (percent: number) => string
  share: (percent: number) => string
}

/** One sentence comparing what was spent with what came in. */
export function describeBalance(income: number, expense: number, text: BalanceTexts): string {
  if (income === 0 && expense === 0) return text.nothing
  if (income === 0) return text.noIncome
  const share = Math.round((expense / income) * 100)
  if (share > 100) return text.over(share - 100)
  return text.share(share)
}
