import { defaultStationAssets, type StationManifest } from '../../core/station.ts'

export const tokyoManifest: StationManifest = {
  id: 'tokyo',
  name: { 'zh-CN': '东京站', en: 'Tokyo Station' },
  japanese: '東京駅',
  region: { 'zh-CN': '东京 · 丸之内 / 八重洲', en: 'Tokyo · Marunouchi / Yaesu' },
  mapTitle: { 'zh-CN': '东京站周边地图', en: 'Tokyo Station Map' },
  home: { 'zh-CN': '丸之内站前广场', en: 'Marunouchi Station Plaza' },
  assets: defaultStationAssets('tokyo', {
    backdrop: true,
  }),
  audio: {
    announcement: '東京駅へようこそ。お足もとにご注意ください。',
    platformAnnouncement: (platform, line) =>
      `${platform}番線、${line}方面です。お足もとにご注意ください。`,
    chimeNotes: [659.26, 523.25, 587.33, 783.99, 659.26],
    hubProximity: (p) => Math.max(0, 1 - Math.hypot((p.x - 60) * 0.45, p.z) / 140),
  },
  backdrop: {
    image: './stations/tokyo/backdrop.jpg',
    label: { 'zh-CN': '东京站 · 丸之内红砖站舍', en: 'Tokyo Station · Marunouchi Building' },
    level: '1F',
  },
}
