import { rankingBooks } from './books'

export async function getRanking(range: 'week' | 'all' = 'week', page = 1, pageSize = 20) {
  return rankingBooks({ range, page, pageSize })
}
