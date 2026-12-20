import { defaultStationAssets, type StationManifest } from '../../core/station.ts'

export const tokyoManifest: StationManifest = {
  id: 'tokyo',
  name: { 'zh-CN': '东京站', en: 'Tokyo Station' },
  japanese: '東京駅',
  region: { 'zh-CN': '东京 · 丸之内 / 八重洲', en: 'Tokyo · Marunouchi / Yaesu' },
  mapTitle: { 'zh-CN': '东京站周边地图', en: 'Tokyo Station Map' },
  home: { 'zh-CN': '丸之内中央口', en: 'Marunouchi Central Exit' },
  assets: defaultStationAssets('tokyo', {
    streets: true,
    walkways: true,
    city: true,
    backdrop: true,
  }),
  audio: {
    announcement: '東京駅へようこそ。お足もとにご注意ください。',
    platformAnnouncement: (platform, line) =>
      `${platform}番線、${line}方面です。お足もとにご注意ください。`,
    chimeNotes: [659.26, 523.25, 587.33, 783.99, 659.26],
    hubProximity: (p) => Math.max(0, 1 - Math.hypot(p.x * 0.45, p.z) / 100),
  },
}
