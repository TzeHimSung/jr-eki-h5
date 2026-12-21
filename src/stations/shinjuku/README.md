# 新宿站（Shinjuku Station）骨架目录

当前为未开放骨架（`src/stations/registry.ts` 中 `enabled: false`，不进入生产包）。

## 规划约定

- **离线实景素材目录**：独立私有子模块 `references/shinjuku/`（详见 [实景素材子模块](../../../docs/development.md#实景素材子模块)），启动实景建模前先按商业体分区收集并归档楼层图、图纸与实景照片，确保全队口径一致、严禁把第三方图片直接放入 `public/`。
- **静态资源目录**：`public/stations/shinjuku/`（`backdrop.jpg`、`station.nav`、`public.nav`、`street.json`、`walkways.json`、`city.json`、`far.json`、`city/*.jpg`）。
- **轨道与运营方**：JR 东日本（山手线、埼京线、湘南新宿线、中央快速线、中央·总武各站停车、成田特快等 1–16 番线）、小田急电铁、京王电铁（含京王新线）、东京 Metro 丸之内线、都营新宿线、都营大江户线（新宿站 / 新宿西口站）。站台广播沿用东日本 `番線` 口径（见 `manifest.ts`）。
- **推荐子目录拆分**：
  - `station/` — 东西自由通路、南北剪票大厅、南口/新南口跨线大厅、Busta 新宿衔接层
  - `rail/` — JR 1–16 番线及各私铁、地铁站台与编组
  - `lifts/` — 统一在 `lifts/index.ts` 汇总全站电梯
  - `districts/east/` — 东口站前广场、LUMINE EST、新宿通 / 歌舞伎町方向
  - `districts/west/` — 西口站前广场、小田急 / 京王百货侧、西新宿高楼群连廊
  - `districts/south/` — 甲州街道、NEWoMan、Busta 新宿、高岛屋时代广场连廊
  - `districts/underground/` — Metro Promenade、西口地下广场、新宿 Subnade
  - `city/` — 街区轮廓与交通配置
  - `signage/` — 站牌、多运营方换乘导视与发车屏
  - `generated/` — `npm run bake -- --station shinjuku` 派生 JSON

## 接入步骤

1. 在 `public/stations/shinjuku/` 准备街区与背景资源。
2. 补齐 `layout.ts`、`places.ts`、`world.ts`、`scene.ts` 及 `tools.ts` 的烘焙与离线构建逻辑。
3. 运行 `npm run bake -- --station shinjuku`、`npm run routes -- --station shinjuku`、`npm run grid -- --station shinjuku`、`npm run sightlines -- --station shinjuku`。
4. 在 `src/stations/registry.ts` 中将 `shinjuku` 切换为 `enabled: true` 并接入 `load: () => import('./shinjuku/index.ts')`。
