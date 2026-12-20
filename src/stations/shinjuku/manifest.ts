import { defaultStationAssets, type StationManifest } from '../../core/station.ts'

export const shinjukuManifest: StationManifest = {
  id: 'shinjuku',
  name: { 'zh-CN': '新宿站', en: 'Shinjuku Station' },
  japanese: '新宿駅',
  region: { 'zh-CN': '东京 · 新宿', en: 'Tokyo · Shinjuku' },
  mapTitle: { 'zh-CN': '新宿站周边地图', en: 'Shinjuku Station Map' },
  home: { 'zh-CN': '东西自由通路', en: 'East-West Free Passage' },
  assets: defaultStationAssets('shinjuku', {
    streets: true,
    walkways: true,
    city: true,
    backdrop: true,
  }),
  audio: {
    announcement: '新宿駅へようこそ。お足もとにご注意ください。',
    platformAnnouncement: (platform, line) =>
      `${platform}番線、${line}方面です。お足もとにご注意ください。`,
    chimeNotes: [587.33, 659.26, 783.99, 880, 659.26],
    hubProximity: (p) => Math.max(0, 1 - Math.hypot(p.x * 0.45, p.z) / 110),
  },
}
