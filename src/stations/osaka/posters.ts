import { billboard } from '../../core/art.ts'
export const posters: ReturnType<typeof billboard>[] = []
export function preparePosters() {
  posters.push(
    billboard('梅田の夜', 'NIGHT WALK   /   OSAKA', '#142e50', '#ffefd4', 0),
    billboard('旅に出よう。', 'OSAKA   →   KYOTO', '#f2ecda', '#16364b', 1),
    billboard('花と暮らす', 'BLOOM   AT   UMEDA', '#c24c34', '#ffe3bb', 2),
    billboard('珈琲日和', 'COFFEE   &   ROASTERS', '#154338', '#ffcf84', 0),
    billboard('うめきた', 'GARDEN   MARKET', '#e9eca9', '#176a55', 2),
  )
}
