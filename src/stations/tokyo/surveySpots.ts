import type { SurveySpot } from '../../core/station.ts'

// 14 key 4K camera checkpoints covering Marunouchi red-brick exterior, North/South domes,
// North Free Passage, 1F/B1F concourses & landmarks, Yaesu GrandRoof, and 2F/3F elevated platforms.
export const surveySpots: readonly SurveySpot[] = [
  ['marunouchi-facade', -44, 0, 0, 0, 0, -0.04, 4.85],
  ['royal-portico', -35, 0, -10, -21, 0, -0.06, 4.2],
  ['marunouchi-north-dome', -14, 0, -113, -14, -104, -0.45, 3.4],
  ['marunouchi-south-dome', -14, 0, 115, -14, 104, -0.45, 3.4],
  ['north-free-passage', 18, 0, -116, 120, -116, -0.02, 3.8],
  ['marunouchi-central-gate', -10, 0, 0, 6, 0, -0.02, 3.6],
  ['central-passage-1f', 24, 0, 0, 96, 0, -0.03, 3.8],
  ['shinkansen-transfer-1f', 86, 0, 0, 118, 0, -0.03, 3.6],
  ['yaesu-grandroof', 206, 0, -10, 184, 0, -0.1, 4.2],
  ['b1-wheel-plaza', -26, -6, 68, -30.5, 77, -0.04, 3.4],
  ['b1-gransta-square-zero', 24, -6, -18, 48, -20, -0.02, 3.6],
  ['b1-silver-bell', 101, -6, 17, 110.5, 19, -0.04, 3.4],
  ['platform-1-2-chuo', 9.5, 10, 0, -14, -40, 0.04, 3.8],
  ['platform-14-15-shinkansen', 137, 6, 0, 137, -70, -0.03, 3.8],
]
