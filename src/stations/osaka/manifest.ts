import { defaultStationAssets, type StationManifest } from '../../core/station.ts'

export const osakaManifest: StationManifest = {
  id: 'osaka',
  name: { 'zh-CN': '大阪站', en: 'Osaka Station' },
  japanese: '大阪駅',
  region: { 'zh-CN': '大阪 · 梅田', en: 'Osaka · Umeda' },
  mapTitle: { 'zh-CN': '梅田地图', en: 'Umeda Map' },
  home: { 'zh-CN': '北广场', en: 'North Plaza' },
  assets: defaultStationAssets('osaka', {
    streets: true,
    walkways: true,
    city: true,
    backdrop: true,
  }),
  audio: {
    announcement: '大阪駅へようこそ。お足もとにご注意ください。',
    platformAnnouncement: (platform, line) =>
      `${platform}番のりば、${line}方面です。お足もとにご注意ください。`,
    chimeNotes: [659.26, 493.88, 554.37, 830.61, 740, 659.26],
    hubProximity: (p) => Math.max(0, 1 - Math.hypot(p.x * 0.45, p.z) / 93),
  },
  backdrop: {
    image: './stations/osaka/backdrop.jpg',
    label: { 'zh-CN': '大阪站 · 时空广场', en: 'Osaka Station · Time and Space Plaza' },
    level: '5F',
  },
}
