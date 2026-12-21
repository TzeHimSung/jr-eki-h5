# 东京站（Tokyo Station）骨架目录

当前为未开放骨架（`src/stations/registry.ts` 中 `enabled: false`，不进入生产包）。

## 规划约定

- **离线实景素材目录**：独立私有子模块 `references/tokyo/`（详见 [实景素材子模块](../../../docs/development.md#实景素材子模块)），启动实景建模前先按商业体分区收集并归档楼层图、图纸与实景照片，确保全队口径一致、严禁把第三方图片直接放入 `public/`。
- **静态资源目录**：`public/stations/tokyo/`（`backdrop.jpg`、`station.nav`、`public.nav`、`street.json`、`walkways.json`、`city.json`、`far.json`、`city/*.jpg`）。
- **轨道与运营方**：JR 东日本（山手线、京滨东北线、中央快速线、东海道线、上野东京线、横须贺·总武快速线地下、京叶线深层地下、东北/上越/北陆新干线）、JR 东海（东海道新干线）、东京 Metro 丸之内线。站台广播沿用东日本 `番線` 口径（见 `manifest.ts`）。
- **推荐子目录拆分**：
  - `station/` — 丸之内南北穹顶、中央通路、北自由通路、新干线换乘口、Gransta 站内商业
  - `rail/` — 地上 1–10 番线、新干线 14–23 番线、总武地下 1–4 番线、京叶地下 1–4 番线
  - `lifts/` — 统一在 `lifts/index.ts` 汇总全站电梯
  - `districts/marunouchi/` — 丸之内站前广场、KITTE 丸之内、丸大厦、新丸大厦、OAZO
  - `districts/yaesu/` — 八重洲 GrandRoof、大丸东京、东京中城八重洲、东京站一番街
  - `districts/underground/` — 八重洲地下街、丸之内地下自由通路、行幸地下通路
  - `city/` — 街区轮廓与交通配置
  - `signage/` — 站牌、换乘指引与列车发车屏
  - `generated/` — `npm run bake -- --station tokyo` 派生 JSON

## 接入步骤

1. 在 `public/stations/tokyo/` 准备街区与背景资源。
2. 补齐 `layout.ts`、`places.ts`、`world.ts`、`scene.ts` 及 `tools.ts` 的烘焙与离线构建逻辑。
3. 运行 `npm run bake -- --station tokyo`、`npm run routes -- --station tokyo`、`npm run grid -- --station tokyo`、`npm run sightlines -- --station tokyo`。
4. 在 `src/stations/registry.ts` 中将 `tokyo` 切换为 `enabled: true` 并接入 `load: () => import('./tokyo/index.ts')`。
