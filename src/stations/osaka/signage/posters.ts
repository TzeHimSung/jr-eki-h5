import { billboard } from '../../../core/art.ts'
export const posters: ReturnType<typeof billboard>[] = []
export function preparePosters() {
  posters.push(
    billboard('時空の広場', 'OSAKA STATION CITY   5F', '#142e50', '#ffefd4', 0),
    billboard('京都', 'JR   /   KYOTO LINE', '#f2ecda', '#16364b', 1),
    billboard('風の広場', 'NORTH GATE   /   11F', '#c24c34', '#ffe3bb', 2),
    billboard('大阪駅', 'OSAKA STATION', '#154338', '#ffcf84', 0),
    billboard('うめきた公園', 'UMEKITA PARK', '#e9eca9', '#176a55', 2),
  )
}
