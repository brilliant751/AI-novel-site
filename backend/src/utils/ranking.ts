export type RankingRange = 'week' | 'all'

export function recentBoost(publishedAt: Date | null): number {
  if (!publishedAt) return 0
  const isRecent = Date.now() - publishedAt.getTime() <= 7 * 24 * 60 * 60 * 1000
  return isRecent ? 20 : 0
}

export function calculateScore(input: {
  viewCount: number
  favoriteCount: number
  publishedAt: Date | null
}): number {
  return input.viewCount * 1 + input.favoriteCount * 5 + recentBoost(input.publishedAt)
}

export function parseRankingRange(value: string | undefined): RankingRange {
  return value === 'week' ? 'week' : 'all'
}

export function getRangeStart(range: RankingRange): Date | null {
  if (range !== 'week') return null
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
}
