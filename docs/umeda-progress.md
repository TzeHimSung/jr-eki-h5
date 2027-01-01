# 大阪站与梅田漫游进度

[文档目录](README.md) · [现状总览](#分区与系统现状) · [接手顺序](#接手顺序) · [本轮改动](#本轮改动) · [本轮验证](#本轮验证) · [复现](#复现) · [实机画面](#实机画面) · [历次交付](#历次交付)

**2027-01-01 · 外围梅田五大商业体中高层与地下街深度补完（Phase 0 + Wave 1–5）、LUCUA 2F 北连廊实景重构与全 JR 大阪站/OSC 瑕疵清扫全部收官，按 2026-12-15 前后 18:18 JST 实景推进。** 完整打通阪神百货梅田本店（`B2F`、`3F–9F`、`11F`、`12F` 露天屋上广场与繁昌稻荷神社）、LINKS UMEDA / 友都八喜（`3F–8F`）与阪急龙仕柏酒店（RESPIRE `9F` 空中大堂、`Grigliato CUÓCA` 与 U 型露天日式空中庭园）、阪急百货梅田本店（`3F–8F`、`11F–13F` 四层挑空中庭与 `B2–13F` 15 停层电梯）、Whity Umeda 10 大街区与 DIAMOR 东翼 `61–69`（配 4 座真实 `B1↔1F` 公共电梯）、HEP FIVE（`B1–7F` 红鲸挑空中庭、7F `TAMLO` 与摩天轮乘车大厅及双联红顶玻璃梯）、HEP NAVIO / 阪急男士馆（`B1–5F`）、NU 茶屋町（`B1, 2F–6F`：3F Animate、4F Tower Vinyl 2025-02-07 迁入实位与 GiGO、6F Tower Records & Cafe）及 EST 2026-03 浅灰石灰岩立面与高架下 `EST FOODHALL`；同步实景修复 LUCUA 2F 北连廊及全 JR 大阪站与 OSC 吊顶、悬空台面、护栏与客流动线，并在 `environment.ts` 实装高层楼板按塔楼空间分簇烘光（将光图显存由 16.95M 像素压降至预算内）及 12 线程并行全矩阵路径验证。

| 当前口径 | 覆盖范围 |
| --- | --- |
| 地图与寻路 | 大阪与已建梅田共 **1,806 个地图目的地**（本轮净增 **292 个**），加 2F 中庭出生点共 **1,807 个寻路端点**。地点含店铺、设备、候车位和通道，不是店铺家数。 |
| 通行 | 8 个 JR 检票口、15 条番线、20 个导航层（支持 HERBIS、南门、KITTE、Grand Front / 洲际 `20F`、阪急 `12F/13F`、阪神 `12F` 独立楼内层标）、429 段步梯和扶梯（净增 **83 段**）、69 组可乘电梯（净增 **10 组**）、317 个候梯点（净增 **77 个**）。 |
| 座位与客流 | **3,070 个可操作座位**（本轮净增 **555 席**）、**1,097 名在岗职员**与 **7,770 名 18:18 晚高峰行人**。 |
| 资料与画面 | 大阪[实景资料库](development.md#实景素材子模块) **1,747 份**（676.03 MB，本轮新增归档 **204 份**高价值楼层图、图纸与实景照，0 错误）；大阪有 **[1,451 个 4K 巡检机位](../src/stations/osaka/surveySpots.ts)**（净增 **120 个**）。 |

## 本轮改动（2027-01-01 外围梅田 Wave 1–5 与全站瑕疵清扫）

- **Phase 0 · 跨梅田 16-bit Detour `navZones` 容量治理与离线资料扩容。** 细化 15 组死胡同商业塔楼与地下尽端的多边形位掩码（`0x0002`–`0x8000`），保持所有最坏跨梅田 A* 查询稳控 `< 45,000` 节点（远低于 `65535` uint16 上限），同时严守全 69 组电梯与 429 梯段零跨区割裂；扩展 `floorLabel(p)` 支持 `hankyuFloor` / `hanshinFloor`；向 `references/` 子模块新增归档 204 份阪神/LINKS/阪急/Whity/DIAMOR/HEP/NU/EST 实景资料并通过全库审计。
- **Wave 1 · 阪神百货梅田本店（`B2F`、`3F–9F`、`11F`、`12F` 露天屋上广场）。** 新建 [hanshinB2Layout.ts](../src/stations/osaka/districts/south/hanshinB2Layout.ts) / [hanshinB2Art.ts](../src/stations/osaka/districts/south/hanshinB2Art.ts)（`阪神バル横丁` 酒吧区与美食区）、[hanshinMidLayout.ts](../src/stations/osaka/districts/south/hanshinMidLayout.ts) / [hanshinMidArt.ts](../src/stations/osaka/districts/south/hanshinMidArt.ts)（`3F–7F` Wellness、女装、高尔夫、6F 梅田 LoFT & 芝麻街市集咖啡、7F 无印良品）、[hanshinUpperCore.ts](../src/stations/osaka/districts/south/hanshinUpperCore.ts) / [hanshinUpperLayout.ts](../src/stations/osaka/districts/south/hanshinUpperLayout.ts) / [hanshinUpperArt.ts](../src/stations/osaka/districts/south/hanshinUpperArt.ts)（`8F` 大催事场与画廊、`9F` 阪神大食堂环灯美食厅与名店街、`11F` 梅田南大厅空中联络厅与 `12F` 露天屋上广场及繁昌稻荷大明神神社），并扩展阪神中/东梯至 `B2F–12F`。
- **Wave 2 · LINKS UMEDA / 友都八喜（`3F–8F`）与阪急龙仕柏酒店（`9F`）。** 新建 [linksMidLayout.ts](../src/stations/osaka/districts/east/linksMidLayout.ts) / [linksMidArt.ts](../src/stations/osaka/districts/east/linksMidArt.ts)（`3F–5F` 友都八喜家电与 LINKS GU / Xebio / DAISO / Mollyfantasy）、[linksUpperCore.ts](../src/stations/osaka/districts/east/linksUpperCore.ts) / [linksUpperLayout.ts](../src/stations/osaka/districts/east/linksUpperLayout.ts) / [linksUpperArt.ts](../src/stations/osaka/districts/east/linksUpperArt.ts)（`6F` 石井体育与露营体验、`7F` NITORI 与钓具ブンブン、`8F` LINKS DINING、WeWork 与酒店联络口）及 [linksRespireLayout.ts](../src/stations/osaka/districts/east/linksRespireLayout.ts) / [linksRespireArt.ts](../src/stations/osaka/districts/east/linksRespireArt.ts)（`9F` 阪急龙仕柏酒店空中大堂、木柴窑烤餐厅 `Grigliato CUÓCA` 与 100% 露天 U 型日式空中庭园），新增 `respireExpressLift` 直通梯（`1F/2F/8F/9F`）并扩展 `linksLift` 至 `B1–8F`。
- **Wave 3 · 阪急百货梅田本店全层（`3F–8F`、`11F–13F`）与 15 停层电梯。** 新建 [hankyuMidCore.ts](../src/stations/osaka/districts/south/hankyuMidCore.ts)、[hankyuMidLowLayout.ts](../src/stations/osaka/districts/south/hankyuMidLowLayout.ts) / [hankyuMidLowArt.ts](../src/stations/osaka/districts/south/hankyuMidLowArt.ts)（`3F` Beyond World & MARNI CAFE、`4F` 鞋履长廊 & Bicerin、`5F` 国际名品 & BVLGARI IL CAFÉ）、[hankyuMidHighLayout.ts](../src/stations/osaka/districts/south/hankyuMidHighLayout.ts) / [hankyuMidHighArt.ts](../src/stations/osaka/districts/south/hankyuMidHighArt.ts)（`6F` 奢华腕表珠宝 & Alain Ducasse 巴黎沙龙、`7F` comfortQ & Meissen Café、`8F` `GREEN AGE` 杉木格栅中庭、LOEWE ReCraft & 当代艺术画廊）与 [hankyuTopLayout.ts](../src/stations/osaka/districts/south/hankyuTopLayout.ts) / [hankyuTopArt.ts](../src/stations/osaka/districts/south/hankyuTopArt.ts)（`11F` 祝祭广场四层挑空俯瞰廊与和服沙龙、`12F` 鼎泰丰/东洋亭餐厅街与中庭栏廊、`13F` 松木景观与屋上广场展望），并将 `hankyuDeptLift` 延展至完整 `B2–13F` 15 停层。
- **LUCUA 2F 北侧连廊实景重建与全 JR 大阪站 / OSC 瑕疵清扫。** 新建 [lucuaNorthDeckLayout.ts](../src/stations/osaka/districts/north/lucuaNorthDeckLayout.ts)，拆除 `lululemon` 东侧原失真宽大空地，按 MLIT PLATEAU / OSM 与 1:200 CAD 重建真实 `4.58 m` 净宽露天联络通路、服务凹室（Avatar Info / ChargeSPOT / AED / 楼层导览）、6 座花池、2 座长椅与 6 组背光橱窗；同步完成全 JR 大阪站与 OSC 专项扫描修复（#29 楼梯顶碰头、西口高架梁渗透、中央北挑空切口、14 处 M2 梯口收边、3F 东空廊转角、`halls.ts` `onRamp` 漏天修补、B1 樱桥/Y11/8 号口墙体、Grand Front 2F 12.39 m 悬空口收束与 1F 底板封补、KITTE 4F–6F 幕墙与 1F 北口底板、东连桥 SE 跌落防护、11F 风之广场银旗杆与 18 席、LUCUA 1100 2F 392 m² 南顶与 81 m 北橱窗、中庭 2F 南橡木底板、南门 2F/3F 底板封补与全站受损客流通道）。
- **Wave 4 · Whity Umeda 与 DIAMOR 大阪地下街深度补完 + 4 座真实 `B1↔1F` 公共电梯。** 新建 [whityDepthLayout.ts](../src/stations/osaka/districts/underground/whityDepthLayout.ts) / [whityDepthArt.ts](../src/stations/osaka/districts/underground/whityDepthArt.ts)（覆盖 Sunny Terrace 及开放式 HEP FIVE B1 连廊门洞、Petit Champs、North Mall 1/2、Center Mall、FARURU、mikke + Anker Store Select、South Mall 及泉之广场 1F 玻璃古铜地面雨棚）、[diamorDepthLayout.ts](../src/stations/osaka/districts/underground/diamorDepthLayout.ts) / [diamorDepthArt.ts](../src/stations/osaka/districts/underground/diamorDepthArt.ts)（东翼 `61–69` 含 Saint-Marc Café +R、ZETTERIA、钻石地下街交番与 2026-11 米兰洗手间，严格零旧名 FIORE/Valeria）及 [undergroundPublicLiftLayout.ts](../src/stations/osaka/lifts/undergroundPublicLiftLayout.ts) / [undergroundPublicLiftArt.ts](../src/stations/osaka/lifts/undergroundPublicLiftArt.ts)（实装泉之广场 `#7` 与 DIAMOR `EV-1 / EV-3 / EV-4`，严格排除非公开 `#22`）。
- **Wave 5 · HEP FIVE（`B1–7F`）、HEP NAVIO（`B1–5F`）、NU 茶屋町（`B1, 2F–6F`）、EST 2026（`1F`）与 3 座商业梯。** 新建 [hepFiveLayout.ts](../src/stations/osaka/districts/east/hepFiveLayout.ts) / [hepFiveArt.ts](../src/stations/osaka/districts/east/hepFiveArt.ts)（B1 无缝焊接 Whity Sunny Terrace、1F–6F 六层红鲸挑空中庭、7F `TAMLO` 白瓷砖阶梯看台/粉霓虹吧台/环形吊灯及 7F 摩天轮乘车大厅，隔全高安全玻璃近观 52 座红吊舱且不可穿入）、[hepNavioLayout.ts](../src/stations/osaka/districts/east/hepNavioLayout.ts) / [hepNavioArt.ts](../src/stations/osaka/districts/east/hepNavioArt.ts)（B1 对接 Whity NM1、1F–3F 竖灯条奢华中庭、3F Jimmy Choo Café、4F London Tea Room、5F GARAGE D.EDIT & Tax Refund）、[nuChayamachiLayout.ts](../src/stations/osaka/districts/east/nuChayamachiLayout.ts) / [nuChayamachiArt.ts](../src/stations/osaka/districts/east/nuChayamachiArt.ts)（抬升 PLATEAU `e62a7423` 至 `27.0 m`，3F 钴蓝 Animate、4F Tower Vinyl [2025-02-07 迁入实位] 与 GiGO、5F 石桥乐器/Murasaki、6F Tower Records 弧形橡木梁旗舰与 Cafe）、[estFoodhallLayout.ts](../src/stations/osaka/districts/east/estFoodhallLayout.ts) / [estFoodhallArt.ts](../src/stations/osaka/districts/east/estFoodhallArt.ts)（2026-03 浅灰石灰岩西立面与 `< 3.97 m` 高架下树形柱开放式档口 `EST FOODHALL`）及 [eastLandmarkLiftLayout.ts](../src/stations/osaka/lifts/eastLandmarkLiftLayout.ts) / [eastLandmarkLiftArt.ts](../src/stations/osaka/lifts/eastLandmarkLiftArt.ts)（HEP FIVE 双联红顶西侧观光玻璃梯 `1F–7F`、HEP NAVIO `B1–5F`、NU 茶屋町 `B1–6F`）。
- **显存与工程底座加固。** 在 [environment.ts](../src/stations/osaka/station/environment.ts) 为 `y >= 12` 独立高层塔楼按空间聚簇生成紧致楼板光图（零新增着色器，楼板光图总像素控制在 `< 12.58M` 预算内）；在 [navBake.mjs](../tools/lib/navBake.mjs) 增加 `polygon-clipping` 平衡二叉树确定性回退避免千级多边形并集退化；将 [walk.test.mjs](../tests/stations/osaka/walk.test.mjs) 与 [routes.mjs](../tools/routes.mjs) 升级为 12 线程 `worker_threads` 等价并行验证。

### 2027-01-01 终验收实测

- **构建、烘焙与资料审计。** Node.js 24，`npm run bake` 连续两次生成的 8 份派生文件（`envelopes/floors/midoCeiling/postBases/soffits/subgrade.json`、`public.nav`、`station.nav`）SHA-256 哈希 100% 一致（全站网 96,004 顶点 / 106,509 三角形，公共网 87,178 / 97,053）；`npm run build` 1.50s 通过，Layer 0 首包 `index-*.js` 为 `83.49 kB`（零 Three.js/WASM 泄露）；`refs.mjs audit --station osaka` 全库 **1,747 份（676.03 MB）0 错误**，零离线素材流入 `public/` 或 `dist/`。
- **全量测试、326 万条有向路径与净空镜头。** `npm test` 全仓库 **1,763 / 1,763 全部通过**（0 失败、0 跳过，含全部 5 个新建 Wave 1–5 回归套件及全两两 `walk.test.mjs`）；`npm run routes` 核对 **1,807 端点、3,263,442 条有向路线、2,435,076 个去重路径段、59,084,345 个细分行走子步与 9,828 乘梯边**，寻路失败、断层、闸机越权及 **1,221,563 个视觉包围体阻挡均为 0**；`npm run grid` 全 20 层、429 梯段与 33,676 实体轮廓 `obstructions: 0`；`npm run sightlines` 全 1,807 定点 / **160,305 视角（57,825 stopViews + 102,480 rideViews）`blocked/hits/missed` 均为 0**；`coplanar.mjs` 在 **427,012 个实例**中严守 **`largeDifferent: 7`**（全 5 波零新增共面重叠）。
- **双后端、双浏览器 4K、逐波审图与无 `?test=1` 真实玩家实走。** `presentation.mjs --require-webgpu`（FSR 3.1，`webgpu.memoryBytes = 165.0 MiB`、4K `363.9 MiB < 896 MiB`、`reactiveTracked: 2379`、`reactiveDraws: 325`、`vectors.dropped: 0`）与 `--no-webgpu`（WebGL 2）双后端均 PASS；最新构建 `npm run check`（`3840 × 2160`）在 Chrome 与 Edge 双端 PASS（`153` 着色器程序 / `160` 驻留零膨胀，两端各 6 次进退站 `workers: 0, canvases: 0, retained: 0, playing: false`，断网重试恢复 PASS）；Wave 1–5 + LUCUA 2F + 全站瑕疵清扫合计完成 **120+ 处 4K `npm run survey` 两轮独立逐像素审图**（含 Wave 5 终版 28/28、Wave 4 20/20、Wave 3 + 专项审计 35/35、Wave 2 19/19、Wave 1 18/18）；并完成无 `?test=1` 真实玩家入口闭环实走（选站双语切换 → 2F 中庭默认步行 → `Shift` 单按走跑与失焦保持 → 三语搜索新区域 → 按键沿 2F→1F 扶梯直达「晓之广场」触发到达提示 → 暂停切画质与返回选站 → 二次进站步行重置，0 控制台/页面/外站请求错误）。

---

**2026-12-31 · JR 大阪站极致细节补完（Wave 1–6）与 1F 周边全线收尾，按 2026-12-15 前后 18:18 实景推进。** 在不触碰核心渲染管线的前提下，补齐站内瑕疵与 1F 四面周边（高速巴士 1–10 番、市营巴士转盘/9–11 番、南门广场与格兰维亚弧形雨棚、樱桥出租车前院、西口与 KITTE 北立面 15 组橱窗、全 3 处悬空连桥落地），并完成全站 9 材质 PBR 材质库扩容、8 分区光照与 HDR IBL、地标/346 梯段/全景与 JR 电梯精雕、全站机具家具与微建筑抗震吊架，以及 15 款 JR 西日本列车/复式接触网陶瓷绝缘子/道床/站台全长设备堆料。

| 2026-12-31 历史口径 | 覆盖范围 |
| --- | --- |
| 地图与寻路 | 大阪与已建梅田共 **1,514 个地图目的地**，加中庭出生点共 **1,515 个寻路端点**。地点含店铺、设备、候车位和通道，不是店铺家数。 |
| 通行 | 8 个 JR 检票口、15 条番线、20 个导航层、346 段步梯和扶梯、59 组可乘电梯、240 个候梯点。 |
| 座位 | **2,515 个可操作位置**（本轮净增 **228 席**：JR 高速巴士候车区、市营巴士 1–11 番、南门/樱桥出租车/西南廊、西口广场与 INOGATE 北侧）。 |
| 资料与画面 | 大阪[实景资料库](development.md#实景素材子模块) **1,543 份**（本轮补采归档 10 张 1F 周边实景照，0 错误）；大阪有 **[1,331 个巡检机位](../src/stations/osaka/surveySpots.ts)**。 |

## 本轮改动（2026-12-31 细节补完与 1F 周边）

- **Wave 1 · 站内瑕疵与 1F 四面周边收尾。** 修复 `THE FOUNTAIN BOY` 重影并定位于 INOGATE 1F 实位，拆除 `x = -232` 蓝玻璃死墙改开放高架柱廊，补齐 3 处吊顶盲区、4 面北厅导视、5 段裸票墙与 LUCUA 东馆北幕墙，落地全部 3 处 2F 悬空连桥支座；新建 [perimeter1fLayout.ts](../src/stations/osaka/station/perimeter1fLayout.ts) / [perimeter1fArt.ts](../src/stations/osaka/station/perimeter1fArt.ts)、[forecourtGarden.ts](../src/stations/osaka/city/forecourtGarden.ts)、[southPerimeterArt.ts](../src/stations/osaka/station/southPerimeterArt.ts)、[westPerimeterArt.ts](../src/stations/osaka/station/westPerimeterArt.ts) 及巴士导览牌，完整补齐 JR 高速巴士 1–10 番、北侧 228 m 交番步道与西北广场、市营巴士绿岛与 9–11 番、南门 127 m 广场与格兰维亚弧形背光雨棚、樱桥出租车前院及 KITTE 1F 北立面 15 组亮灯橱窗。
- **Wave 2 · 全站 PBR 材质库扩容与显存瘦身。** 校准共享 `solid` / `steel` 粗糙度并提取统一世界坐标 UV 挂载 `applyInstancedWorldUv`；新建 9 材质 [jrPbrPalette.ts](../src/stations/osaka/station/jrPbrPalette.ts)（含 mipmap 约 9 MiB），将中庭橡木穹顶、3F/5F 金属肋板、大屋顶 17 榀桁架、1F 大理石柱与花岗岩柱基、时空广场真草坪（零绿自发光）、全站盲道与机具外壳迁移至 PBR；升级地砖着色器与 [floorOverlay.ts](../src/stations/osaka/station/floorOverlay.ts) 并统一玻璃反射契约；将 `retail-print` 图集由 `2048×8192` 缩减为 `2048×4096`（省约 42.7 MiB），`m2AmenitiesArt.ts` 贴图材质由 129 合并为 6 组单次进站作用域世界 UV 材质。
- **Wave 3 · 8 分区光源、HDR IBL 与光学灯具。** 新建 [lightingZones.ts](../src/stations/osaka/station/lightingZones.ts) 实装 8 分区平滑阻尼光色（修复 5F 时空广场与 1F 南门色温、收紧 M2/樱桥顶灯高度、梅北 B1/B2 切换未来感冷银青白与低雾度）、4 盏局部灯 + 2 盏地标点光源池及 `512×256 HalfFloatType` 程序 HDR 环境贴图；新建 [jrOptics.ts](../src/stations/osaka/station/jrOptics.ts) 为中央灯槽、西口同心环、梅北灯岛、大屋顶投光与时空星幕提供干净 HDR 泛光，压低非发光石材与香槟饰板常亮自发光。
- **Wave 4 · 地标、扶梯护栏与电梯精雕。** 引入共享 16 边形圆杆 `rod16` 与奇数对称分段点支式玻璃护栏；细化大屋顶铸钢球节点、天窗横梃、U 型天沟、南侧巨柱支座与镂空检修步道；新建 [fasciaLetters.ts](../src/stations/osaka/station/fasciaLetters.ts) 立体背光商场字标并精修五座广场时钟；全面升级 346 梯段 / 420 条扶梯（带槽金属踏板/楼梯防滑条、半圆橡胶扶手回转端头、防夹护板、急停盒、梳齿板、裙板毛刷与双高度盲文扶手）；新建 [liftLandingArt.ts](../src/stations/osaka/lifts/liftLandingArt.ts) 精雕中庭 2F–11F 全景梯罩/井道导轨配重、JR 轿厢镜/扶手/双操作盘及全站厅门门套与到站灯。
- **Wave 5 · 机具家具、自动门与全站微建筑语汇。** 新建 [jrEquipmentKit.ts](../src/stations/osaka/station/jrEquipmentKit.ts) 精修精算机、3 位数编号 IC 寄存柜（`001–100`）、JR 西日本透明三分类回收箱、木格栅长椅（含 LABO 无靠背长椅）与立体饮料机；升级闸机红外传感器/余额屏/无障碍双读卡、人工柜台递送盘与独立轮换叫号屏（`204 / 207 / 211`）、自动门毛刷密封条/凹槽导轨/地垫/触控开关（内嵌商铺门以 `inset` 严守铺面边界）；新建 [microDetails.ts](../src/stations/osaka/station/microDetails.ts) 布置绿光 `誘導灯`、喷淋头、天花检修口、玻璃防烟垂壁、柱角不锈钢护板、楼板伸缩缝与排水格栅，并为全站吊挂导向牌补齐法兰底座与 45° 双抗震斜撑。
- **Wave 6 · 15 款列车、轨行区架线与站台全长设备。** 为 223/225/321/323/287/289/683 系补齐 3D `先頭車間転落防止幌`、281/HOT7000 专属流线型车头、顶灯与方向联动头尾灯光晕、PBR 车身、车钩/电气连接器/V 型排障器、转向架弹簧与折叠风挡，并为近景车厢加入 WEST VISION 双 17 寸门头屏、磨砂袖仕切、中吊广告与优先座黄扶杆（保持远景 `distantCars` 轻量单次绘制）；升级高架梯形碎石道床、护轨、电缆槽、ATS-P 地上子与站台下避险凹槽，全站架线统一复用 `LatheGeometry` 陶瓷绝缘子并补齐复链形辅助承力索/馈电线/配重张力器与 22 座出发信号机遮光筒/进路表示器；补齐 1–11 番东西延展区 PA 广播、球形 CCTV、柱面紧急停止按钮、4 屏车长 ITV、落地排水管、立体站台缘橡胶梳齿、5/8 番圆柱绳门张力接头及梅北 21 番全高屏蔽门紧急门锁与抗震斜撑发车牌。

### 2026-12-31 终验收实测

- **构建与烘焙。** Node.js 24，`npm run bake` 连续两次生成的 8 份派生文件（`envelopes/floors/midoCeiling/postBases/soffits/subgrade.json`、`public.nav`、`station.nav`）SHA-256 哈希完全一致（全站网 84,810 顶点 / 92,471 三角形，公共网 75,984 / 83,015）；`npm run build` 1.55s 通过，受保护核心渲染管线零改动，Layer 0 零泄露。
- **测试、导航与镜头。** 全仓库 282 组非矩阵测试 **1,722 / 1,722 全部通过**，全站两两路径矩阵 `walk.test.mjs` 通过，补充纯尽端 `0x0400` 隔离（NU 茶屋町与 HEP FIVE 1F）后 `nomoka → gfoNorth6fUmekitaFloor` 回到 `< 45,000` Detour A* 门槛内且 9,084 条双向路径 0 失败；`npm run grid` 全 20 层、346 段梯道、30,120 实体轮廓与 **1,153,608 个视觉包围体 `obstructions: 0`**；`npm run sightlines` 全 1,515 定点 / **132,673 视角 `blocked/hits/missed` 均为 0**；`coplanar.mjs` 在 408,204 个实例中将 `largeDifferent` 从 52 降至 **7**。
- **双后端、双浏览器 4K 与真实入口实走。** `presentation.mjs --require-webgpu`（FSR 3.1 8-Pass、`reactiveTracked: 1927`、`reactiveDraws: 308`）与 `--no-webgpu`（WebGL 2）均通过；最新构建 `npm run check` 在 Chrome 与 Edge 均通过（14 组 4K 2160p 机位稳健 50–60 FPS、144 驻留着色器程序无膨胀、两端各 6 次进出站 `workers: 0, canvases: 0, retained: 0`）；累计完成 60+ 处 4K `npm run survey` 逐像素审图，并执行无 `?test=1` 真实玩家入口闭环实走（选站双语切换 → 2F 中庭默认步行 → 单按 `Shift` 切换奔跑 → 地图搜索「晓之广场」并按键沿 2F→1F 下行扶梯抵达触发到达提示 → 暂停返回选站 → 二次进站步行重置，0 控制台/页面/外站请求错误）。

---

**2026-12-30 · JR 大阪站本体收尾，按 2026-12-15 前后 18:18 的公开旅客范围建设。** 本轮覆盖此前列出的 7A 余项、7B 本馆、7C 两条商街、7D 分散网点、阶段 8 设备联动及阶段 9 实走与画面复核。商店建到顾客区或临柜，站务、作业、诊疗和私密空间止于可验证的对客边界。不把模拟站房等同于逐毫米测绘、实时设施状态，或整个梅田商圈的逐铺竣工。

| 2026-12-30 历史口径 | 覆盖范围 |
| --- | --- |
| 地图与寻路 | 大阪与已建梅田共 **1,512 个地图目的地**，保留原 1,145 个 ID，净增 367 个。936 个地点有明确到达范围。加中庭出生点共 **1,513 个寻路端点**。地点含店铺、设备、候车位和通道，不是店铺家数。 |
| 通行 | 8 个 JR 检票口、15 条番线、20 个导航层、346 段步梯和扶梯、59 组可乘电梯、240 个候梯点。南门折角楼梯的平台不另算地图楼层。 |
| 座位 | **2,287 个可操作位置**，原 1,392 个座位 ID 均保留。新增 895 个：本馆及樱桥 215、CROST 与 UMEST 306、M2 82、3F 咖啡店与长椅 98、5F 露台及广场 178、启程广场 8、1F 高速巴士候车室 8。 |
| 资料与画面 | 大阪[实景资料库](development.md#实景素材子模块) 1,533 份；JR 单元 558 份（85 张地图、51 份图纸及资料、422 张照片），比上次增 44；子模块提交 `2e35952`。大阪有 [1,309 个巡检机位](../src/stations/osaka/surveySpots.ts)。 |

## 2026-12-30 改动存档

- **玻璃与通路。** [站房入口](../src/stations/osaka/station/stationEntrances.ts)接入 37 处自动玻璃门，兼顾叠门收纳、上亮和 13 处跨短桥门洞侧面。中庭两翼与西北回角、连络桥、3F 西侧空廊北缘、南门 3L 梯井两侧、票墙高窗、ikari 门头、值班亭和售柜分别核对。玻璃在正反面和斜视时呈现边缘、光带与反射，保留透视。取餐开口、露天接续、轨道空隙和无门站台不封死。
- **中央通道。** 1F [晓之广场](../src/stations/osaka/station/akatsukiLayout.ts)补北侧三组感应门、高窗、灯箱与 11 × 3 m 静音横屏。往南到[启程广场](../src/stations/osaka/station/tabidachiLayout.ts)，可看玻璃内的发车钟、坐石凳，从北陆冬旅双面展板两侧绕行。撤除旧版重复的地下梯井，保留钟背后的 CROST 67 号梯。南端按实拍设置三组常开双扇玻璃门。
- **南门换层。** [西侧 73 号扶梯](../src/stations/osaka/station/southPlazaLayout.ts)连接 B1 与 1F，在广场换 61 号去 2F；东侧 62 号直达二层，不在 1F 开口。补 59、60、63 号步梯、70 和 71 号横梯及 72 和 74 号折角梯。公共电梯候梯厅移到广场西侧，保留三层停靠；大丸东侧扶梯回到店内。位置取舍见[实景依据](reference/station.md#南门广场与地下通道)。
- **容易看错的地方。** 补上中庭扶梯井、风向之庭、钟琴广场、南门步梯外缘玻璃，修复 551、A-1、R22 等展柜商品被柜体遮住的问题。中庭电梯 3F 和 5F 出轿正对墙面，增加右转导向牌，不另开门。核对两侧梯口、梅北番线及西口、樱桥和本馆的双向导视。
- **检索和到达。** 本馆、CROST、UMEST 的馆名与编号优先选中相应公共入口或商户，保留闸内售窗。主图层和楼内层名不一致时分别显示。避免隔墙到达、对面寄存柜提前报到、精算机和站务窗混认；梅北长椅和工作舱在到达时即可入座。
- **7A，1F 旅客服务。** 补御堂筋闸内外护理设施、铁路警察窗口、巴士侧和酒店侧柜组、银行与自提设备。中央共用部 ATM 从遮挡它的柱面中露出，背面仍为导视。南门广场祈祷室还原门牌、磨砂门与石子屋面；17:30 截止登记、18:00 关闭，18:18 不进室内。
- **7B，EKI MARCHÉ 大阪。** [本馆](../src/stations/osaka/districts/station/ekiMarcheLayout.ts)复核 50 个图上单元，其中 49 个具名营业点、25 个堂食单元，另有广场临售。F11 不虚构商户。六个公共门、BIO-RAL 两条走廊、G02、问讯台、西北服务廊分别可达。保留停用的多功能厕门，撤去已停止服务的冷藏寄存柜。樱桥闸内旧甜品柜只保留兼容 ID，改为候车导览；两侧站务窗不能互穿。
- **7C，CROST 与 UMEST。** [CROST](../src/stations/osaka/districts/underground/crostLayout.ts)覆盖 1–15 号，区分诊所前厅、QB 等候区、商店、ATM、收银和堂食。13–15 号分别 53、40、144 席。[UMEST](../src/stations/osaka/station/westGateArcadeLayout.ts)覆盖 101–103、201–205；101/102 有闸内外独立服务面，转到另一侧必须过检票机。201 从 B 出口旁南门进入，东面固定玻璃。高架下座位是缩排，不能用来推算实店规模。
- **7D，夹层与 11 番。** [M2 横廊](../src/stations/osaka/station/jrCrossingLayout.ts)有双门便利店、しおつる两侧短阶及 27 个座位、面包店和临柜；3 号 12 月 16 日才开业。御堂筋 QB 与 CROST 分店独立，另补 Q/S/U/V/X 柜、候车、饮料机和卫生间前室。11 番 Heart-in 可入店，旅弁当止于三层玻璃柜台。补齐中央厅看向 M2 梯底的斜吊顶与收边，30/31 梯口共用导向牌不再被横梁截字。
- **7D，连络桥和时空广场。** 3F 仅有一间闸外和一间闸内 Heart-in。闸内 iicot 留进入陈列架间的通道，首饰柜内外都有商品；DELI CAFE Express 有 22 席和临轨窗。登记柜、J/W 柜、银行、无障碍卫生间及长椅各自定位。[5F 露台](../src/stations/osaka/station/tokiPlazaLayout.ts)有冬季暖桌、普通方桌和西栏座共 80 席，南侧活动三角钢琴可在琴凳坐下，不播放乐曲。
- **梅北地上出口。** [1 号与 2 号](../src/stations/osaka/station/umekitaExits.ts)从公共厅分别上到地面。右前方 1 号保留步梯与双向扶梯，左转 2 号另设步梯，直行地下通道仍通往 Grand Green。两端有编号、导视和玻璃围护。上口按现有步道净宽拟合，不把商场扶梯挪作车站出口。
- **阶段 8，电子设备与导视。** [215 个旅客设备屏面](../src/stations/osaka/station/serviceScreens.ts)按用途和时段共用 31 张画布，近处更新，离站回收。中央、闸旁、梅北 Plus 和问讯处不共用开放时间。梅北 21–24 番可变屏读取列车时刻表，卫生间屏与各门灯共用模拟状态。静态梯口牌改用[线路方向](../src/stations/osaka/signage/platformDirections.ts)，45 个牌面不再把首班列车终点当固定方向。另校正连络桥、南楼与地下返站指示。
- **阶段 8，JR WEST LABO。** B1 闸内 14 × 3.3 m [水幕](../src/stations/osaka/station/laboProjection.ts)、两组五联屏和六面触控屏同步。靠近触发气泡；搜「四季触控台」，按 `F` 或触控可选冬雪、春樱、夏夜花火、秋枫和合影。`H` 或点画面收起控制栏。退出恢复步行机位、位置、走跑模式及导航，拍照只显示角色，不调用真实摄像头。
- **1F 北侧收尾。** 拆除原有不可步入灰色占位盒，新建可步入式 [JR 高速巴士售票中心与候车室](../src/stations/osaka/station/busTicketCenterLayout.ts)（南北双自动推拉门、3 席人工售票窗 07:00–21:30 与非公开后台、8 个可落座候车长椅、2 台自动售票机 06:15–23:50、饮料机及联动模拟时钟的高速巴士发车信息屏）。另沿 1F 北侧公共动线补齐[北厅周边设施](../src/stations/osaka/station/northConcourseLayout.ts)：预约制 `Work PLACE COCOLO 大阪` 独立门头与沿短阶全景展窗、`ノースゲートビルディング 1F オフィスタワー入口` 大堂门廊、北广场 `曽根崎警察署 大阪駅交番` 外观与暖光值班室内景（三者室内均非公开，不开放穿行），以及 1F 北大厅西段石材壁面与西口/UMEST 方向灯带。
- **AMD FSR 3.1 动态屏幕掩码。** 为全站动态刷新的 JR 信息屏、大屏、时钟、水幕与电梯楼显统一补充 `userData.reactive` 标注（覆盖高速巴士发车屏、LABO 水幕、晓之广场横屏、站内 123 面竖屏、梅北指示屏与 21 番动态屏蔽门屏、时空广场沙漏 LED、站台发车钟/服务屏、夹层钟及各 JR/OSC 电梯楼层灯），减少 FSR 3.1 时域重建拖影。

各处平面、照片、营业公告冲突及允许近似见[站内实景校对](reference/station.md)。实拍、设计图和广告不入游戏包；没有支付、订座、识别、乘车或联网交易功能。

## 本轮验证

- **构建与资料。** Node.js 24，`npm run bake` 连续两次生成的 8 个派生文件 SHA-256 哈希完全一致。全站网 83,447 顶点 / 90,766 三角形，公共网 74,621 / 81,310；`npm run build` 通过，Layer 0 首包零 Three.js/WASM 泄露。资料库审计无孤立、缺失或损坏文件。
- **实走。** 从选站页预览大阪并进入 2F 中庭，搜索中、日、英名称后沿引导行走，按需过闸、换层，检查提示、像素和退站重进。分阶段完成桌面 4K 精细档 59 趟 1,231 段、移动视口 9 趟 123 段，共到过 **1,099 个不同目的地**，包含全部 578 个 JR 闸内地点。补齐 1F 北侧收尾后，另执行不含 `?test=1` 的真实入口双阶段实走：阶段 1 从选站页进入 2F 中庭，三语搜索全部 5 处新增目的地（高速巴士售票中心、候车室、Work PLACE COCOLO、北门 1F 办公塔入口、大阪站交番），验证单按 `Shift` 走跑切换、键盘行走、退站与重进重置步行；阶段 2 全程零传送按键步行由 2F 中庭下 1F 依次经办公塔入口、Work PLACE COCOLO、穿高速巴士中心南自动门入室并在 `jrBusWaitingRoom:n1` 按 `F` 落座起身，再出北自动门经西斑马线抵达大阪站交番并退站重进，0 控制台/页面/网络错误。
- **移动端电梯。** 3F、5F 紧邻饰墙，低色数的中央采样线一度触发空白告警。重走 2F → B1 → 3F → 5F → 3F → 问讯台 → 2F，分别检查完整牌面文字与箭头区域的像素及右转后的通道画面，三次出梯均可见对应导向，未出现 WebGL 错误。
- **候车与长局。** 一趟 33 段实走，依次在 11 番与 21 番入座，见 18:24 こうのとり 22 号和 18:33 はるか 49 号进站、开关门、发车；经 1 号出口回地面再由 2 号返回 B1，退出后重新进站。修复了约第 278 秒以后回到地面时远景冬树灯颜色数组越界导致的退站。
- **座位。** 从中庭到全部 2,287 个座位站起点再返回，按导航实际终点核验选中本席与坐姿镜头（含新增高速巴士候车室 8 席与门框边界裁剪）。此项是控制器及路网检查，不是逐椅浏览器实坐。
- **玻璃与屏幕。** 自动门与设备屏继续通过玻璃先于屏面的射线校验及 6 MiB 服务屏画布预算守门；新增 `jr-north-completion.test.mjs` 守门 1F 北侧公共 0 过闸路由、三处非公开室内禁止穿行、候车室 8 席落座与动态屏 `reactive` 覆盖。见[三处缺玻璃的前后对照](#三处缺玻璃的前后对照)。
- **导航与镜头。** `npm test` **1,648 项通过**（0 失败、0 跳过）。`npm run routes` 核对 **1,513 端点、2,287,656 条有向路线、14,912,368 个行走子步**及 1,118,885 个视觉包围体，失败、断层和几何阻挡均为 0。`npm run grid` 核查全 20 层、346 段梯道和 29,726 个实体轮廓，`obstructions: 0`；`npm run sightlines` 核查 **48,417 个定点视角和 84,192 个梯段视角**，`blocked`、`hits`、`missed` 均为 0。
- **回退与 WebGPU FSR 3.1。** 关闭 OffscreenCanvas 后连续三次进站、移动并退出，3,533 次画布上传没有 0 尺寸源，三个 WebGL 上下文均释放。最新构建运行 `node tests/e2e/presentation.mjs --require-webgpu` 通过（`fsr3.1` 8-Pass、`reactiveTracked: 1844`、`reactiveDraws: 277`、反射探针与 SSGI、光照切换及退站清理全部通过）。
- **浏览器与 4K 复核。** `npm run check` 在 Chrome 和 Edge 均通过（60 FPS、两端各 6 次退站均 `workers: 0, canvases: 0, retained: 0, playing: false`，加载失败后重试与重新进站通过）。静态共面审计 410,192 个实例，`largeDifferent` 严守基线 **52**（0 新增共面重叠）。针对 1F 北侧收尾执行两轮 4K（3840 × 2160）`npm run survey` 定点复拍与逐张像素审图（10 机位全部通过，修复首轮天花封顶遮挡、文字紧贴、北窗立梃分屏、交番窗背遮挡、门窗贴图复用及西段机位越界后二轮 10/10 0 缺陷）。未在最终构建重拍全部 1,309 个机位。见[复现](#复现)。

## 历史快照

### 2026-12-28 南口、东侧通路与北侧门店

| 12 月 28 日口径 | 范围 |
| --- | --- |
| 地图与寻路 | 大阪及已建梅田区域 **1,145 个地图目的地**（本轮净增 43），含中庭出生点为 **1,146 个寻路端点**。564 个地点按顾客区或柜前范围判定到达。商店、柜台与机器可分列，不是 1,145 家店。 |
| 通行 | 8 处 JR 检票口、20 个导航层、335 段楼梯和扶梯、59 组可乘电梯、240 个候梯点。CROST 折返平台有独立标高，不多设地图楼层。 |
| 座椅 | **1,392 个可操作位置**。上次 1,174 个，本轮增加 QB HOUSE 等候区 6 个、DELI CAFE mido 145 个、闸外麺家 6 个和北侧星巴克 61 个。按模型计数，不是现场逐椅实测。 |
| 资料与巡检 | [实景子模块](development.md#实景素材子模块)大阪 1,489 份，JR 大阪站 514 份（新增 13 份）。[大阪机位](../src/stations/osaka/surveySpots.ts)共 947 个，不等于每个都在本轮复拍。 |

#### 当日改动

- **南口两条下行路线。** [南口布局](../src/stations/osaka/station/southPassageLayout.ts)按[站内商业图](https://www.dailyservice.co.jp/shop/map?type=osaka)区分侧别。出闸右转向西是銀座に志かわ、Manneken、小梯、御座候、観音屋和ビアードパパ，绕回闸侧才能到寄存柜。出闸左转往东才到 551 热食柜和往地铁的宽斜梯，后者有直行休息平台，不是 8 号口的既有楼梯。
- **CROST 东段。** 小梯由 1F 向北下行，在平台折返，至[3、4 号铺之间的支廊](../src/stations/osaka/districts/underground/crostLayout.ts)。QB HOUSE 从支廊进入等候区，TOKYO SHIRTS 朝主廊；不能穿过两店之间的墙。街区 ID 和三处既有入口均保留，不把原地图偏移的中心线烘成店后一条平行通道。
- **East Court。** [北段](../src/stations/osaka/station/eastCourtNorthLayout.ts)接入 BOOK STUDIO、episode 和 ikari 顾客区。[南段](../src/stations/osaka/station/eastCourtSouthLayout.ts)在地铁 9 号口两侧接入闸外麺家大阪みどう店和 Heart-in。闸外麺家进门右手是食券机，和闸内麺家大阪店分开。DELI CAFE mido 窗边及楼上可落座，店内二楼标识为 2F，站图仍按 M2 标高显示，与检票内夹层不相通。
- **北侧与 11 番。** [北侧店铺](../src/stations/osaka/station/jrNorthShops.ts)从 LUCUA 对面的公共通道进入。便利店内区分复合机、换汇机和 Seven 银行 ATM，西侧门按照片保守封闭，宝くじ只到柜前。星巴克有窗边、长桌、点单和取饮区。店背票区隔墙及内衬限高，给上层 11 番步梯和扶梯留净空。闸内北侧长椅的到达范围与坐下按钮的可用距离对齐。
- **取舍。** 详见[站内实景校对](reference/station.md)。货架、柜宽、座席分布和楼梯长度按通道净宽与照片拟合。未开放后厨、理发区或设备间，未加入交易、预约、售票或实时营业功能。

#### 当日验证

- **构建与资料**：Node.js 24，`npm run bake` 重建楼板、吊顶、地面开口和两份导航网；`npm run build` 通过。全站网 81,047 顶点 / 88,264 三角形，公共网 72,541 / 79,126。大阪资料库 `audit` 通过，更新索引与文件清单。参考图片仅保存在私有子模块。
- **几何和镜头**：`npm run grid` 20 个楼层、335 段梯道及实体边缘零阻挡。`npm run sightlines` 检查 36,673 个定点视角、81,576 个换层视角，阻塞、命中、偏离均为 0。静态共面扫描 374,632 个实例，`largeDifferent` 保持 52，仍是候选数。
- **分段实走**：每次从选站页预览大阪站并进站，三语地名交替搜索，按导航点连续转向、步行，核对到达提示和实际过闸，再退出重进。Chrome 手动 2160p 精细档分 5 趟走完 63 段（南口 16、咖啡店 8、East Court 南 11、北 13、北侧与站台 15），7 次落座起身；往返闸内麺家及 11 番分别只在南口、御堂筋口各进出一次。另在 390 × 844、DPR 2 的手机视口走 7 段，QB HOUSE 落座后触控起身。这是分阶段测试，不是手机真机或逐路线人工验收。
- **自动化**：`npm test` 1,487 项全通过，无跳过，含全站两两寻路与过闸次数。北侧便利店踢脚线错开共面后另复跑相关 103 项，均通过。
- **路线**：`npm run routes` 从 1,146 个端点回放 **1,312,170 条有向路线**，覆盖 1,687,521 个不同路径段、11,712,472 个细分步和 1,315 条电梯连接，寻路失败、断层及几何阻挡均为 0。该数字为自动回放，不是浏览器实走次数。
- **浏览器**：最新生产构建的 `npm run check` 在 Chrome 和 Edge 通过。两端各 6 次退站均未留下活动 Worker、画布、保留场景或运行中的音频；加载失败重试与重新进站通过。
- **画面与座位**：`npm run survey` 在最新生产构建复拍 48 个机位，画布均为 3840 × 2160，全部通过非空画面检查。[实机画廊](#实机画面)保留 8 张。逐一从 1,392 个座旁站位向中庭寻路，未发现无法选座、无路或过闸次数异常。

### 2026-12-27 中央商业厅与东排餐饮

以下是上一次检查点的数据，不用于说明当前目的地和座位总数。

| 12 月 27 日口径 | 范围 |
| --- | --- |
| 地图与寻路 | 大阪及已建梅田区域合计 **1,102 个目的地**，加中庭出生点为 **1,103 个寻路端点**。其中 517 个地点按顾客区或柜前范围判定到达。门店、柜台和设施可分列，不能将目的地数当作店铺数。 |
| 通行 | 20 个导航层、332 段楼梯及扶梯、59 组可乘电梯、240 个候梯点。公共路线不过闸，闸内换乘不绕出站；地图层标和楼内停层名分开。 |
| 座椅 | **1,174 个可用座位**：站台长椅 712、11 番待合室 30、站厅和工作舱 128、中央厅北排 207、东排 77、闸内麺家 14、药局及健康服务区各 3。数量为模型中的可操作位置，不是现场逐椅测量。 |
| 资料与巡检 | 私有[实景子模块](development.md#实景素材子模块)的大阪资料共 1,476 份，其中 JR 大阪站 501 份（本轮新增 316 份）。大阪已登记 908 个不同巡检机位，非本轮逐一实拍的数量。 |

- **阶段 0–1，基线和目的地。** 对照 [JR 构内图](https://eki.jr-odekake.net/premises?id=0610130)、[站内商业图](https://www.dailyservice.co.jp/shop/map?type=osaka)和有日期的实景。以 CROST 松本清店内、UMEST 103 赤福柜前为首条实走。中、英、日名称及别名共用稳定 ID；具体目的地优先于街区，隔墙、错层、错票区不判到达。搜索“赤福”首选西口独立柜，中央厅店内陈列另列。
- **阶段 2–3，公共交通空间。** 恢复 CROST 67 号井两侧步梯和中间上、下扶梯，68/69 为分开的步梯。核对中庭、3F 3F 南北连络桥与 5F 时空广场的梯口、轿厢开门侧、回程标牌及可见楼层。对图编号不是站内路牌。独立商场在本轮只核对衔接处。
- **阶段 4，闸内外动线。** 八口按各自闸列布置，修正宽通道、IC 专用区、闸侧设备和换乘指引。高架站台按实际服务的厅层接入步梯、扶梯和电梯。M2 樱桥至中央的横廊不接御堂筋两处夹层，禁逆行扶梯。详见[检票口](../src/stations/osaka/station/jrGateLayout.ts)与[夹层](../src/stations/osaka/station/jrMezzanine.ts)。
- **阶段 5，西口至梅北。** 1F 经 AB 到 B2 联络通道，换 AC 到梅北 B1，再经 AD/AE 到对应地下站台；不能在 B2 直接横穿到站台。复核了西口和梅北的步梯、扶梯、服务区、无障碍设施、工作舱和两侧导视。
- **阶段 6，站台与候车。** 复核 1–11、21–24 番的车厢、候车列、站台门、站钟及顶棚。11 番待合室可进出。靠近可用座位可按 `F` 或点击动作按钮坐下、起身；`E` 仍用于查看详情或乘梯。导航保留座旁走道位置，不从椅子里规划路线。列车和模拟钟在落座期间继续运行。见[站台和列车](reference/rail.md)。
- **阶段 7A，中央厅与东排。** 绿色窗口、TiS、旅游问讯、Crosta、失物招领、健康服务、ATM、寄存柜、卫生间可达区域各自独立。中央通道的限定店、A-1 和 551 冷藏柜与商业厅分开。北块有 Entrée Marché 的西面两口和北口、旅弁当临柜、DELI CAFE 和 Karafuneya；南块有 La Palette、药局与调剂等候区、index pres、FOXY LASH 接待厅和 OPAQUE.CLIP。南廊两侧短阶和出租车方向短阶算 1F。
- **当时停点。** 东侧走廊上的 Delicius、五右衛門、Piccolo 堂食与外带均在闸外；背后是连续票区边界。闸内麺家从两台食券机之间进入，中央 4 个立食位、两侧 14 个坐席，取餐、还盘和饮水点分列。南口闸内精算在东端，印章在西端。没有增加结算、购票或支付流程。

**当时的验证。** 以 [开发与验证](development.md#验证矩阵) 的命令复核。当前分支合入了上游 #45 的 WebGPU 呈现和 FSR 1 设置，仍可按原画质规则使用 WebGL 2。以下只报告本次实测。

- **数据与类型**：Node.js 24，`npm run bake` 重建楼板、吊顶及两份导航网格，`npm run build` 通过。全站网 80,665 顶点 / 87,883 三角形，闸外网 72,163 / 78,749。收紧公共网对非沿途店内过道的探索，`nomoka` → `gfoNorth6fUmekitaFloor` 的 Detour 节点预算从 45,085 回到 44,743，未提高 45,000 的回归门槛。
- **自动化测试**：`npm test` 1,410 项全部通过，含全站有向路线和闸机次数检查。补齐 Piccolo 外侧吊顶后另跑除同一长耗时路线用例外的其余测试，1,410 项全部通过，含新增吊顶射线用例。两轮合计覆盖 1,411 项不同用例，分布于 239 个测试文件。
- **全站寻路**：`npm run routes` 覆盖 1,103 个端点间的 **1,215,506 条有向路线**，检查 1,660,368 个不同路径段、11,525,073 个细分步和 1,315 条电梯连接，失败、断层、几何阻挡均为 0。这里统计的是自动回放，不等于人工走过每一条路线。
- **步行、镜头与座位**：`npm run grid` 楼层、梯段和实体边缘均无阻挡；`npm run sightlines` 检查 35,297 个定点视角和 80,968 个换层视角，阻塞、命中和偏离均为 0。逐一从 1,174 个座旁站位向中庭寻路，未发现无路、异常跨闸或无法选中座位。
- **画面**：`npm run survey` 手动 2160p 精细档复拍 54 个机位，画布均为 3840 × 2160，全部通过非空画面检查。[实机画面](#实机画面)保留其中 10 张。共面扫描 363,902 个实例，`largeDifferent` 为 52，与改前相同；这是候选数，不代表所有材料都无闪烁。
- **实走**：从选站页进入大阪站 2F 中庭，经地图搜索和实际通路完成东排餐饮、南口、麺家、售柜、长椅共 30 段行程，含 5 次落座与起身，再退站重进。使用 390 × 844、DPR 2 的 Chrome 手机视口（自动分辨率 780 × 1688）加走 8 段，2 次落座后用触控按钮起身。两次行程都从菜单开始，以步行按键移动，南口各进、出闸一次；不是手机真机测试。另验中央商业厅、短阶与药局双门、11 番待合室、西口往返梅北和列车停靠周期。定点画面另用手动 2160p 精细档检查，不把定帧当作实走。
- **浏览器**：最新生产构建的 `npm run check` 在 Chrome 和 Edge 均通过。覆盖地图与三语搜索、手动 4K、390 × 844 至 3840 × 2160 视口、坐下/离座、换乘与电梯、加载失败重试、退出后再次进入。两个浏览器各 6 次退出记录均无残留 Worker、画布或运行中的音频。
- **渲染兼容**：另跑 `node tests/e2e/presentation.mjs --require-webgpu` 和追加 `--fsr` 的版本。都取得 WebGPU 适配器并输出 2560 × 1440，光照切换、调整窗口和退出均通过。
- **数据边界**：内装和短阶高度按实照及模型比例拟合，不能据此判断实时营业或现场无障碍通行。私有资料只作离线参考。未核实和后续事项见[接手顺序](#接手顺序)。

### 4K 帧时间抽样

同机 RTX 5080，手动 2160p 精细档，`npm run check` 的改前 → 本轮结果。P95 是帧间隔，越小越好。中央通道绘制调用减少，但三角形增加，帧间隔也有所上升。改前为 `f5ae1f1`，本轮包含 #45，且核验时有后台寻路任务；不能把差值单独归因于站内模型或推算显存变化。

| 机位 | Chrome P95（毫秒） | Edge P95（毫秒） | Chrome 绘制调用 | Chrome 三角形 |
| --- | ---: | ---: | ---: | ---: |
| 中庭 | 19.3 → 22.3 | 19.9 → 20.3 | 765 → 672 | 2,018,088 → 2,034,791 |
| 中央通道 | 19.5 → 22.8 | 20.2 → 21.9 | 1,417 → 1,359 | 3,403,602 → 3,819,707 |
| 1 番站台 | 19.4 → 20.6 | 19.9 → 21.0 | 1,293 → 1,160 | 2,906,599 → 3,067,993 |
| 21 番站台 | 19.0 → 19.7 | 19.4 → 20.0 | 513 → 480 | 1,740,895 → 1,707,738 |

### 2026-12-26 Grand Front 大阪

以下按原交付日期存档，不作当前站内设施清单。当前状态与后续工作见[分区与系统现状](#分区与系统现状)和[接手顺序](#接手顺序)。

**历史检查点：2026-12-26（Grand Front 大阪全楼层与大阪洲际酒店建设 Stage 0 + Phase 0–5 [PR #38–#43] 全部 100% 竣工！完整打通南馆 `B1–9F` [含 2026-09-24 新开 `りくろーおじさんの店 / 陸カフェfika`、`KEYUCA`、无缝对接 `Umekita Cellar`、43 m 白色 Y 型 Wishbone 中庭与 5F 空中连桥、步入式 `6F 紀伊國屋書店` 与西北暮色展望廊、`7F–8F うめきたダイニング`、100% 露天 `9F 南館テラスガーデン`、`THE COSMOPOLITAN` 与 Tower A 9F 办公大堂]、北馆 `B1–9F` [严格与南馆 B1 地下物理隔离 `>= 12.88 m`、`ナレッジキャピタル イベントラボ`、`世界のビール博物館`、`3F–4F 無印良品 & Café&Meal MUJI`、`4F ナレッジシアター`、`5F HDC大阪` 与朱红中庭饰边、`6F UMEKITA FLOOR` 三大社交区 + `近畿大学水産研究所` + `清十郎`、`7F–8F` 可视非步入中庭幕墙、100% 露天 `9F 北館テラスガーデン` 与 Tower B 9F 办公大堂] 以及大阪洲际酒店 `1F` 到达大堂 / `STRESSED`、`2F` 穿梭梯廊与 `20F` 空中大堂 [`y = 76`，`grandFrontFloor(p)` 独立显示 **`20F`** 以区分格兰维亚 `19F`，含 `3-60` / `NOKA Roast & Grill` / `Pierre` / `adee` 与封闭 `21F–32F` 客房电梯厅]！** 全面取消 `<= 560` 等人为数量上限与历史电梯/停层死锁；抬升 PLATEAU `947f6fc4` (`30 → 49.1 m`) 与 `99632e72` (`35.2 → 82.0 m`) 确保南北 9F 露台 100% 露天零悬空且洲际 20F 四面暮色全景零遮挡；扩展 Detour `navZones` 隔离位掩码至 `0x4000`（南馆 `3F–9F`）与 `0x8000`（北馆 `3F–9F` + 洲际 `20F`）；落地 Grand Front 全 **6** 组公共电梯——双核南馆西/东梯（均 10 停 `B1–9F`）、北馆知识广场跳停东梯（8 停 `B1–6F, 9F`，实景跳停 7F–8F 办公/会员层）、北馆西梯（7 停 `B1–6F`）、梅北广场 `Umekita Cellar` 全景玻璃梯（2 停 `B1–1F`）与大阪洲际直通穿梭梯（3 停 `1F, 2F ↔ 20F`），全站扩至 **59 部可乘电梯 / 60 台轿厢 / 240 个候梯点**；向 `references/` 补归档 **91 份**经视觉审验的 Grand Front 高清图/纸/照 [`grand-front-osaka` **121 份 / 45.13 MB**，全库 **1,160 份 / 471.65 MB**，`0` 错误]；全量 **215 套件 / 1,230 项**单测 100% 通过，`routes` [597 端点 / 355,812 路线 / 1,313 乘梯边] / `grid` [全 20 层 / 291 梯段 / 1,044,222 包围体] / `sightlines` [90,461 视线] 全 0 故障，`coplanar.mjs` 严守 **`largeDifferent: 52`** [342,750 实例，全程 0 新增]，`dist/assets/index-*.js` 保持 **`39.33 kB`** [Layer 0 零 Three.js/WASM 泄露]，Chrome / Edge 双端 `npm run check` 4K **`56.3–56.9 FPS`** [驻留 **`124`** 程序 / 0 新增驻留变体 / 0 进退残留] 与 **83/83** 处（Phase 1 20/20 + Phase 2 15/15 + Phase 3 19/19 + Phase 4 15/15 + Phase 5 14/14）4K 2160p 独立两轮实机审图 100% 通过）。实景参照日为 **2026-12-15（周二平日ダイヤ）**，开场为大阪当地 **18:18 JST**；大阪与梅田现达 **596 个可搜目的地（含开场点共 597 寻路端点）/ 20 个导航层 / 59 部交互式电梯（60 台轿厢、240 个候梯点）/ 291 段梯道（382 条扶梯带 + 97 段固定步梯）/ 638 个 4K 巡检机位 / 5,332 名实时行人 / 284 张 4K 实机画廊**。

| 维度 | 当时的代码核验基线（`2026-12-26` / Grand Front 大阪全楼层 Stage 0 + Phase 0–5 全部收官 · 南馆 B1–9F · 北馆 B1–9F · 大阪洲际酒店 1F/2F & 20F） |
| --- | --- |
| 架构与入口 | 四层严格单向依赖（选站外壳 → `src/core/` & `src/core/runtime/` → `src/kit/` → `src/stations/<id>/`）；静态资源隔离为 `public/shared/` 与 `public/stations/<id>/`；离线实景资料统一归档在独立私有子模块 [`references/`](development.md#实景素材子模块)（`TzeHimSung/jr-eki-references`，梅田 7 区 21 商业体 **1,160 份**图/纸/照 / `471.65 MB`，其中 `jr-osaka-station` **185 份 / 54.11 MB**、`lucua-osaka` **166 份 / 35.23 MB**、`south-gate-daimaru` **135 份 / 37.90 MB**、`grand-front-osaka` **121 份 / 45.13 MB**、`kitte-osaka` **65 份 / 31.75 MB**、`grand-green-osaka` **61 份 / 21.52 MB**、`inogate-osaka` **57 份 / 18.53 MB**、`umekita-green-place` **19 份 / 7.09 MB**，由 `architecture.test.mjs` 自动禁止 `src/` 引用且与主仓构建/运行物理隔离）；选站首包 `index-*.js`（含日本列岛互动选站地图）为 **`39.33 kB`**（gzip `17.03 kB`，不预引入 Three.js、WASM 或车站资产），背景图 [backdrop.jpg](../public/stations/osaka/backdrop.jpg) 支持按站动态预览；支持 Windows ([Start.cmd](../Start.cmd)) 与 macOS/Linux ([start.sh](../start.sh)) 本地离线启动及跨平台自动开浏览器 ([launch.mjs](../tools/launch.mjs))；双仓采用 [`MITNC-1.0`](../LICENSE) 许可证。 |
| 空间与步行网 | **596 个可搜目的地**（含开场点共 **597 寻路端点**，已取消人为数量上限，全部具备独立中/英/日地名与非占位双语说明）、**20 个导航层**（`B2`–`19F`，`y=-12..76` 全 20 层全线激活，`floorLabel(p)` 按 `herbisFloor(p) ?? southGateFloor(p) ?? kitteFloor(p) ?? grandFrontFloor(p) ?? floorNames` 为 HERBIS、南门大楼、KITTE 大阪与 Grand Front / 大阪洲际酒店独立显示楼内层号，Tower C `y=76` 显示 **`20F`** 而格兰维亚同标高显示 `19F`）、**1,571 个步行区**（烘焙全站网 **84,946 三角形** / 公共网 **77,228 三角形**，结合 Layer 1 `NavZone` 22 处多边形位掩码隔离 15 类商业死胡同高/地下层含 `0x4000` Grand Front 南馆 `3F–9F` 与 `0x8000` 北馆 `3F–9F` + 洲际 `20F`，将最坏跨梅田 Detour A* 节点稳控在 `< 45,000` 远低于 `65535` uint16 上限）、**8 处 JR 检票口**（南口与 Eki Marché 大阪口全 8 通道 IC 专用，3F 连络桥口 #7 与 B1 梅北地下口 #5 实装 2026 脸部识别专用通道）、**291 段坡梯通道**（合计 **382 条扶梯带**含 Grand Front 南/北馆 `B1↔9F` 与知识广场交叉成对扶梯 + **97 段固定步梯**）、**59 部可乘电梯**（**60 台轿厢、240 个候梯点**，其中 **37 部公共商业与换乘电梯**含 Grand Front 全部 6 组电梯 [南馆西/东双核 `B1–9F`、北馆知识广场跳停东梯 `B1–6F, 9F`、北馆西梯 `B1–6F`、`Umekita Cellar` 玻璃梯 `B1–1F`、大阪洲际直通梯 `1F, 2F ↔ 20F`]、INOGATE/KITTE/Grand Green/格兰维亚与 OSC 商业群梯 + **22 部 JR 闸内无障碍电梯**）。 |
| 铁路与真实时刻表 | **8 座站台岛、15 条番线**（高架 1–11、梅北地下 21–24；3/4/5/8 番 2026 昇降式绳门、1/2/6/7 番滑动 PSD、21 番全高可变动态 PSD；1/2 番活跃开放式 `セブン-イレブン キヨスク 1番のりば`、6 座高架 `駅員詰所`、3 座 FR 排烟控制核心、7 座空调玻璃候车室、18 组 CURICO + 三分类回收箱、34 组候车长椅、11 座官方 AED 与 `+ AED` 侧牌、105 处紧急按钮/对讲/`SOS` 侧牌/柱顶红灯、全 15 股道 138 处 ITV 监控屏/出发反应标识/凸面安全镜、全 8 岛 1,499 块横向引导盲道、3–10 番彩色排队带与升级版 11/21/24 番特急及 22/23 番 `直通快速 8両` 地贴、11 番西挡风玻璃幕墙、东西延伸段与 6 座 FR 排烟立管、雨棚电缆桥架/天沟/雨水管与 3F 连桥声学顶、全 15 股道 30 座实时联动三灯位信号机与道床转辙机/公里标/声屏障、大屋顶 `x=±88` 山墙抗风桁架/高棚灯与南侧 14 根巨柱雨水管/防撞护笼；梅北 B2 `94–97` 全玻璃防烟门廊、16 根赤白斜线柱、22/23 番液压 `車止め` 车挡与 24 番京都端施工导槽）；**1,354 班** JR 大阪站 + **798 班**阪急大阪梅田 3 线完整 24 小时平日时刻并与 **`E` 地点详情实时发车表**单一真源联动；5 座地下换乘站提供官方固定方向指引；**14 种** JR 西日本主力车型、**43 组**番线编组变体与 GPU 实例化共享位姿池。 |
| 全域标识与冬季盛典 | [统一标识引擎](../src/stations/osaka/signage/index.ts)（27 套运营商配色、22 枚标徽、20 类 JIS 矢量象形）；覆盖 JR 全 15 番线站名灯箱/信号机/运维标牌、大阪站城北门与南门 38 组高分辨率 `OscSignAtlas` 打包商业/酒店图集（含格兰维亚 `1F` 皇家紫纹章柱牌、`No. A–E` 直通梯与 `19F` 各餐厅古铜招牌）、Grand Front 南北馆 `B1–9F` 及大阪洲际酒店 `1F`/`20F` 全套单绘制调用 `OscSignAtlas` 招牌图集、梅北未来车站/M2/1F/3F/5F 导视与 2026-12-15 冬季圣诞装置。 |
| 交互、声场与客流 | **2D 互动地图**支持 **20 层双列紧凑切层栏**（`#floors.cols-2`，适配 720p/640p/390×844 零溢出，保持反序 DOM 与活动层滚动可见）、5 类分区筛选胶囊、实时匹配计数、清空键、`/` 聚焦与 `Enter` 首选、`PageUp/PageDown`（或 `[/]`）切层、`+/-/0` 缩放居中、**画布悬停浮标提示、双击直启导航、选中即显青色虚线步行路线预览及真实步行距离/耗时/乘梯数摘要**与金/蓝 `⇅` 电梯徽标；**`E` 地点详情弹窗**内嵌 JR/阪急实时发车表与 5 座地下换乘站官方方向指引；**电梯选层弹窗**支持 `↑/↓`、`Home/End` 与 `1–9` 快捷直选（`>8` 停层电梯自适应 `#lift-buttons.cols-2` + `#lift-choice.wide` 双列面板）；**纯本地 WebAudio 声场**区分石材/木栈道/地毯脚步声（含 Grand Front `9F` 南北露天花园、`6F` 纪伊国屋/餐饮层与大阪洲际 `20F` 地毯、INOGATE 6F / KITTE 4F–6F / Grand Green `J6` 木栈道与 `S1 蓮` 无边泳池水声、餐饮区氛围音）与 4 类局部空间氛围音；全图 **5,332 名行人**（含 630 名店员/酒店接待、691 处静立点与 183 站台排队点）+ 3 档 GPU LOD，保留单按 `Shift` 走跑、`Space` 跳跃与中英双语切换。 |
| 渲染与多线程管线 | 运行时默认 `auto`（封顶 **2560 × 1440 / 2K**），可选 720p/1080p/2K/4K、精细/流畅效果与 55/100/150 m 人群距离；**4+1 多线程 Worker 架构**、半分辨率屏幕空间地面反射（SSR）、896 MiB 静态画布贴图驻留裁剪、反向 32 位浮点深度、静态共面零闪烁（**342,750** 实例保持 **`largeDifferent: 52`**）、按层密闭楼板与高/低层高度可见性裁剪、2×2 远景合并 LOD、PCF 稳定阴影、异步着色器编译（预热 `119`、驻留 **`124`**，0 新增驻留程序）、2 MiB 分条大贴图流与 4 探针预测镜头；[oscSharedArt.ts](../src/stations/osaka/districts/oscSharedArt.ts) 持续驱动 OSC 38 组 + INOGATE / KITTE / Grand Green / Green Place + Grand Front 全楼层与大阪洲际酒店全套单绘制调用 `OscSignAtlas` 打包图集、逐层 `oscFloorVisibility` 裁剪与共享 `oscRetailPbr`，配合 `'station-paving-osc-upper'` 严控着色器变体与显存预算。 |
| 测试与巡检覆盖 | **215 个** `*.test.mjs` 套件（`tests/core/` 24 套件 + `tests/stations/osaka/` 190 套件 + `tests/stations/tokyo/` 1 套件，共 **1,230 项**单元/架构/契约用例全通）、**6 个** `tests/e2e/` Chrome/Edge 双端浏览器与电梯/镜头集成脚本、**638 个** [surveySpots.ts](../src/stations/osaka/surveySpots.ts) 机位，以及支持 `--station <id>` 的 `bake`、`routes`、`grid`、`sightlines`、`survey`、`turn`、`coplanar`、`view`、`refs` 等全套验证与素材管理工具。 |

### 既往改动

**2026-12-26 Grand Front 大阪全楼层与大阪洲际酒店建设（Stage 0 + Phase 0–5，PR #38–#43）全部 100% 竣工！在 `2026-12-15 18:18 JST` 实景基准下，同步取消人为数量上限与历史死锁，完整贯通 Grand Front 大阪南馆 `B1–9F`、北馆 `B1–9F`、大阪洲际酒店 `1F/2F & 20F` 空中大堂以及全部 6 组公共垂直电梯（全站 596 地名 / 597 寻路端点 / 20 导航层 / 59 部电梯 / 60 台轿厢 / 240 候梯点 / 291 梯道 / 638 机位 / 5,332 名行人 / 215 套件 1,230 项单测 / 1,160 份素材）。**

| 阶段 / 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **Stage 0 + Phase 0（PR #38 / `89ac303`）：`references/` +91 份、PLATEAU 截切、`0x4000`/`0x8000` 分区、双核底座与取消人为上限** | 向 `references/` 子模块（`2e00e5d`）补归档 **91 份**经视觉审验的 Grand Front `B1–9F` 与大阪洲际酒店 `1F/20F` 官方平面图、图纸与 2024–2026 实景照（`grand-front-osaka` 达 **121 份 / 45.13 MB**，全库 **1,160 份 / 471.65 MB**，`0` 错误）；升级 [cityProfile.ts](../src/stations/osaka/city/cityProfile.ts) 抬升 `947f6fc4` `podiumHeight`（`30 → 49.1 m`，彻底消除南馆 9F 露台上空 `48.88/49.03 m` 屋顶机房）与 `99632e72`（`35.2 → 82.0 m`，确保北馆 9F 露天与 Tower C `20F` 全景窗零遮挡）；在 [world.ts](../src/stations/osaka/world.ts) 收窄 `0x0040` 并新增 **`0x4000`**（南馆 `3F–9F`）与 **`0x8000`**（北馆 `3F–9F` + 洲际 `20F`）及 **`grandFrontFloor(p)`**（Tower C `y = 76` 显示 **`20F`**）；新建纯 Node 单一真源 [gfoCoreLayout.ts](../src/stations/osaka/districts/umekita/gfoCoreLayout.ts) 统一定义圆环、板厚、6 组电梯井与 6 组扶梯井，在 [grandFront.ts](../src/stations/osaka/districts/umekita/grandFront.ts) 拆除旧占位上层与 8 组虚假知识广场扶梯、封补 2F 创造之路底板并增设 Tower A/B/C 过渡收口；取消全部 `places <= 560` 上限并将 19 份历史单测中的 `lifts === 55` / `landings === 204` / `levels === 20` 死锁改为 `>=`，新增 [gfo-phase0-base.test.mjs](../tests/stations/osaka/gfo-phase0-base.test.mjs)。 |
| **Phase 1（PR #39 / `1a5e265`）：南馆 `B1` & `3F–6F`（`りくろー陸カフェfika` / `KEYUCA` / 43 m Wishbone 中庭 / `紀伊國屋書店` / 西北展望廊）与双核电梯** | 新建 [gfoSouthB1Layout.ts](../src/stations/osaka/districts/umekita/gfoSouthB1Layout.ts) / [gfoSouthB1Art.ts](../src/stations/osaka/districts/umekita/gfoSouthB1Art.ts)：无缝焊接 `Umekita Cellar` 东开口（严格与北馆 B1 物理隔离 `>= 12 m`），实装 2026-09-24 步入式 **`りくろーおじさんの店 / 陸カフェfika`**（24 肋贯顶树柱、4 窑玻璃烘焙坊与北欧风咖啡席）、西日本旗舰 **`KEYUCA`**（弧形玻璃圆鼓门厅与浅漂白橡木）、`堀内果実園`、`GIN NO MORI`、`治一郎`、`fiveran`、`マルモキッチン`、邮局/ATM 及 `B1↔1F` 成对扶梯；新建 [gfoSouthMidLayout.ts](../src/stations/osaka/districts/umekita/gfoSouthMidLayout.ts) / [gfoSouthMidArt.ts](../src/stations/osaka/districts/umekita/gfoSouthMidArt.ts)：43 m 白色 Y 型 **Wishbone** 挑空中庭与可步行 `5F` 空中连桥（双 LED 底槽）、叠层 `2F↔6F` 成对扶梯、`3F–5F` 2026 实名店（`JINS`、`NOSE SHOP`、`THE NORTH FACE+`、`mont-bell`、`ARC'TERYX` 等）、步入式 **`6F 紀伊國屋書店`** + `伊東屋 topdrawer`（嵌入式线性 LED 天花格栅）及正对 Grand Green 大阪的 **`6F` 西北透明暮色全景展望廊**；升级 [grandFrontLiftLayout.ts](../src/stations/osaka/lifts/grandFrontLiftLayout.ts) / [grandFrontLiftArt.ts](../src/stations/osaka/lifts/grandFrontLiftArt.ts) 延伸 `grandFrontSouthLift`（`B1–6F`）并新增 **`gfoSouthEastLift`**（`B1–6F`）与 **`umekitaCellarLift`**（`B1–1F` 梅北广场玻璃亭梯），更新 [browser.mjs](../tests/e2e/browser.mjs) 按实时 `places` 动态计算搜索数；新增 [gfo-phase1-south-low-mid.test.mjs](../tests/stations/osaka/gfo-phase1-south-low-mid.test.mjs)，经两轮 4K 审图 **20/20 PASS**。 |
| **Phase 2（PR #40 / `fa7b4e2`）：南馆 `7F–8F うめきたダイニング`、`9F` 露天花园 / `THE COSMOPOLITAN` / Tower A 大堂与 `B1–9F` 十停双核电梯** | 新建 [gfoSouthTopLayout.ts](../src/stations/osaka/districts/umekita/gfoSouthTopLayout.ts) / [gfoSouthTopArt.ts](../src/stations/osaka/districts/umekita/gfoSouthTopArt.ts) 完成南馆 `B1–9F` 100% 收官：`7F–8F` 暖木晚间美食廊 **`うめきたダイニング`** 封顶 Wishbone 中庭，还原 `7F` `THE CITY BAKERY BRASSERIE RUBIN`、`Bar Español LA BODEGA`（7 弦弧形背光檐带）、`鶴橋焼肉 白雲台`、`喜助`、`石月`、`グリル大宮`、`にし家`、`ぬる燗佐藤`、`赤坂うまや`、`PIENO festa`、`備長`、`オモニ` 与 `8F` `魚匠 銀平`（框装桧木门楣）、`JOE'S SHANGHAI NEW YORK`、`寿しあや瀬`、`神戸牛ステーキ 村かみ`、`DA BOCCIANO!`、`BALILax`；`9F`（`y = 33`）实装 **100% 露天 `南館テラスガーデン`**（弧形光伏栏板、浅石步道、哑褐中央亭、暮色远眺 JR 大阪站与梅田蓝天大厦、HUD `zone()` 专属覆写）、步入式 **`THE COSMOPOLITAN GRILL \| BAR \| TERRACE`**（48 盏哑黑管吊灯、L 形吧台与琥珀酒墙、全景暮色幕墙）及 **Tower A 9F 办公空中大堂**（`ファミマ!!`、4 座 `TELECUBE` 静音舱、前台与非公开 Bank A 门禁，塔楼收口抬至 `>= 37.85`）；将 `grandFrontSouthLift` 与 `gfoSouthEastLift` 双核全部延伸至 **10 停层 `B1–9F`**（自动启用双列选层面板）并补齐 `6F→9F` 叠层扶梯；新增 [gfo-phase2-south-dining-terrace.test.mjs](../tests/stations/osaka/gfo-phase2-south-dining-terrace.test.mjs)，经两轮 4K 审图 **15/15 PASS**。 |
| **Phase 3（PR #41 / `d53d4a4`）：北馆 `B1`（Event Lab / 世界啤酒博物馆）、`3F–5F`（`無印良品` / `ナレッジシアター` / `HDC大阪` / 知识广场真扶梯）与双核电梯** | 新建 [gfoNorthB1Layout.ts](../src/stations/osaka/districts/umekita/gfoNorthB1Layout.ts) / [gfoNorthB1Art.ts](../src/stations/osaka/districts/umekita/gfoNorthB1Art.ts)：与南馆 B1 保持 `12.88 m` 严格地下隔离（防捷径回归用例校验南北 B1 互通必经地面/连廊 `y >= 0`），实装步入式 **`ナレッジキャピタル イベントラボ`**（1,074 m² 黑露桁架主厅与前厅）、步入式 **`世界のビール博物館`**（橡木藻井、锻铁车轮吊灯与绯红吧台）、`世界のワイン博物館`、`グリルケラー`、`セブン-イレブン`、`ココカラファイン`、`アイシティ` 与 `B1↔1F` 成对扶梯；新建 [gfoNorthMidLayout.ts](../src/stations/osaka/districts/umekita/gfoNorthMidLayout.ts) / [gfoNorthMidArt.ts](../src/stations/osaka/districts/umekita/gfoNorthMidArt.ts)：环绕保留 `y = 35.1` 采光天窗与 12.8 m Evergreen Forest Tree 的 7 层开放知识广场中庭，实装真实可步行 **`2F↔5F` 交叉成对扶梯**、旗舰 **`無印良品 3F–4F + MUJI INFILL 0 + Café&Meal MUJI`**、`The Lab. 3F`、`ボーネルンド KID-O-KID`、2025 焕新 `ASICS`、`4F ナレッジシアター` 前厅、`SHIMANO SQUARE`、`5F HDC大阪 C terrace`、`好日山荘`、`島村楽器 クラシック`（施坦威沙龙）、`HMV` 与 5F 标志性朱红中庭饰边；延伸 `grandFrontNorthLift`（`B1–5F`）并新增 **`gfoNorthWestLift`**（`B1–5F`）；新增 [gfo-phase3-north-b1-mid.test.mjs](../tests/stations/osaka/gfo-phase3-north-b1-mid.test.mjs)，经两轮 4K 审图 **19/19 PASS**。 |
| **Phase 4（PR #42 / `5a29746`）：北馆 `6F UMEKITA FLOOR`、`7F–8F` 中庭幕墙、`9F` 露天花园 / Tower B 大堂与跳停电梯** | 新建 [gfoNorthTopLayout.ts](../src/stations/osaka/districts/umekita/gfoNorthTopLayout.ts) / [gfoNorthTopArt.ts](../src/stations/osaka/districts/umekita/gfoNorthTopArt.ts) 完成北馆 `B1–9F` 100% 收官：`6F UMEKITA FLOOR` 完整还原 2020 焕新三大社交区（Main Entrance 拉丝青铜背光檐口 + 同心 LED 光环 + 零 Z-fight 黑白格大理石地坪与木栅圆吧；West Window Area 镂空铁艺玻璃饰架 + 垂吊绿植 + 切面石吧与透明暮色天际窗；Rojiura 红陶砖后巷 + 琥珀灯笼 + 背光铜屏），重点打造 **`近畿大学水産研究所`**（3D 雕塑白海浪灰泥门楣与朱印）、**`お好み焼 清十郎`**（黑肋墙、铜字与双铁铲徽）及全部余下 12 家摊位、`GRAVITY RESEARCH`、`コイズミ` 与 `5F→6F` 成对扶梯；`7F–8F` 实装可视非步入暖光 `ナレッジサロン` 与办公/诊所中庭幕墙；`9F`（`y = 33`）实装环绕发光天窗护墙的 **100% 露天 `北館テラスガーデン`**（[grandFront.ts](../src/stations/osaka/districts/umekita/grandFront.ts) 四根圆鼓柱齐平封顶于 `32.92` 之下，HUD `zone()` 专属覆写）、9F 东玻璃梯顶层前厅与 **Tower B 9F 办公空中大堂**（塔楼收口抬至 `>= 37.85`，全景幕墙与非公开 `10F–38F` 门禁）；将 `grandFrontNorthLift` 延伸为实景跳停 **8 停层 `B1–6F, 9F`**（拒停私人 `7F–8F`）并将 `gfoNorthWestLift` 延伸至 `B1–6F`；新增 [gfo-phase4-north-dining-terrace.test.mjs](../tests/stations/osaka/gfo-phase4-north-dining-terrace.test.mjs)，经两轮 4K 审图 **15/15 PASS**。 |
| **Phase 5（PR #43 / `184122a`）：大阪洲际酒店 `1F` 到达大堂 / `STRESSED`、`2F` 穿梭梯廊、`20F` 空中大堂与第 6 组直通穿梭梯** | 新建 [gfoInterContinentalLayout.ts](../src/stations/osaka/districts/umekita/gfoInterContinentalLayout.ts) / [gfoInterContinentalArt.ts](../src/stations/osaka/districts/umekita/gfoInterContinentalArt.ts) 圆满收官 Grand Front 全项目：`1F` 实装豪华到达大堂（`Water & Light` 弧形背光磨砂玻璃屏墙、拉丝金 `INTERCONTINENTAL OSAKA` 徽章、巨型椭圆采光天顶与深啡大理石门厅）与步入式 **`STRESSED`** 甜品咖啡厅（中空青铜外框暖白灯箱、浅漂白琥珀橡木与照明甜点柜）；`2F` 实装穿梭梯门套；`20F` 空中大堂（`y = 76`，`floorLabel(p) === '20F'` 区分格兰维亚 `19F`）实装三层同心椭圆发光藻井 + 水晶棒吊灯、四面无遮挡暮色全景落地幕墙与竖向肋纹背光亚克力 LED 柱、悬挑胡桃木前台与非公开 `21F–32F` 客房电梯厅、**`3-60`** 酒廊（皇家紫扶手椅、波纹地毯与琥珀酒墙）、**`NOKA Roast & Grill`** 砖框铁栅柴火开放式厨房、**`Pierre`** 三层悬浮金属环吊灯 + 巨石红枫盆景 + 四周发光朱红光槽及 **`adee`** 酒吧（双碎冰水晶盘吊灯、叠石墙、黑金纹大理石与发光玛瑙吧台）；新增 Grand Front 第 6 组（全站第 59 部）公共电梯 **`interContinentalLift`**（`1F, 2F ↔ 20F` 香槟金胡桃木直通穿梭梯，拒停中间层）；新增 [gfo-phase5-intercontinental.test.mjs](../tests/stations/osaka/gfo-phase5-intercontinental.test.mjs)，经两轮 4K 审图 **14/14 PASS** 与双端 `npm run check` 全绿。 |

<details>
<summary>上一轮（2026-12-26 PR #33–#36）：梅田直连商圈下一批建设 Phase 0–3 — Detour `navZones`、INOGATE 大阪 `6F`、KITTE 大阪 `B1` & `4F–6F`、Grand Green Park Tower `1F–2F` & `3F` 与梅北绿境精修</summary>

| 阶段 / 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **Phase 0（PR #33 / `136f339`）：Detour 导航容量分区治理、`kitteFloor(p)` 与护栏底座** | 升级 Layer 1 [world.ts](../src/core/world.ts)、[route.ts](../src/core/route.ts)、[navBake.mjs](../tools/lib/navBake.mjs) 与大阪 [world.ts](../src/stations/osaka/world.ts)：① 新增站无关 `NavZone` / `navZoneMask` 与烘焙多边形 `polyFlags` 隔离 13 处死胡同商业高/地下层（`0x0002–0x2000`，主换乘骨干与 5F 时空广场保持 `0x0001`，查询端按起终点位掩码过滤并附 `0xffff` 兜底安全网），将最坏跨梅田 Detour A* 节点由 `48,839` 降至 **`41,804`**（远低于 `65535` uint16 上限），后续新增商业高楼层对主干寻路零节点增量；② 实装 `kitteFloor(p)`（`18→4F`、`22→5F`、`26→6F`）接入 `floorLabel(p)`；③ 新增 [umeda-capacity-guardrails.test.mjs](../tests/stations/osaka/umeda-capacity-guardrails.test.mjs) 守门 `< 45,000` A* 节点上限（原 `<= 560` 地名上限已于 Grand Front Phase 0 取消）。 |
| **Phase 1（PR #34 / `7f1d086`）：INOGATE 大阪 `6F` 空中大堂、`TSUTAYA` / `SHARE LOUNGE` / 空中庭院与 `EV3–EV6` 直通穿梭梯** | 向 `references/` 补归档 33 份 INOGATE 6F 资料（`inogate-osaka` **57 份 / 18.53 MB**）；升级 [cityProfile.ts](../src/stations/osaka/city/cityProfile.ts)（抬升 `4fbf020a` 至 `38.2 m` 确保 6F 空中庭院 100% 露天零悬空板）、[inogate.ts](../src/stations/osaka/districts/west/inogate.ts)（补建 7F–8F 肋纹塔冠）、[barchica.ts](../src/stations/osaka/districts/west/barchica.ts)（`5F→6F ESCAホール` 成对扶梯开孔）与 [inogateLiftLayout.ts](../src/stations/osaka/lifts/inogateLiftLayout.ts) / [inogateLiftArt.ts](../src/stations/osaka/lifts/inogateLiftArt.ts)（新增第 53 部公共电梯 **`inogateOfficeShuttleLift`** `EV3–EV6` `1F↔2F↔6F`）；新建 [inogate6fLayout.ts](../src/stations/osaka/districts/west/inogate6fLayout.ts)、[inogate6fArt.ts](../src/stations/osaka/districts/west/inogate6fArt.ts) 与 [inogate-6f-sky-lobby.test.mjs](../tests/stations/osaka/inogate-6f-sky-lobby.test.mjs) 实装 `UMEKITA SCOPE`、`TSUTAYA BOOKSTORE & STARBUCKS`、`SHARE LOUNGE`、`6F スカイガーデン` 露天庭院及东侧无障碍通道，经两轮 4K 审图 **15/15 PASS**。 |
| **Phase 2（PR #35 / `b819f49`）：KITTE 大阪 `B1 うめよこ`、东南下沉庭院、`1F–4F` 四层中庭、`2F` 朱红折纸檐篷、`4F–6F` 剧场层与双电梯** | 向 `references/` 补归档 37 份 KITTE B1–6F 平面图、电梯手册与实景照（`kitte-osaka` **65 份 / 31.75 MB**）；新建 [kitteB1Layout.ts](../src/stations/osaka/districts/west/kitteB1Layout.ts) / [kitteB1Art.ts](../src/stations/osaka/districts/west/kitteB1Art.ts)（`B1 うめよこ` 17 家 2026-12-15 实名店、标志发光灯环、裸露风管顶、10 家 Daily Mall 与东南下沉庭院，移除 `shoppingLanes.ts` 2 条旧占位排）、[kitteUpperLayout.ts](../src/stations/osaka/districts/west/kitteUpperLayout.ts) / [kitteUpperArt.ts](../src/stations/osaka/districts/west/kitteUpperArt.ts)（`4F` 餐饮与 1939 旧邮局橡木拼花 `AxCROSS` + 蓝色焦散壁画、`5F` 精致餐饮哑炭顶与三色条石地坪、`6F SkyシアターMBS` 40 级弧形白楼梯锚入连续 7F 夹层 + 64 段 LED 环 + `CAFE` + `1扉–4扉`、`GiGO Arcade Café` 红砖爱迪生灯吧台与 2×4 立式抓娃娃机群、`STARBUCKS` 与 `3F→4F→5F→6F` 成对扶梯）；延伸 `kitteLift` 至 **7 停层 `B1–6F`**、新增第 54 部 **`kitteSunkenLift`**（`B1–2F` 全景玻璃梯与 `2F` 东南连桥）、在 [kitte.ts](../src/stations/osaka/districts/west/kitte.ts) 重建 `2F` 立体折纸朱红檐篷与石板镶边并抬升 [west.ts](../src/stations/osaka/districts/west/west.ts) 中庭裁剪上限，新增 [kitte-b1-4f-6f.test.mjs](../tests/stations/osaka/kitte-b1-4f-6f.test.mjs)，经两轮 4K 审图 **15/15 PASS**。 |
| **Phase 3（PR #36 / `b2758d1`）：Grand Green 大阪 Park Tower `1F–2F`、South `3F`（`S1 蓮` / `GRANDTABLES` / 天桥）、North `3F JAM BASE` 与梅北绿境精修** | 向 `references/` 补归档 27 份 Grand Green 与 9 份梅北绿境实景照/轴测图（`grand-green-osaka` **61 份 / 21.52 MB**，`umekita-green-place` **19 份 / 7.09 MB**）；升级 [cityProfile.ts](../src/stations/osaka/city/cityProfile.ts) 抬升 `2ed9445d → 18` / `f0c33738 → 19.5` / `e5c9ed82 → 18.5`，在 [ggoLayout.ts](../src/stations/osaka/districts/umekita/ggoLayout.ts) / [grandGreen.ts](../src/stations/osaka/districts/umekita/grandGreen.ts) 镂空南馆 Park Tower `1F–2F`（7 处实测门洞 + B1 西 1 梯厅）并裁切三座 `2F→3F` 扶梯顶板与重叠木梁；延伸 `ggoLift`（`B1–3F`）与 `jamBaseLift`（`1F–3F`）、新增第 55 部 **`ggoParkTowerLift`**（西 1 `B1–3F`）并将全三部待机轿厢抬至 `y=24.0`；新建 [ggoSouthUpperLayout.ts](../src/stations/osaka/districts/umekita/ggoSouthUpperLayout.ts) / [ggoSouthUpperArt.ts](../src/stations/osaka/districts/umekita/ggoSouthUpperArt.ts) 实装 Park Tower `1F` 商业廊与 **华尔道夫大阪 `1F` Art Deco 入口与到达前厅**（`ホテル専用` 非公开）、`2F` V 桁架玻璃天桥 + 洞石通道 + **`パークタワーオフィスロビー`** 办公大堂（波纹墙、门禁 `A/B/C` 梯、`O1 ファミマ!!`、`S6 タリーズ プライムファイブ`）、South `3F` Gate Tower **`S1 うめきた温泉 蓮`**（橡木格栅梯厅、16 段弧形拱门、背光莲花徽、植生墙接待台与收费闸门 + **100% 露天蓝宝石无边温水泳池与池畔吧**）、Park Tower **`UMEKITA GRANDTABLES S2–S7`**（`RUTH'S CHRIS STEAK HOUSE` 位于 `ZARA` 正上方、`うな富士`、`澤むら`、`BRIANZA`、`わ美`、`天ぷら圓堂` 与封闭 `にじいろ保育園`）及封闭 `3F` V 桁架天桥；新建 [ggoNorthUpperLayout.ts](../src/stations/osaka/districts/umekita/ggoNorthUpperLayout.ts) / [ggoNorthUpperArt.ts](../src/stations/osaka/districts/umekita/ggoNorthUpperArt.ts) 实装北馆 `3F JAM BASE`（`J1–J2`、`J3 Blooming Kitchen` 弧形木吧与阶梯看台、`J4–J5 Blooming Camp` 接待与协作区、`J6` 玻璃展亭 + **1,214 m² 100% 露天木栈道观园露台**、`JAM-STUDIO 301–308`、裸露银风管与珊瑚红装饰、避开 `EV2` 2F 落脚的 `ESC2` 成对扶梯）；在 [greenPlaceLayout.ts](../src/stations/osaka/districts/umekita/greenPlaceLayout.ts) / [greenPlace.ts](../src/stations/osaka/districts/umekita/greenPlace.ts) 保持 `107` 号铺按 2026-12-15 实景闭店卷帘门，补齐 `2F/3F` 相机天花、`301 skai` 遮阳伞餐桌、`307 LA BODEGA` 琥珀灯槽、`305 うしごろ`/`302 THE PUBLIC PLUM` 细部与 `2F` 树柱吊牌；新增 [ggo-3f-park-tower.test.mjs](../tests/stations/osaka/ggo-3f-park-tower.test.mjs)，经独立两轮 4K 审图 **20/20 PASS** 与双端 `npm run check` 全绿。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #32 / 6957a9c）：大阪站城（OSC）Phase 6（最终章）— 大阪格兰维亚大酒店（Hotel Granvia Osaka）`1F` 完整大堂、可乘 `1F ↔ 19F` 五联直通高速电梯 `No. A–E` 与 `19F` 空中大堂（`y = 76`）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 22 份格兰维亚 `1F & 19F` 官方资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/south-gate-daimaru/`：归档官方 **`floor_1f_hotel_granvia_osaka_ja.png`**、**`floor_19f_hotel_granvia_osaka_ja.png`**、**`floor_overview_hotel_granvia_osaka_ja.png`**、**`brochure_hotel_granvia_osaka_202610.pdf`**（2026-10 设施手册）及 **18 张 2019–2026 室内外实景照**（覆盖 `1F` 西入口雨篷、大理石门厅、`CAFE & DINING IGNITE` 门面与中岛吧台、`ティーラウンジ` 樱桃木藻井与 `SEIKO` 六城钟、直通梯 `No. A–E`；`19F` 空中大堂全景、水都大阪前台与浪速锡器展柜、问讯岛台、北侧 `5+3` 电梯厅、`ラウンジ リバーヘッド` 肋拱天窗与水晶塔、`大阪 浮橋` / `しずく` 编织桧木格栅、`バー サンドバンク` 祖母绿光酒架、`フレンチ フルーヴ`、`スカイダイニング アブ` 与 `鉄板焼 季流`），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**963 份 / 399.94 MB**，`south-gate-daimaru` **135 份 / 37.90 MB** 全绿）。 |
| **`19F` 酒店塔全景幕墙切分与第 52 部电梯 `granviaExpressLift`（`1F ↔ 19F`）** | 升级 [southElevation.ts](../src/stations/osaka/station/southElevation.ts) 与 [southGate.ts](../src/stations/osaka/station/southGate.ts)，新增纯 Node 布局 [granviaExpressLiftLayout.ts](../src/stations/osaka/lifts/granviaExpressLiftLayout.ts) 与渲染 [granviaExpressLiftArt.ts](../src/stations/osaka/lifts/granviaExpressLiftArt.ts)：① 将 `southElevation.ts:granvia()` 塔楼实心核心于 `y∈[75.85, 81.80]` 精密切分为下/上双段，替换 `k=1,2` 南北不透明外墙为 `FrontSide` 通高全景幕墙（`y∈[76.045, 81.635]`、`opacity=0.18`、47 根立梃与高位横梁，零不透明背衬；东西端窗、四角塔墩、屋冠与 `118.64 m` PLATEAU 天际线及 `17F` 西露台 100% 不动）；② 清理 `southGate.ts:liftLobby()` 旧假墙/假门（保留 `'Granvia lift lobby'` 名称与地毯/木栅顶），由 `granviaExpressLiftArt.ts` 完整承建 `1F`（黑白根大理石门套、拉丝炭灰门、`No. A–E` 铭牌、洞石柱间四格胡桃木暖光灯龛、皇家紫导览折面）与 `19F`（通高哑黑门扇、横纹洞石柱与深铜呼梯灯槽、无缝暖洞石 `19F` 门楣、线性暖光顶槽）对称五联梯厅与实乘 Car `C` 豪华轿厢（胡桃木/香槟洞石/后视镜/2×2 发光藻井/活显 `1F`/`19F` LED 与 `20F–27F` 房卡读卡器）；全站电梯扩至 **52 部 / 53 轿厢 / 189 候梯点**，公共无过闸直通 `1F ↔ 19F`。 |
| **格兰维亚 `1F` 完整大堂与 `19F` 空中大堂（`y = 76`）全 6 家标志性餐厅/酒吧** | 新增纯 Node 布局 [granviaLayout.ts](../src/stations/osaka/districts/south/granviaLayout.ts) 与渲染 [granviaArt.ts](../src/stations/osaka/districts/south/granviaArt.ts)（严格共用 3 组 `OscSignAtlas`、14 名柜后接待/厨师/调酒师、12 处静立点与 6 枚地标锚点，全站 `484 <= 500`）：① **`1F`** 严格界于 `x <= -33.5`（零侵占大丸与既有通道）：步入式 **`CAFE & DINING IGNITE`**（竖纹发光象牙门楣 `ΨIψ`、可可浮雕砖柱配圆球壁灯、青铜框橱窗、焦糖褶皱卡座、14 盏乳白球吊灯中岛吧台与西北烘焙柜）、步入式 **`ティーラウンジ (Tea Lounge)`**（樱桃木藻井顶、叠块木柱、黄铜 `SEIKO` 六城世界钟、磨砂立方灯塔、开放式黄铜几何线框屏风与丝绒卡座）、`1F` 礼宾台与兰花瓶 / `フロントは19階です` 立牌、西/北/南大理石雕塑入口及三根皇家紫 (`#4b3468`) 花纹徽章包柱；② **`19F` 空中大堂（`y=76`、`6.0 m` 挑高，净高 `5.55 m`）**：南北全线无遮挡全景窗（北瞰 JR 大阪站大屋顶与梅北高楼、南望御堂筋与阪神夜色）、西厅水都大阪靛蓝波纹前台 + 香槟金斜撑 + 双座透光博物馆玻璃大阪浪速锡器展柜、黑镜藻井立体线框铜吊灯、衣帽间与陶瓷波浪墙、外币兑换机、北向全景长椅、3 台自动精算机、镂空铜网灯问询岛台、中北装饰性 `5+3` `21F–27F` 客室专用梯厅（丝绒隔离栏与房卡提示）及封闭式 `20F` 宴会大阶梯（青铜防滑条）；中轴步入式 **`ラウンジ「リバーヘッド」`（Lounge Riverhead）**（白色肋拱玻璃筒形天窗、拱脚铜壁灯、七层水晶光塔、焦糖皮椅与白布下午茶区）；以及全部 6 家步入式餐厅与酒吧：**`日本料理 大阪 浮橋` / `なにわ食彩 しずく`**（通高背光 3D 编织浅桧木格栅、室内白砂枯山水石庭、叠石盆景障子 vs 浅橡木金箔和纸）、**`バー「サンドバンク」`**（齐顶胡桃木线槽蜜色酒柜、`BAR SANDBANK` 铜牌、标志性 `#18c973` 祖母绿边光威士忌架、红木吧台与琥珀玻璃屏）、**`フレンチレストラン「フルーヴ」`**（酒红/午夜蓝暗纹桌布、梅紫餐椅与南向夜景窗）、**`スカイダイニング「アブ」`**（北向大屋顶全景窗、法式炭黑门墙、白釉小砖墙裙、黄铜多球吊灯与双自助餐岛）及 **`鉄板焼「季流」`**（双马蹄形不锈钢铁板台、悬浮哑黑圆穹排烟罩、绯红高背椅、竖杉木墙与红陶编织砖柱）。 |
| **统一接线、烘焙、12 处 4K 机位、两轮审图闭环与 Phase 6 专项回归** | 联动 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)（注册 `granviaExpressLift` 位于 `westCorridorLift` 之前）、[jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts)、[layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（注册 `granvia19fSkyLobbyCeiling`）、[district.ts](../src/stations/osaka/district.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+12 机位至 **530**）；重烘 `floors.json`（含 `19F y=76 gallery`）/ `station.nav` / `public.nav`；新增专项回归 [osc-phase6-granvia-1f-19f.test.mjs](../tests/stations/osaka/osc-phase6-granvia-1f-19f.test.mjs)（验证 52 电梯 / 189 停层 / `484 <= 500` 地名、`granviaExpressLift` `1F ↔ 19F` 双向实乘与非开门侧拒呼、`2F` 中庭 → `1F IGNITE` → 直通梯 → `19F` 空中大堂及全餐厅 0 过闸路由与 `floorLabel === '19F'`、`19F` 南北全景窗 0 不透明遮挡与 `17F` 西露台天顶无遮挡、4 组 `OscSignAtlas` / `0 DoubleSide` / `0` 合并共面 / `en` 零 CJK 及全 12 处机位可走与视线清零），同步更新 13 份电梯计数/公共梯数组测试（`south.test.mjs`、`sun.test.mjs`、`osc-phase0-levels-ui.test.mjs` 100% 原样全绿）；经独立只读 4K 巡检 14 机位两轮精修闭环清零全部艺术与构图细节（`Tea Lounge` 开放铜线框屏风、浪速锡器透光展柜、浮桥枯山水背墙与全层吊杆防浮空、`Bar Sandbank` 齐顶蜜色面板与祖母绿酒架、`Riverhead` 暖焦糖座椅、`IGNITE` 橱窗分梃与香槟镜、洞石门楣校色及 8 处机位取景）至 **14/14 0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #31 / 14817e4）：大阪站城（OSC）Phase 5 — 南门大楼 `LUCUA SOUTH` `10F–13F`（`LUCUA キャラクターズワールド`）、`9F 改装中` 围挡井道与 `14F–16F` 垂直对接</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 27 份 `LUCUA SOUTH 10F–13F` 资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/south-gate-daimaru/`：核对官方 `floor_{10,11,12}f_lucua_south_ja.webp` 与新增归档的 `floor_13f_lucua_south_ja.webp` 及 **26 张 2023–2026 室内实景与预热图**（覆盖 `10F` `THE★JOJO WORLD`/`IGGY CAFE`/`namco`/`GUNDAM HEAD LAB`/`GUNDAM CARD GAME`、`11F` `ちいかわパークストア`/`サンリオ ハローステージ`/`TAMASHII NATIONS`/`EVANGELION STORE`/`ナガノマーケット`/`STRICT-G`、`12F` `JUMP SHOP`/`PUPPET SUNSUN`/`NARUMIYA HAPPY PARK`/`STAR WARS`/`LEGO Store`/`ULTRAMAN STORE`、`13F` `Nintendo OSAKA`/`Pokémon Center OSAKA`/`ONE PIECE 麦わらストア`/`CAPCOM STORE & CAFE`/`ハリー・ポッター マホウドコロ`/`POP MART`/`トミカ・プラレール`/`SQUARE ENIX NEXUS "2026.12.23 OPEN"` 与 `10F–13F` 官方 `"coming soon"` 围挡），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**941 份 / 388.73 MB**，`south-gate-daimaru` **113 份 / 26.70 MB** 全绿）。 |
| **南门大楼 `10F–13F` 中空外壳、SE `corner()` 弧窗齐梁、跳停电梯延至 `14F/16F` 与 `8F` 吊顶开井** | 升级 [station.ts](../src/stations/osaka/station/station.ts)、[southElevation.ts](../src/stations/osaka/station/southElevation.ts)、[daimaruInteriorLiftsLayout.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts)、[daimaruInteriorLiftsArt.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsArt.ts) 与 [daimaruMidArt.ts](../src/stations/osaka/districts/south/daimaruMidArt.ts)：① 将南门大楼 `y∈[30.0,55.54]` 实心上盖重构为 `0.40 m` 轻薄外皮与北侧退台封口，封补 `14F` 西北退台屋面（`y∈[55.56,55.80]` 严格低于 `14F` 底板并净扣 `13F→14F` 东扶梯井口）；② 镂空 `southElevation.ts` `i=4..8` 东/中/西石材与玻璃背衬并在 SE 弧角 `corner()` 开启 `10F–13F` 真透光落地全景玻璃（保留 `9F` 与 `14F–15F` 不透明背衬），将窗间板 `k=4..8` 精准齐平于 `10F–14F` 楼板梁缝实现 `0` 悬空梁；③ 延伸东梯 `#7–10` 至 **`B2F–14F`（13 停层）**、南贯通梯 `#31–33` 至 **`B1F–16F`（14 停层，`10F–16F` 朝 `-Z` 开门）**，按实景跳停 `4F/5F` 与 `9F`，升级双列轿厢按键排布、中英日楼层索引牌、`LUCUA SOUTH` 冠头与全停层活显 LED（全站候梯点扩至 **187**，保持 `southLocalLift` 5 停直达梯 100% 不变）；④ 在 `daimaruMidArt.ts` `y=26` 精准裁空 3 处 `8F→10F` 扶梯吊顶与筒灯井口。 |
| **`LUCUA SOUTH 10F–11F`、`9F 改装中` 围挡过道井道与 `10F→11F` 扶梯** | 新增纯 Node 布局 [lucuaSouth1011Layout.ts](../src/stations/osaka/districts/south/lucuaSouth1011Layout.ts) 与渲染 [lucuaSouth1011Art.ts](../src/stations/osaka/districts/south/lucuaSouth1011Art.ts)：① 实装东/南/西 **6 组 `8F→10F` 与 `10F→11F` 成对扶梯**，为 `8F→10F` `7.0 m` 跨越段全包裹双语 **`9F 改装中 / 2027年春リニューアル予定`** 建筑围挡井道；② 还原 **`10F`** 步入式 **`THE★JOJO WORLD OSAKA`**（暗黑混凝土门廊、绯红壁龛与艺术碑）+ 明黄 **`IGGY CAFE`**（棋盘砖墙、高对比炭黑招牌与柜后咖啡师）、大型红门廊 **`namco`** 游艺厅（东门直视双面照明娃娃机群）、东北 2.2 m 机甲胸像 **`GUNDAM HEAD LAB`** 与蓝图墙、冰青顶棚 **`ガンダムカードゲーム公式ショップ`** 牌桌与万代集群（`BANDAI CANDY`/`ぬいこれ`/`一番くじ`）及南翼官方 `"coming soon"` 围挡；③ 还原 **`11F`** 深炭灰条灯天顶与浅暖灰地砖镶边：步入式 **`ちいかわパークストア`**（发光熊耳拱门、红砖护墙与并排朝东三色吉祥物圆台）、步入式 **`サンリオ ハローステージ`**（彩虹 LED 舞台、黑框三层扭蛋筒与哑光粉架背墙）、悬挑深灰圆顶 **`TAMASHII NATIONS STORE OSAKA`**（顶环柔光 + 6 盏嵌入式筒灯、双雕像座与发光玻璃柜）、**`EVANGELION STORE OSAKA`**（NERV 切角板与琥珀磨砂柱）、步入式 **`ナガノマーケット UMEDA`**、`STRICT-G`、双层 `ガチャワールド`、`SUKI PLACE` 及东北/东南 `"coming soon"` 围挡；共用 3 组 `OscSignAtlas` 打包图集（`0` 自定义透明材质、`0` 共面）。 |
| **`LUCUA SOUTH 12F–13F` 旗舰角色世界、`SQUARE ENIX NEXUS` 围挡与 `13F→14F` 对接** | 新增纯 Node 布局 [lucuaSouth1213Layout.ts](../src/stations/osaka/districts/south/lucuaSouth1213Layout.ts) 与渲染 [lucuaSouth1213Art.ts](../src/stations/osaka/districts/south/lucuaSouth1213Art.ts)：① 实装 **8 组 `11F→12F`、`12F→13F` 与 `13F→14F`（仅东/南双塔，西塔止于 `13F`）成对扶梯**，无缝对接既有 `14F` 餐饮层 `sunLayout.ts`（`tools.ts` 自动裁空 `14F` 楼板与顶底）；② 还原 **`12F`** 深炭灰顶棚：中央步入式 **`JUMP SHOP`**、东北 **`PUPPET SUNSUN STORE`**（齐顶天蓝云朵天棚、3D 白云、草坪地毯、复古红砖电视座与毛绒岛）、`NARUMIYA HAPPY PARK` / `しろたん`、远西步入式 **`STAR WARS STORE`**（拉丝枪灰顶棚与巨型洋红/琥珀 LED `STAR WARS` 灯碑）、西南步入式 **`LEGO Store`**（发光环形包豪斯吊灯、彩虹积木墙与凸点积木座）、吊杆悬吊猩红机翼与五角青星 **`ULTRAMAN STORE`**、桧木格栅 **`刀剣乱舞万屋本舗`**、`シルバニア`、`MINECRAFT` 与南翼 `"coming soon"` 围挡；③ 还原 **`13F`** 暖白画廊顶与灰橙悬吊标识：东南红柱旗舰 **`Nintendo OSAKA`**（光面红弧柱、发光背环、浅橡木地砖、4 座抽象圆台与 SE 弧形全景玻璃）、东北旗舰 **`Pokémon Center OSAKA`**（红/紫光面墙、暗晶入口与双色球中心展台）、南中 **`ONE PIECE 麦わらストア`**（黄门楣、吊帽灯、多色立体 **`O-N-E P-I-E-C-E`** 柜与满载货架）、西扶梯南 **`CAPCOM STORE & CAFE UMEDA`**（橡木门廊与钴蓝卡座咖啡馆）、西南 L 湾 **`ハリー・ポッター マホウドコロ`**（午夜星空顶、人字胡桃木地坪、哥特红木书柜与冬树）、西北纯白 **`POP MART`**、中央 `トミカ・プラレール`、`アンパンマン`、落地活动展台及远西黑曜石 **`SQUARE ENIX NEXUS "2026.12.23 OPEN"`** 预热围挡；共用 3 组 `OscSignAtlas` 打包图集。 |
| **统一接线、烘焙、16 处 4K 机位、多轮审图闭环与 Phase 5 专项回归** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（向 `daimaru8fMainCeiling` 传入 `lucuaSouth8to10Ramps`、向 `lucuaSouth11fMainCeiling` 传入 `lucuaSouth11to12Ramps` 并注册 `10F–13F` 全部相机天花）、[district.ts](../src/stations/osaka/district.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+16 机位至 **518**）；重烘 `floors.json` / `station.nav` / `public.nav`；新增专项回归 [osc-phase5-lucua-south-10f-13f.test.mjs](../tests/stations/osaka/osc-phase5-lucua-south-10f-13f.test.mjs)（验证 `#7–10` 13 停层 / `#31–33` 14 停层双列阈值 `>8`、`8F→10F→11F→12F→13F→14F→15F→16F` 连续公共 `0` 过闸寻路与 `floorLabel` 切换、`SQUARE ENIX NEXUS` 与 `10F–12F` `"coming soon"` 围挡碰撞、6 组 `OscSignAtlas` / `0 DoubleSide` / `0` 共面及全 16 处新机位可走与视线清零），同步更新 `station-interior-completion`、`osc-phase3`、`osc-phase4`、`map-and-zone` 与 `north-upper` 测试（`sun.test.mjs` 与 `south-lift.test.mjs` 100% 原样全绿）；经独立只读 4K 巡检 18 机位两轮精修闭环清零全部艺术/碰撞/构图细节至 **18/18 0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #29 / f9c1cfe）：大阪站城（OSC）Phase 4 — 南门大楼大丸梅田店 `6F–8F` 室内全层、`5F↔6F` 平层直通玻璃门廊、SE 全景展望廊与 `4F/5F 改装中` 井道</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 18 张大丸 `6F–8F` 及 `4F/9F` 改装资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/south-gate-daimaru/`：核对官方 `floor_{6,7,8}f_daimaru_umeda_ja.jpg`（`2026/11/17` 与 `2026/12/10` 版），新增 **18 张 2025–2026 室内实景照**（覆盖 `4F/9F` 改装公告导视、`5F` 时空广场南端 6F 门廊、`6F` `EXPO 2025` 官方店脉脉/「ありがとう」墙/室内陈列、`TOP TOY` 展岛与 Nommi 毛绒公仔、`HARBS` 门面与蛋糕柜、`7F` `アートギャラリーウメダ` 画廊与轨道射灯、`CACAO SAMPAKA` 门面/室内/SW 窗景、`8F` 高尔夫/男装走廊、`コーヒーサロン 蘭館` 圆拱门头及东南弧形幕墙外观），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**914 份 / 382.79 MB**，`south-gate-daimaru` **86 份 / 20.75 MB** 全绿）。 |
| **南门大楼 `6F–8F` 中空外壳、`5F↔6F` `5.90 m` 门廊、SE 真透光弧形幕墙、跳层电梯至 `8F` 与 `3F` 吊顶开井** | 升级 [station.ts](../src/stations/osaka/station/station.ts)、[southElevation.ts](../src/stations/osaka/station/southElevation.ts)、[stationFronts.ts](../src/stations/osaka/station/stationFronts.ts)、[daimaruInteriorLiftsLayout.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts)、[daimaruInteriorLiftsArt.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsArt.ts) 与 [daimaruLowArt.ts](../src/stations/osaka/districts/south/daimaruLowArt.ts)：① 将南门大楼实心上盖抬升至 `y=30.0`（保留 `9F–13F` 完整），重构 `6F–8F` 为 `<=0.40 m` 薄外皮并清零 `z=96.17` 隔墙、镂空西南咖啡凹室及东南弧角 `corner()` `y∈[17.80,30.20]` 全景玻璃幕墙（将 `k===3` 窗间板精准对齐 `7F/8F` 梁缝 `y∈[25.58,26.06]` 实现 8F 落地无遮挡全景，同时收紧 `station.ts`/`stationFronts.ts` 4 处旧时空广场 `y=18` 夹具筛选防止外溢至大丸 6F）；② 打通 `5F` 时空广场南端 **`5.90 m` 实穿玻璃门廊**（`x∈[-2.95,+2.95]`，拆除旧假背墙，保留外侧 `DAIMARU` 门头、灯箱与玻璃侧窗）；③ 将东梯 `#7–10`（`B2F–8F` 8 停层，`-X` 开门）与南扩建贯通梯 `#31–33`（`B1F–8F` 7 停层，`6F–8F` 朝 `-Z` 开门）延伸至 `8F`，按实景**跳停改装中的 `4F/5F`** 并在轿厢目录带与侧牌标注 `4F・5F 改装中 / Under Renovation`，全站候梯点扩至 **175**；④ 在 `daimaruLowArt.ts` `build3fCeilingAndLighting()` 精准裁空 `East/South/West_3F_6F` 3 处 `3F` 吊顶扶梯井口。 |
| **大丸梅田 `6F–8F` 全层室内、SW 旗舰咖啡、SE 弧形全景展望廊、9 组成对扶梯与 `4F/5F 改装中` 围挡井道** | 新增纯 Node 布局 [daimaruMidLayout.ts](../src/stations/osaka/districts/south/daimaruMidLayout.ts) 与渲染 [daimaruMidArt.ts](../src/stations/osaka/districts/south/daimaruMidArt.ts)：① 以 `style:'gallery'` 铺设 `6F/7F/8F` 全层（主厅 + 南扩翼 + 西南咖啡凹室 + 东南退台翼 + 12 顶点弧形玻璃全景多边形 + `6F` 时空广场衔接门槛），严保东西双梯厅、包裹 `southLocalLift` 直达核，并在 `8F` 预留 Phase 5 `8F→10F`（`9F 改装中`）3 处空井区；② 实装 **9 组成对 `3F→6F→7F→8F` 扶梯**（全站 **256 梯段 / 312 扶梯带**），并为三组 `3F→6F` `6.0 m` 跨越段加建全高哑光白/银灰/青绿 **`4F・5F 改装中 / 2027年春リニューアル予定`** 建筑围挡过道井道；③ 还原 **`6F`** `EXPO 2025` 步入式官方店（铜座 3D 脉脉雕像、黑钢框与「ありがとう」霓虹字）、`TOP TOY` 粉蓝渐变四面展岛与立体 Nommi 公仔、`Theory`/`UNTITLED`/`23区`/`INDIVI`/`Paul Smith`/`Y's`/`ZUCCa` 及西南步入式 **`HARBS`**（精致藤蔓花丝门楣、大理石拼花、LED 照明 6 款蛋糕柜、淡黄蛋糕盒、暖白/胡桃木藻井与 4 组水晶吊灯）；④ 还原 **`7F`** 东北步入式 **`アートギャラリーウメダ`**（浅灰抹灰墙、双黑轨射灯、4 幅策展画作与接待台后策展员）、`mofusand` 鲨鱼猫快闪岛、`COACH`/`Longchamp`/`Marc Jacobs`/`Tory Burch`/`POLO`/`MIKI HOUSE`/婴儿室/外商沙龙与西南 **`CACAO SAMPAKA`**（苦甜可可主墙、橡木竖格栅、照明巧克力柜、真皮餐椅与 SW 卷帘窗吧台）；⑤ 还原 **`8F`** 浅橡木地板与 `#1B2A4A` 深海蓝门楣高尔夫/户外/男装馆（`PEARLY GATES`/`adidas Golf`/`New Balance Golf`/`BOSS GOLF`/`LACOSTE`/`Columbia`/`AIGLE`/`Yohji Yamamoto`/`Porter`/`TUMI`/`Samsonite`/`REGAL`）、西南 **`コーヒーサロン 蘭館`**（`ExtrudeGeometry` 平齐圆拱暖象牙门廊、金色字牌、双红壁灯、室内绿色彩绘玻璃/画作/红丝绒坐席与核桃木蛋糕吧台）及无遮挡 **SE 弧形玻璃全景展望廊**与落地橡木长椅；全 3 层 + 围挡井道严格共用 4 组全 `FrontSide` `OscSignAtlas` 打包图集（0 共面新增）。 |
| **统一接线、烘焙、11 处 4K 机位、多轮审图闭环与 Phase 4 专项回归** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（向 `daimaru3fMainCeiling` 传入 `daimaruMid3to6Ramps` 并注册 `6F/7F/8F` 相机天花）、[district.ts](../src/stations/osaka/district.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+11 机位至 **502**）；重烘 `floors.json` / `station.nav` / `public.nav`；新增专项回归 [osc-phase4-daimaru-6f-8f.test.mjs](../tests/stations/osaka/osc-phase4-daimaru-6f-8f.test.mjs)（验证 `5F` 时空广场 ↔ `6F` 无缝步行与公共 `0` 过闸路由、`#7–10` 与 `#31–33` 跳停 `4F/5F` 及 `6F–8F` `-Z` 开门/非开门侧拒呼/LED 活显、`3F→6F→7F→8F` 多层寻路与层标演进、SE 展望廊与 SW 咖啡凹室可走、4 组图集 / `0 DoubleSide` / `0` 共面 / `en` 零 CJK 及全 11 处新机位可走与视线清零），同步更新 `station-interior-completion` 与 `osc-phase3-daimaru-b2-3f` 停层计数（`169 → 175`）；经独立只读 4K 巡检 13 机位两轮视觉精修闭环清零全部细节（SE 8F 窗间板对齐、6F 门廊内楣避让、TOP TOY/mofusand 端头招牌与立体公仔、脉脉抬升、HARBS 细藤花丝与暖顶、画廊/可可/兰馆柜后站位与平齐圆拱、机位防主角遮挡构图）至 **13/13 0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #28 / c10fd5a）：大阪站城（OSC）Phase 3 — 南门大楼大丸梅田店 `B2F–3F` 室内全层、CROST 四连口、JR `3F` 双入口与 3 座室内垂直电梯</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 23 份大丸 `B2F–3F` 资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/south-gate-daimaru/`：新增官方 **`floor_b2f_yamada_store_daimaru_umeda_202612.jpg`** 与 **22 张 2023–2026 室内实景照**（覆盖 2026 年 12 月新开 `B2F ヤマダストアー` 市集通道 / 有机蔬果柱 / 立食寿司 / 窑烤披萨 / 红酒试饮吧 / 咖啡烘焙 / 花艺角，`B1F ごちそうパラダイス` 西馆玻璃球吊灯甜品大厅 / 扶梯口 / 东馆 `D-Baguette` & `Starbucks Reserve`，`1F` 东翼 `ROLEX` / 西翼 `OMEGA`，`2F` 西南角 `STARBUCKS` 露台，`3F` `STAR JEWELRY` & `ROYAL ASSCHER`），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**896 份 / 375.77 MB**，`south-gate-daimaru` **68 份 / 13.73 MB** 全绿）。 |
| **南门大楼中空 `B2F–3F` 外壳、3F 双入口、CROST 四连口与 3 座大丸室内电梯** | 升级 [station.ts](../src/stations/osaka/station/station.ts)、[southElevation.ts](../src/stations/osaka/station/southElevation.ts)、[bridgeConcourseArt.ts](../src/stations/osaka/station/bridgeConcourseArt.ts)、[crostLayout.ts](../src/stations/osaka/districts/underground/crostLayout.ts)、[crostArt.ts](../src/stations/osaka/districts/underground/crostArt.ts) 与 [environment.ts](../src/stations/osaka/station/environment.ts)，并新增 [daimaruInteriorLiftsLayout.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsLayout.ts) 与 [daimaruInteriorLiftsArt.ts](../src/stations/osaka/lifts/daimaruInteriorLiftsArt.ts)：① 镂空南门大楼 `B2F–3F` 外壳与南扩翼，在 `3F` 南北连络桥北墙实开 **JR 南北连络桥口西/东双自动玻璃门入口**（`y=12`、`floorLabel === '3F'`，净避既有 JR 扶梯与电梯 `I`）并在 `southElevation.ts` 精准裁切立柱与吊顶净空；② 在 `B1F` CROST 中央南通道实开 **西/东共 4 处大丸直连出入口**（含西馆 `dmW1Rikuro` 玻璃门廊与东馆熟食入口），公共到公共路线 `0` 过闸；③ 新增 **3 座大丸低区室内公共电梯**——`daimaruEastLift`（`B2–3F` 5 停层）、`daimaruSouthExtLift`（`B1–3F` 4 停层贯通轿厢 `-Z/+Z/+Z/-Z`，严禁停靠 `B2F` 且拒绝非开门侧呼梯）、`daimaruShuttle34Lift`（`2F–3F` 2 停层），全站电梯扩至 **51 部 / 52 轿厢 / 169 候梯点**，均带待机实时楼层 LED。 |
| **大丸梅田 `B2F` 2026 ヤマダストアー与 `B1F ごちそうパラダイス` 全层实装** | 新增纯 Node 布局 [daimaruBasementLayout.ts](../src/stations/osaka/districts/south/daimaruBasementLayout.ts) 与渲染 [daimaruBasementArt.ts](../src/stations/osaka/districts/south/daimaruBasementArt.ts)：① 在原址实装 2026 年 12 月新开的 **`B2F ヤマダストアー（YAMADA STORE）`** 精品超市全区——木质条板顶与 8 通道有机蔬果/生鲜/烘焙货架、暖灯 **`立喰い寿司`** 吧台与立柱木框、现场 **`窯焼きピッツァ`** 烤炉与点餐台、西翼红酒试饮沙龙吧台、自家烘焙咖啡角与鲜花区，并通过 **3 组 `B2F↔B1F` 成对扶梯**及 `daimaruEastLift` 直连上下层；② 扩建 **`B1F ごちそうパラダイス`** 东西全厅——西馆甜品大堂悬挂多组玻璃球吊灯环廊、实装 **`りくろーおじさんの店`**（老爷爷芝士蛋糕）、`喜八洲`、`バトンドール`、`CLUB HARIE` 等实名甜品柜位并西/北双通 CROST，东馆重构 **`RF1`** 熟食岛、`D-Baguette` 烘焙、东入口阶梯与 **`STARBUCKS RESERVE`** 黑金吧台及东梯厅；全地下两层共 3 组全 `FrontSide` `OscSignAtlas` 图集（0 共面新增、严格保留既有阪神直连通道）。 |
| **大丸梅田 `1F–3F` 奢华名品、美妆主廊、珠宝免税核心与酒店前厅保护** | 新增纯 Node 布局 [daimaruLowLayout.ts](../src/stations/osaka/districts/south/daimaruLowLayout.ts) 与渲染 [daimaruLowArt.ts](../src/stations/osaka/districts/south/daimaruLowArt.ts)：① 实装 **`6` 组 `B1F↔1F↔2F↔3F` 室内成对扶梯**（`tools.ts` 自动裁空 `B1F/1F/2F/3F` 楼板与 `subgrade.json`，全站 **247 梯段 / 294 扶梯带**）；② 还原 **`1F`** 东翼暖金木饰与亮框门楣 **`ROLEX`** 精品店、西翼 **`OMEGA`** 与香水/珠宝沙龙、北门廊大丸导视，并 **100% 保留西侧大阪格兰维亚大酒店 `1F` 西前厅不动**；③ 还原 **`2F`** 亮白大理石美妆主廊（`DIOR` / `CHANEL` / `SK-II` / `SHISEIDO` / `YSL` / `ESTĒE LAUDER` 岛柜与背光灯盒）及西南角俯瞰街景的 **`STARBUCKS`**（实装手写风黑板菜单与木质长桌）；④ 还原 **`3F`** 国际奢牌与珠宝免税核心——西/南扩翼 **`PRADA`** 黑白格大理石地面与深墨绿展墙、**`GUCCI`** 南扩浅石柱廊、中央/东翼 **`STAR JEWELRY`** / **`ROYAL ASSCHER`** / **`4℃`** 珠宝弧柜（精细控制玻璃橱窗亮度零过曝）及东侧 **`Tax-Free`** 免税柜台；全 3 层共 3 组全 `FrontSide` `OscSignAtlas` 图集。 |
| **统一接线、烘焙、14 处 4K 机位、两轮审图闭环与专项回归** | 联动 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)、[jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts)、[layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（注册 `B2F`/`B1F`/`3F` 相机天花并清零所有 `B1→3F` 上行扶梯顶空）、[district.ts](../src/stations/osaka/district.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+14 机位至 **491**）；重烘 `floors.json` / `soffits.json` / `subgrade.json` / `station.nav` / `public.nav`；新增专项回归 [osc-phase3-daimaru-b2-3f.test.mjs](../tests/stations/osaka/osc-phase3-daimaru-b2-3f.test.mjs) 并同步更新 10 份既有电梯计数单测；经独立只读 4K 巡检 16 机位两轮审图清零全部视觉细节至 **0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #26 / 9289484）：大阪站城（OSC）Phase 2 — 北门大楼 LUCUA & LUCUA 1100 `7F–9F` → `10F` 上部室内商业层与 `6.0 m` 挑空 `9F` 旗舰</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 22 张 LUCUA `7F–9F` 室内照归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/lucua-osaka/`：新增 **22 张 2024–2026 室内实景照**（覆盖 `7F` `bills` / `KEYUCA` / `URBAN RESEARCH` / `WIRED CAFE`、`8F` `isetan Men's Style` / `SANWA COFFEE WORKS` / 2024 焕新全区 `無印良品 MUJI` / `どんぐり共和国` 龙猫与吉卜力角、`9F` `梅田 蔦屋書店` 6 m 椭圆书墙环廊 + `Starbucks` 书吧 + 霓虹 `SHARE LOUNGE` + `Camera Kitamura Apple ASP` + `LE GARAGE`、`梅田ロフト（LUCUA Osaka LOFT）` 旗舰 / `baseyard tokyo` / `LUCUA HALL`），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**873 份 / 371.32 MB**，`lucua-osaka` **166 份 / 35.23 MB** 全绿）。 |
| **中空 `7F–9F` 双翼外壳、4 部垂直电梯延伸至 `10F` 与 `6F` 吊顶开井** | 升级 [station.ts](../src/stations/osaka/station/station.ts)、[northElevation.ts](../src/stations/osaka/station/northElevation.ts)、[northRoof.ts](../src/stations/osaka/districts/north/northRoof.ts)、[carillonLiftLayout.ts](../src/stations/osaka/lifts/carillonLiftLayout.ts)、[carillonLiftArt.ts](../src/stations/osaka/lifts/carillonLiftArt.ts)、[lucuaInteriorLiftsLayout.ts](../src/stations/osaka/lifts/lucuaInteriorLiftsLayout.ts)、[lucuaInteriorLiftsArt.ts](../src/stations/osaka/lifts/lucuaInteriorLiftsArt.ts)、[lucua1100MidArt.ts](../src/stations/osaka/districts/north/lucua1100MidArt.ts) 与 [lucuaEastMidArt.ts](../src/stations/osaka/districts/north/lucuaEastMidArt.ts)：① 将北门大楼 `7F–9F` 双翼重构为中空外皮，保持 **`7F` 跨翼室外连廊双入口直连**，严格确保 **`8F`、`9F` 无跨翼天桥**，并在 `northRoof.ts` 为 `9F LUCUA HALL` 上方天顶围裙加设净空护栏避免遮挡；② 将全部 **4 部 LUCUA 垂直电梯延伸至 `10F`**——`carillonLift` 达 **12 停层（`B2–10F`）**并新开 `10F` 东馆 `z∈[-63.3,-60.5]` 独立梯厅直通 `LUCUA DINING`，`lucua1100Umekita`（`2F–10F`）、`lucua1100Atrium`（`1F–10F`）、`lucuaEastAtrium`（`2F–10F`）均补齐 `7F–10F` 井道、梯厅与实时待机 LED（全站 **48 电梯 / 158 候梯点**）；③ 切空 `6F` 西馆格栅顶（跳过 `x∈[-74.4,-65.6]` 4 条雪松挡板）与东馆 `y=22` 双井口供 `6F→7F` 扶梯净穿，并移除 `cameraCeilings.ts` 旧 `y=26` 占位房。 |
| **LUCUA 1100（西馆）`7F–9F` → `10F` 与 `6.0 m` 挑空梅田茑屋书店** | 新增纯 Node 布局 [lucua1100UpperLayout.ts](../src/stations/osaka/districts/north/lucua1100UpperLayout.ts) 与渲染 [lucua1100UpperArt.ts](../src/stations/osaka/districts/north/lucua1100UpperArt.ts)：① 沿中央核心续接 **`6F→7F→8F→9F→10F` 4 组成对扶梯**直连 `10F` 和之庭 / 餐饮区；② 还原 `7F` 南向俯瞰中庭与大屋顶的全景窗早午餐旗舰 **`bills`**（暖胡桃木卡座、吧台与落地桌椅）、西侧淡蓝渐变天棚 **`KEYUCA`** 及生活杂货群、`8F` 绅士定制精品廊 **`isetan Men's Style`**（深木书架与陈列台）与复古烘焙香咖啡馆 **`SANWA COFFEE WORKS`**；③ 打造 **`6.0 m` 高挑空 `9F` 梅田 蔦屋書店**：环绕整层椭圆动线的通高双层胡桃木书墙、落地阅读长桌与 **Starbucks 书吧**、明亮霓虹招牌 **`SHARE LOUNGE`** 共享沙龙、苹果官方授权维修中心 **`Camera Kitamura Apple ASP`** 及创意车库风格 **`LE GARAGE`**；全馆 3 组全 `FrontSide` `OscSignAtlas` 图集 + 4 个可搜地标锚点。 |
| **LUCUA 东馆 `7F–9F` → `10F`、2024 MUJI、吉卜力橡子共和国与 `6.0 m` 梅田 LOFT** | 新增纯 Node 布局 [lucuaEastUpperLayout.ts](../src/stations/osaka/districts/north/lucuaEastUpperLayout.ts) 与渲染 [lucuaEastUpperArt.ts](../src/stations/osaka/districts/north/lucuaEastUpperArt.ts)：① 沿东西双塔续接 **`6F→7F→8F→9F→10F` 8 组成对扶梯**直连 `10F LUCUA DINING`；② 还原 `7F` **`URBAN RESEARCH`**、面向 `7F` 连廊西玻璃窗的 **`WIRED CAFE`** 及 `UNBY GENERAL GOODS` 等潮流买手店；③ 还原 `8F` 2024 年全面焕新扩建的 **`無印良品 MUJI`**（明装暖木货架、原木长桌与全区亮白格栅）以及实景重建的 **`どんぐり共和国`（吉卜力官方商店）**（暖木树屋门廊、可近观龙猫巴士与 **`キキの看板`** 琪琪招牌）；④ 打造 **`6.0 m` 高挑空 `9F`** 旗舰群——亮黄黑招牌的 **`梅田ロフト（LUCUA Osaka LOFT）`** 文具/美妆/生活大店与内嵌 **Starbucks**、潮流次元策展空间 **`baseyard tokyo`** 及 220 m² 多功能活动厅 **`LUCUA HALL`**；全馆 4 组全 `FrontSide` `OscSignAtlas` 图集 + 4 个可搜地标锚点。 |
| **统一接线、烘焙、15 处 4K 机位、三轮审图闭环与专项回归** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（注册双翼 `7F–9F` 天花、`6F→7F` 扶梯升坡与 `10F` 钟琴梯厅天花）、[district.ts](../src/stations/osaka/district.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+15 机位至 **477**）；重烘 `floors.json` / `station.nav` / `public.nav`；新增专项回归 [osc-phase2-lucua-7f-9f.test.mjs](../tests/stations/osaka/osc-phase2-lucua-7f-9f.test.mjs)（验证 4 部电梯 `10F` 停层与公共路由、`7F` 跨翼免过闸与 `8F`/`9F` 严禁跨桥、`9F↔10F` 扶梯与电梯双通、`14F` 天空农园维持闭园、15 处新机位可走/视线清零及 `en` 零 CJK），并同步更新 3 份既有电梯/停层测试；经独立只读 4K 巡检 17 机位三轮审图清零全部细节（含 `9F LUCUA HALL` 天顶围裙护栏、`WIRED CAFE` 西侧玻璃碰撞墙、`UNBY GENERAL GOODS` 标识规范、`bills`/`MUJI`/`LOFT`/`SHARE LOUNGE` 机位取景）至 **0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #25 / 809715d）：大阪站城（OSC）Phase 1 — 北门大楼 LUCUA & LUCUA 1100 `1F–6F` 全层室内漫游与垂直交通</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 24 张 LUCUA `1F–6F` 室内照归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/lucua-osaka/`：新增 **24 张 2024–2026 室内实景照**（覆盖 1F `Atrium` 梯厅 / `LADURÉE` 廊道、2F `伊右衛門カフェ` / `SABON` / `Dior` / 东馆 `Starbucks` 门头、3F `@cosme OSAKA` 圆盘天花与美妆大赏墙 / `Atrium` 3F 梯厅 / `BEAMS` 门头、4F `isetan Closet` / `Pathfinder Xnobu` 挑空 / `RELAQUA`、5F `chano-ma` / `Disney Store` / `Shop in` / `Afternoon Tea LOVE&TABLE` / `DIESEL` 混凝土洞窟、6F `ABC-MART GRAND STAGE` / `mont-bell` / `OSHMAN'S` / `LUCUA OUTDOOR` / `sanrio house`），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**851 份 / 365.17 MB**，`lucua-osaka` **144 份 / 29.08 MB** 全绿）。 |
| **中空 `3F–6F` 双翼外壳、13 处实穿出入口与 4 部垂直电梯升级** | 升级 [station.ts](../src/stations/osaka/station/station.ts)、[atriumGallery.ts](../src/stations/osaka/station/atriumGallery.ts)、[atrium.ts](../src/stations/osaka/station/atrium.ts)、[northElevation.ts](../src/stations/osaka/station/northElevation.ts)、[stationFronts.ts](../src/stations/osaka/station/stationFronts.ts)、[skyCorridorArt.ts](../src/stations/osaka/station/skyCorridorArt.ts)、[bridgeConcourseArt.ts](../src/stations/osaka/station/bridgeConcourseArt.ts)、[tokiPlazaLayout.ts](../src/stations/osaka/station/tokiPlazaLayout.ts)、[tokiPlaza2026.ts](../src/stations/osaka/station/tokiPlaza2026.ts)、[atriumLiftArt.ts](../src/stations/osaka/lifts/atriumLiftArt.ts)、[carillonLiftLayout.ts](../src/stations/osaka/lifts/carillonLiftLayout.ts)、[carillonLiftArt.ts](../src/stations/osaka/lifts/carillonLiftArt.ts)，并新增 [lucuaInteriorLiftsLayout.ts](../src/stations/osaka/lifts/lucuaInteriorLiftsLayout.ts) 与 [lucuaInteriorLiftsArt.ts](../src/stations/osaka/lifts/lucuaInteriorLiftsArt.ts)：① 将北门大楼 `3F–6F` 实心裙楼重构为严格中空的外皮外壳（保持 `7F–9F` 及外立面轮廓完整），开启全部 **13 处 `3F`/`5F` 公共步行出入口**（3F 空中连廊西×2/东拐角×2/东主段×3/中庭西/中庭东、5F 时空广场西/东/中庭西北/中庭东北）及 5F `Afternoon Tea` 南向大屋顶观景玻璃窗，**4F 与 6F 严格保留中庭观景玻璃墙、无跨翼天桥**；② 将御堂筋侧钟琴梯 `carillonLift` 扩展至 **8 停层 `B2–6F`**（于 `3F–6F` 开凿向西直通 LUCUA 东馆的独立梯厅，三车位全配实时待机楼层 LED）；③ 新增 **3 座北门室内公共翼梯**——`lucua1100Umekita`（`2F–6F`）、`lucua1100Atrium`（`1F–6F`）、`lucuaEastAtrium`（`2F–6F`），全站电梯扩至 **48 部 / 142 候梯点**，均带待机活显 LED、双向出轿、非开门侧拒呼及严格公共网隔离。 |
| **LUCUA 1100（西馆）`1F–6F` 室内商街、中央交叉扶梯核与三层挑空** | 新增纯 Node 布局 [lucua1100MidLayout.ts](../src/stations/osaka/districts/north/lucua1100MidLayout.ts) 与渲染 [lucua1100MidArt.ts](../src/stations/osaka/districts/north/lucua1100MidArt.ts)：① 实装 `1F→2F→3F→4F→5F→6F` **5 组中央交叉成对扶梯核**（精准切空 `2F` 楼板与 `y=11.57` 西翼吊顶/肋梁/灯槽，保留 1F 柱网与 2F 主通道畅通）与 **`2F–4F` 中央三层挑空 `吹抜` + `3F` 西侧挑空**（橡木栏板、玻璃护栏与 2F 双组三环白光吊灯）；② 还原 `1F` 东侧 `手作市場 / isetan Seasonal Selection`、`2F` 白大理石 `isetan Urban Market` / `Dior BACKSTAGE · SHIRO` / `SABON` / `伊右衛門カフェ` / `Starbucks`、`3F` 步入式 **`@cosme OSAKA`**（哑光灰褐门头、黄点柱、重叠圆盘吊顶与满载 240 瓶彩妆的发光白方格美妆大赏墙）及 `CASETiFY` / `Maison Margiela` / `BAUM` / `Barbour` / `Aesop`、`4F` 暖灰水磨石 **`isetan Closet`** / 俯瞰挑空的 **`Pathfinder Xnobu`** / 12/1 新开 `isetan Accessories` 与东侧实景 **`※改装中` 四面围挡**、`5F` 步入式巴洛克拱门 **`Disney Store`**（玫瑰花环灰姑娘壁画、巴洛克展示台）与全白小上座 **`chano-ma`** / `CHARLES & KEITH`、`6F` 雪松格栅与橡木步道 **`LUCUA OUTDOOR from ALBi`**（雪松发光 **`mont-bell`** + 蓝熊 `Monta-Bear`、12/12 新开 **`OSHMAN'S`**、`Snow Peak`、`KEEN`）及西南角步入式 **`ABC-MART GRAND STAGE`**（哑光黑门头、银色金属条吊顶与双翼发光 5 层球鞋墙）；全馆 6 层共 6 组 `OscSignAtlas` 打包图集 + 6 个可搜地标锚点。 |
| **LUCUA 东馆 `2F–6F` 室内商街与东西双组扶梯塔** | 新增纯 Node 布局 [lucuaEastMidLayout.ts](../src/stations/osaka/districts/north/lucuaEastMidLayout.ts) 与渲染 [lucuaEastMidArt.ts](../src/stations/osaka/districts/north/lucuaEastMidArt.ts)，联动 [lucua.ts](../src/stations/osaka/districts/north/lucua.ts) 精准裁空 `2F` `y=11.094` 吊顶双井口与灯带：① 沿 `z=-71.41` 对齐既有 `1F↔2F` 落位东西双组 **`2F→3F→4F→5F→6F` 8 组成对扶梯塔**（西塔净让既有 `lucua` 2F 锚点 `(58,6,-72)` ≥2.0 m）；② 补齐 `2F` 暖象牙瓷砖通道与门头，还原 `3F` 步入式 **`BEAMS`**（香槟砂岩门头、发光磨砂玻璃天棚、马赛克石材地与蜂蜜橡木展柜）及 `JOURNAL STANDARD` / `LACOSTE` / `PAUL & JOE`、`4F` 步入式 **`TOMORROWLAND`** / **`EDIFICE`** 与东南角女性妆容休息区 **`RELAQUA`**（亮白 400mm 网格砖、垂直绿植墙配古铜字牌、6 席好莱坞补光镜台与深古铜褶帘）、`5F` 步入式粗粝灰泥混凝土洞窟 **`DIESEL`**（霓虹红招牌、混凝土展台与猩红烤漆陈列桌）及西南角景观茶馆 **`Afternoon Tea LOVE&TABLE`**（人字拼橡木门楣、直面大屋顶钢桁架的粉杏卡座、四足落地的橡木桌椅与面向时空广场入口的西向法式橱窗）、`6F` 2026 步入式 **`sanrio house`**（粉白条纹顶、2 座鼠尾草绿四层毛绒圆塔与粉色圆台）及亮粉白 **`PLAZA`** 旗舰店；全馆 5 层共 5 组 `OscSignAtlas` 打包图集 + 6 个可搜地标锚点。 |
| **统一接线、烘焙、14 处 4K 机位、审图闭环与专项回归** | 联动 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)、[jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts)、[layout.ts](../src/stations/osaka/layout.ts)、[tools.ts](../src/stations/osaka/tools.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)、[district.ts](../src/stations/osaka/district.ts)、[world.ts](../src/stations/osaka/world.ts)（含 5F 时空广场开阔层 `zone()` 保护）、[jrWaymarks.ts](../src/stations/osaka/signage/jrWaymarks.ts)（1F 北厅入口吊牌微调净避 `1F→2F` 扶梯）与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+14 机位至 **462**）；重烘 `floors.json` / `station.nav` / `public.nav`；新增专项回归 [osc-phase1-lucua-1f-6f.test.mjs](../tests/stations/osaka/osc-phase1-lucua-1f-6f.test.mjs) 并更新 9 份电梯计数/钟琴梯既有单测；经独立 4K 巡检 16 机位全量审图修复多轮细节（含 5F 大屋顶透景窗、咖啡椅腿接地、`@cosme` 背光墙、`Disney` 巴洛克门头、`mont-bell` 雪松招牌、`ABC-MART` 亮化与 3 车位钟琴梯 LED）至 **0 缺陷**。 |

</details>

<details>
<summary>上一轮（2026-12-25 PR #24 / a71ab10）：大阪站城（OSC）Phase 0 基础设施底座（20 导航层、南门本地层标、双列 UI 与 4K 共享渲染工具包）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **20 导航层扩张与南门大楼本地层标** | 升级 [layout.ts](../src/stations/osaka/layout.ts) 与 [world.ts](../src/stations/osaka/world.ts)：① 将全局 `levels` / `floorNames` 单一真源由 16 层平滑扩展至 **20 层**（完整保留全部 16 个既有标高，新增 `22:'6F'`、`29.5:'8F'`、`51:'13F'`、`76:'19F'`）；② 导出 `southGateFloor(p)`（限定南门大楼 `x∈[-64.5,61.5], z∈[61.0,122.5]`，映射 `18→6F, 22→7F, 26→8F, 33→10F, 39→11F, 45→12F`，精确排除时空广场 `z<61.0`、`y=12` 3F、封闭层 `y=29.5` 与 `13F–19F`），并按 `herbisFloor(p) ?? southGateFloor(p) ?? floorNames[floorIndex(p.y, p)]` 接入 `floorLabel(p)`，保留 HERBIS 优先级。 |
| **Detour 长距离寻路与 20 层/多停层双列紧凑 UI** | 升级 [route.ts](../src/core/route.ts)、[map.ts](../src/core/map.ts)、[game.ts](../src/core/game.ts) 与 [style.css](../src/style.css)：① 将 `NavMeshQuery` `maxNodes` 从 `49152` 提升至 Detour `uint16_t` `dtNodeIndex` 硬上限 **`65535`**（避免 `65536` 触发 `DT_INVALID_PARAM`），实测 B2 梅北 `track21` ↔ 17F `sunWest` 双向全通；② 当 `floorNames.length > 16` 时为 `#floors` 自动启用 `.cols-2` 2 列网格（保留反序 DOM 顺序与 `.active` `scrollIntoView({ block: 'nearest' })`，在 `1920×1080` / `1280×720` / `1024×640` / `390×844` 下零溢出且 `#zoom` 完整可见）；③ 当 `lift.levels.length > 8` 时为 `#lift-buttons` 启用 `.cols-2` 及 `#lift-choice.wide` 宽面板，保持 2–8 停层电梯原样式不变。 |
| **4K 共享渲染工具包、上层共享着色器与 3F 导览柱 2026 文本** | 新增 [oscSharedArt.ts](../src/stations/osaka/districts/oscSharedArt.ts)，升级 [environment.ts](../src/stations/osaka/station/environment.ts) 与 [bridgeConcourseArt.ts](../src/stations/osaka/station/bridgeConcourseArt.ts)：① `oscSharedArt.ts` 提供 `oscFloorVisibility`、`OscSignAtlas`、懒缓存 `oscRetailPbr()`、`addOscHoarding()`，全部通过 `onResetArt()` 彻底释放；② `environment.ts` 导出 `floorProgramCacheKey(y)` 使 `22, 29.5, 51, 76` 共用 `'station-paving-osc-upper'` 着色器变体；③ 更新 3F 南门花岗岩导览柱 `southgate-3f-granite-pillar-dir` 为 2026-12-15 真实分区并同步刷新 [southgate-3f-landing.jpg](umeda-progress/southgate-3f-landing.jpg)。 |
| **工具适配、烘焙与 Phase 0 专项回归** | 更新 [clearance.mjs](../tools/clearance.mjs) 回退层高上限 `70 → 76`；新增专项回归 [osc-phase0-levels-ui.test.mjs](../tests/stations/osaka/osc-phase0-levels-ui.test.mjs) 并更新 [hankyu-festival-plaza.test.mjs](../tests/stations/osaka/hankyu-festival-plaza.test.mjs)；完成 `npm run bake` 与全 6 项自动化门禁。 |

</details>

<details>
<summary>上一轮（2026-12-24 PR #23 / ede565b）：JR 大阪站站内精细化 Phase 5（最终收官：站台安全门/运维设施、11 番西挡风玻璃幕墙、东西延伸段/连桥声学顶、30 座实时联动信号机与大屋顶补完）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 12 张 Phase 5 实景照归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/jr-osaka-station/`：新增 **12 张 2020–2026 站台安全门、运维硬件、信号机与大屋顶实景照**（`2f_platform_1_2_kiosk_7eleven.jpg`、`2f_platform_3_4_overview_safety_2023.jpg`、`2f_platform_5_6_rope_aed_2023.jpg`、`2f_platform_7_8_rope_safety_2023.jpg`、`2f_platform_11_west_windwall_2024.jpg`、`2f_platform_rope_gate_open_osaka.jpg`、`2f_platform_rope_gate_closed_jrw_2024.jpg`、`2f_platform_itv_4screen_jrw_2025.jpg`、`2f_platform_mirror_departure_repeater.jpg`、`2f_platform_emergency_button_lamp_jrw.jpg`、`2f_platform_departure_signal_osaka.jpg`、`2f_great_roof_east_gable_south_column.jpg`），核实 2026 年 3/4 番昇降式绳门、1/2 番开放式 Kiosk、5/6·7/8 番撤亭改建及 11 座官方 AED 点位，同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（**827 份 / 357.92 MB** 全绿）。 |
| **3/4 番 2026 绳门、1/2 番活跃 Kiosk、全站运维/安全设备与 1,499 块横向盲道** | 升级 [rail.ts](../src/stations/osaka/rail/rail.ts)、[platformAmenitiesLayout.ts](../src/stations/osaka/rail/platformAmenitiesLayout.ts)、[platformAmenities.ts](../src/stations/osaka/rail/platformAmenities.ts) 与 [boardingArt.ts](../src/stations/osaka/rail/boardingArt.ts)：① 启用 **3 番与 4 番线 2026 昇降式绳门（`昇降式ホーム柵`）**（全站绳门覆及 `3, 4, 5, 8` 番）；② 实装 1/2 番活跃开放式 **`セブン-イレブン キヨスク 1番のりば`**（`kiosk12`，光滑白烤漆钢板、环绕三色条带、冷饮轻食橱窗、东端员工门与发光竖牌），移除已关闭/失实的 `kiosk56`/`kiosk78` 并按实景改建为 **`staffBooth56`（5/6 番 `駅員詰所`）**、**`controlCore78`（7/8 番 FR 排烟控制核心，并同步实装 `controlCore34`/`controlCore56`）** 及 2 组中段 `CURICO`（全站 **18 组**；零虚构 3/4·9/10 亭，零站台吸烟室）；③ 全 6 座高架岛配齐玻璃围护 **`駅員詰所`**（配值班台、双监控屏、广播台与台面座式红绿手旗）与 **34 组** 中段及东西延伸段候车长椅；④ 按构内图第 3 页在 1–11 番装齐 **11 座官方壁挂 AED 柜**与面向 `±X` 的 `+ AED` 侧牌、**105 处** `<=25 m` 紧急停靠按钮/对讲/面向 `±X` 的 `非常ボタン SOS` 侧牌/柱顶红灯，以及全 15 股道 **138 处** 顶部悬吊安全硬件（4 联竖屏 `ITVモニター`、发光琥珀色 `出発反応標識` 与哑光灰背壳/橙色前框 `安全確認用カーブミラー`）；⑤ 补齐全 8 岛 **1,499 块** `+Y` 法线朝上、高出地坪 `19 mm` 的横向黄色引导盲道（含西口电梯 `AA`/`V` 与 11 番电梯 `K` 绕井贯通），升级 **11/21/24 番特急分色排队与 `降車専用` 降车区** 及 **22/23 番 1–2 号车 `直通快速 8両`（`白△1・2`）** 乘车地贴。 |
| **11 番西挡风玻璃幕墙、东西延伸段/连桥声学顶、30 座活显信号机与大屋顶收官** | 升级 [platformRoof.ts](../src/stations/osaka/rail/platformRoof.ts)、[overheadLine.ts](../src/stations/osaka/rail/overheadLine.ts)、[trains.ts](../src/stations/osaka/rail/trains.ts) 与 [station.ts](../src/stations/osaka/station/station.ts)：① 重建 **11 番西段（`x∈[-181,-147]`）** 为透明钢化挡风玻璃幕墙 + 下段磨砂安全带 + 拉丝铝踢脚板配 JR 蓝带 + 碳灰/铝 H 型竖梃 + 连续顶部线形 LED；② 为东西延伸段（`|x|>88`）补齐悬吊发光站名牌（精确定位避开立柱检测射线）、双面车号灯箱（1/2/3/11/12 号车）、黄黑斜纹端头安全门/红灯及站外独立 **6 座不锈钢 FR 排烟立管（`排煙縦ダクト`）**；全站雨棚檐下补齐穿孔电缆桥架 + 线管、檐口天沟与立柱 `+X` 侧雨水管；3F 连桥下（3–11 番）新增微孔暖白声学吊顶块 + 线灯与桥缘收口梁（净避 `B3–B11` 电梯井）；③ 实装全 15 股道 **30 座由 `trainState()` 实时驱动的 JR 西日本三灯位出发/场内信号机**（`jr-signals-elevated` 22 座 / `jr-signals-umekita` 8 座，上绿/中黄/下红、`1出..24出` 与 `1場..24場` 编号牌、高架门架吊架与检修走道）及咽喉区电动转辙机 `転てつ機`、阻抗联结器、东海道/环状线公里标、东西引桥声屏障与 1 番南侧隔音栏板；④ 为大屋顶（`Dome roof` 严守 `180×41.62×101.44 m`）补齐 `x=±88` 东西山墙抗风 X 桁架、浅蓝玻璃抗风檐板与下弦高棚 LED 泛光灯，为南侧 14 根巨柱补齐横向连系梁、集水斗、Ø0.34 m 拉丝钢雨水管、柱墩及黄黑钢管防撞护笼。 |
| **统一接线、烘焙、11 处 4K 机位、像素闭环与 Phase 5 回归测试** | 联动 [world.ts](../src/stations/osaka/world.ts)（收紧 `platformShops` 触发半径 `5.5→3.5 m` 确保 1 番候车缘正确显示 `1 番站台`）与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+11 机位至 **448**）；重烘 `station.nav`；新增专项回归 [jr-phase5-platforms-signals-roof.test.mjs](../tests/stations/osaka/jr-phase5-platforms-signals-roof.test.mjs)（涵盖绳门 3/4/5/8、活跃 `kiosk12` 与零虚构亭/吸烟室、6 站务室/3 FR 核/18 贩卖机/34 长椅/11 AED/105 紧急单元/138 顶部安全硬件/1,499 块 `+Y` 法线盲道/升级地贴、11 番玻璃挡风墙/6 FR 排烟立管/连桥声学顶/30 座活显信号机/大屋顶山墙与 14 南侧雨水管及 11 处机位可走与视线清零），同步更新 3 份既有单测（`rail`、`station-interior-completion`、`boarding-art`）。 |

</details>

<details>
<summary>上一轮（2026-12-24 PR #22 / 9d441f2）：JR 大阪站站内精细化 Phase 4（梅北地下 B1/B2 未来车站、西口 B2 联络通道、三处 M2 夹层与御堂筋 9 号口）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 31 份 Phase 4 实景资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/jr-osaka-station/`：新增官方 **`floor_m2f_jr_osaka_dailyservice_shops.png`**（核实三处 M2 检票内洗手间位置并证实**不存在樱桥↔中央北侧 M2 横连廊**，据此拍板 Option A）与 **30 张 2023–2026 实景照**（覆盖梅北 B1 圆形灯盘吊顶、`JR WEST LABO` 14 m 水景墙 / 5 联 LCD / `SEASONS` 触控台、`トイレDX` 感应洗手间、`COLD+` 駅弁自贩机、`SPACER` 智能柜、可变数码导视与 `21・22` 扶梯门廊；B2 21 番线全高可变 PSD 顶带与 65" 竖屏、`94` 玻璃防烟门廊与蓝光护栏、赤白斜线柱与 `ご案内` 信息板、22/23 番站台与车挡；B2 西口通道与 B1 门廊；樱桥/中央/御堂筋三处 M2 与 `A-1 Bakery` / `QB HOUSE` / 11 番线大理石；御堂筋 9 号口门楣与壁面海报），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（815 份 / `355.04 MB` 全绿）。 |
| **梅北地下 B1 未来车站 `JR WEST LABO` 与 B2 21–24 番站台全面翻新** | 新增纯 Node 布局 [umekitaLaboLayout.ts](../src/stations/osaka/station/umekitaLaboLayout.ts) 与渲染 [umekitaLaboArt.ts](../src/stations/osaka/station/umekitaLaboArt.ts)，联动 [concourseFacilityLayout.ts](../src/stations/osaka/station/concourseFacilityLayout.ts)、[jrSoffits.ts](../src/stations/osaka/station/jrSoffits.ts)、[railProfiles.ts](../src/stations/osaka/rail/railProfiles.ts)、[loopDetails.ts](../src/stations/osaka/rail/loopDetails.ts) 与 [trains.ts](../src/stations/osaka/rail/trains.ts)：① 将 B1 3 分片圆形声学灯盘扩展覆盖 6,656 m² 闸内外全大厅（精准避开 `gardenLink` Grand Green B1 木梁廊、全部扶梯/电梯井与 `umekitaBank`），配拉丝银灰铝板网格顶与 LABO 浅橡木→哑光黑过渡顶；② 西轴实装 **14 m × 3.3 m `JR WEST LABO` 「水の都・大阪」** 流动光影巨幕、5 联同步 LCD 顶梁、木格栅立柱、`SEASONS` 触控台与橡木长椅；③ 退役错置通用 `umekitaPaidWestWC`，于 `AE/97` 西侧实装 **`トイレDX` 感应洗手间与哺乳室**（3 块空位 LCD 对应红/蓝/绿开放门廊、银杏叶灯柱、暖橡木婴儿室与 3 联可变数码导视），并补齐中轴可变数码龙门、`COLD+` 旅弁当可视自贩机 + 贴图 `CURICO`、闸内外 `SPACER / pikuraku` 智能柜 + `STATION WORK` 静音舱、`96` 旁壁挂 AED、闸外 AI 案内亭、6 根钛灰圆柱及 `21・22`/`23・24` 炭黑蓝光玻璃门廊；④ B2 站台实装 **`94–97` 全封闭玻璃防烟门廊**（`y=4.16` 宽黄门楣 + 外侧 `C`/`g` 区标、`0.90 m` 黄色围护与钴蓝 LED 扶梯光带）、**21 番线全高可变 PSD** 动态全彩 LED 顶带（`はるか`/`くろしお` 实时同步）+ 发光青色底条 + 红/琥珀/绿门态灯 + 65" 竖屏 LCD、**16 根中间结构柱**（赤白斜线顶箍 + 全高 `ご案内 Information` 信息板 + 嵌入式 `消火栓`）及 **22/23 番线西端液压 `車止め` 车挡**与红十字标识灯。 |
| **B2 西口↔梅北联络通道与 B1 `umekitaBank` 炭黑门廊精修** | 升级 [westTransferSigns.ts](../src/stations/osaka/signage/westTransferSigns.ts) 与 [westTransfer.ts](../src/stations/osaka/station/westTransfer.ts)：① 在 B2 换乘电梯 `AB`（`z=-63.05`）与 `AC`（`z=-115.25`）口补齐双面独立 `FrontSide` 无障碍吊牌（轮椅/电梯象形、`1F`/`B1` 与 `約60m` 换乘提示）；② 在 64 m 通道东/西/电梯隔墙实装 **7 块墙面距离牌**（`西口まで 約100m` / `うめきた地下口 約80m`）、**6 座嵌入式不锈钢消防栓/非常通报柜**（红灯顶标）、**9 只吸顶 CCTV 球机**与扶梯立柱急停按钮框；③ 紧贴既有机房轮廓实装 B1 梅北侧 **`umekitaBank` 炭黑金属门廊**（双侧竖向发光 LED、眼平 `B2 連絡通路` 铭牌、北向主门楣、南向斜顶下出廊楣板、避空双外侧吊杆与东西双侧转角导向墙）。 |
| **三处 M2 夹层全线焕新、23 面环状线海报与御堂筋 9 号口** | 新增纯 Node 布局 [m2AmenitiesLayout.ts](../src/stations/osaka/station/m2AmenitiesLayout.ts) 与渲染 [m2AmenitiesArt.ts](../src/stations/osaka/station/m2AmenitiesArt.ts)，联动 [jrCrossing.ts](../src/stations/osaka/station/jrCrossing.ts)、[midoLanding.ts](../src/stations/osaka/station/midoLanding.ts)、[midoExits.ts](../src/stations/osaka/station/midoExits.ts) 与 [jrEscalatorPosters.ts](../src/stations/osaka/signage/jrEscalatorPosters.ts)：① 严格遵循 **Option A（无虚构北侧 M2 横连廊）**，实装全部 **3 座检票内 M2 洗手间**（樱桥 M2 西墙、中央 M2 9/10 番北侧女厕与南侧男厕，严保 `jrMedia` 北大幅海报完整）；② 樱桥 M2 与中央 M2 103 m 长廊全面铺设密闭 `600×600` 哑光白格栅顶与圆形 LED、暖洞石/炭黑肋纹裙墙、中央白瓷砖 + 双排黄铜扶手 + 切角石柱、樱桥酒红圆角 `5・6`/`7・8`/`9・10` 包柱与弧形黄铜扶手、`U-1`/`S-2` 白色 ICOCA 寄存柜、7 组 CURICO、9 张候车长椅、7 块双面中廊吊牌、中央天蓝环状线地贴与 5 座活显数字钟；③ 升级南横廊 **`A-1 BAKERY since 1948`**（金琥珀全宽门楣、四层不锈钢面包柜与橡木冷柜）及御堂筋环状线 M2 **`QB HOUSE JR大阪駅店`**（银灰铝条板顶、背光 `ご利用案内 Guide` 候位灯板与 `ICOCA` 标识），补齐精确 **23 面** `大阪環状線集中シート23` B0 海报（44/46 侧壁 8 面 + 4 联背光展墙 + 北墙 3 面 + 樱桥/中央环状线口 8 面）；④ 将 **御堂筋 11 番线 M2** 翻新为黑白斜纹花岗岩地坪 + 白纹卡拉拉大理石墙面 + 双排黄铜扶手 + 3 张北陆海报 + 黑底 `11` 牌，全线更新为 2026 **`福井・金沢・富山（敦賀のりかえ 北陸新幹線）`**（全仓零 2024 年前 `金沢のりかえ`）；⑤ 升级 **御堂筋 9 号口** 为白色背光 `Osaka Metro | 梅田駅 9 出入口 | M 御堂筋線` 门楣、浅银倒角斜坡金属顶 + 连续双条荧光灯、抛光暖灰花岗岩侧壁及精确 **14 面** 官方阶梯壁面海报（`4 × H1030×W1456 mm + 10 × H697×W977 mm`）。 |
| **统一接线、烘焙、19 处 4K 机位与 Phase 4 回归测试** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)、[halls.ts](../src/stations/osaka/station/halls.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+19 机位至 **437**）；重烘 `station.nav`/`public.nav`；新增专项回归 [jr-phase4-umekita-m2.test.mjs](../tests/stations/osaka/jr-phase4-umekita-m2.test.mjs)，同步更新 4 份既有单测（`east-court-art`、`jr-finishes`、`map-and-zone`、`mido-landing-art`）。 |

</details>

<details>
<summary>上一轮（2026-12-24 PR #21 / 94c627e）：JR 大阪站站内精细化 Phase 3（CROST B1、西口 UMEST、御堂筋与南口补完）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 24 张 Phase 3 实景照归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/jr-osaka-station/`：新增 **24 张 2024–2026 实景照**（覆盖 B1 CROST 东西店铺 `SUIT SELECT`/`Anker`/`マツモトキヨシ`、`#67`/`#68` 扶梯、大丸 B1 中央南通道、樱桥地下街展墙、西口闸外 `UMEST 102/103/202–205`、`THE FOUNTAIN BOY` 与铭牌、西口闸内洗手间核 `87–89`/包柱/出口导视、西口–樱桥高架过街、南口闸机、2026 脸部识别地贴与低矮镜头横梁、2F 中庭 LUCUA 1100 西入口与南门 2F `#62` 扶梯），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（784 份 / `350.25 MB` 全绿）。 |
| **B1 樱桥 CROST 15 店、大丸 B1 中央南通道与樱桥地下街** | 新增纯 Node 布局 [crostLayout.ts](../src/stations/osaka/districts/underground/crostLayout.ts) 与渲染 [crostArt.ts](../src/stations/osaka/districts/underground/crostArt.ts)，拆除旧版 `crost` 实心体：① 实装 **15 家 2026 核实 CROST B1 商铺**（东翼 `SUIT SELECT`、`Anker Store`、`八百富写真機店` 等，西翼 `マツモトキヨシ`、`Hack le berry` 等）与壁挂红白 **AED 急救柜**，修正东西双向吊牌；② 新增 **`#67`、`#68`、`#69` 三组 1F↔B1 扶梯** 并打通 **`24.6 m` CROST↔大丸梅田 B1 中央南通道**（银灰细肋格栅顶、双层黄/白/黑顶悬导视、宝蓝 `No.1` 柱包、双侧玻璃 `ごちそうパラダイス` 与 `#67` 无缝拉丝银 `SOUTH GATE BUILDING` 门楣）；③ 樱桥地下街实装 **`42.45 m` `OSAKA 2026` B0 展墙**、**7 面双面吊旗**、嵌入式线性 LED 与防摩尔纹条纹水磨石地面。 |
| **JR 西口新迁 `EKIMARCHÉ UMEST`、`THE FOUNTAIN BOY` 与西口闸内/高架下** | 新增纯 Node 布局 [westGateLayout.ts](../src/stations/osaka/station/westGateLayout.ts) 与渲染 [westGateDetail.ts](../src/stations/osaka/station/westGateDetail.ts)、[umestWestArt.ts](../src/stations/osaka/station/umestWestArt.ts)，彻底移除错置于樱桥口的旧 `umest` 实心体与旧横幅并更新 [jrPassages.ts](../src/stations/osaka/station/jrPassages.ts) 导视为 `桜橋口・西口連絡`：① 将 **`EKIMARCHÉ UMEST` 全 8 单元（`101–103` 与 `201–205`）** 落位于 JR 西口严格未入闸公共区（北段 `101` Krispy Kreme、`102` Beard Papa's、`103` 赤福；未入闸东南角 `201` `7-Eleven Heart-in`；高架下砖红陶土柱廊 `202–205` 含 `203` HUB 与 `EKIMARCHÉ UMEST` 霓虹柱牌）；② 西口广场西侧还原荒木飞吕彦 Ø1.98 m 透光彩色玻璃球 **`THE FOUNTAIN BOY`** 与拉丝不锈钢地面铭牌；③ 1F 西口闸内补齐独立白色大理石洗手间/母婴核 **`87–89`**（炭黑立式图标板与盲道环线）、**10 组黄色 `1F 西出口` 包柱**与明亮 `西出口 West Exit` 悬梁；④ 打通四桥筋 **西口↔樱桥口高架下过街通道**（保留原生斑马线，配高架钢梁/铝檐、蓝白西口门廊与绿灯人行信号）。 |
| **御堂筋 2025 步入式 `麺家`、南口设施、2026 脸部识别闸机、2F 中庭、电梯 `U`、`#62` 扶梯与 1F 北大厅吊顶** | 新增 [midoSouthDetailsLayout.ts](../src/stations/osaka/station/midoSouthDetailsLayout.ts)、[midoSouthDetailsArt.ts](../src/stations/osaka/station/midoSouthDetailsArt.ts)、[southGateLiftULayout.ts](../src/stations/osaka/lifts/southGateLiftULayout.ts) 与 [southGateLiftUArt.ts](../src/stations/osaka/lifts/southGateLiftUArt.ts)，联动 [jrStandsLayout.ts](../src/stations/osaka/station/jrStandsLayout.ts)、[midoCases.ts](../src/stations/osaka/station/midoCases.ts)、[waterCurtain.ts](../src/stations/osaka/station/waterCurtain.ts)、[southGate.ts](../src/stations/osaka/station/southGate.ts)、[jrSoffits.ts](../src/stations/osaka/station/jrSoffits.ts)、[tools.ts](../src/stations/osaka/tools.ts) 与 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)：① 将御堂筋闸内 5 号铺 **`麺家 大阪店`** 改建为 2025 可步入式桧木格栅立食面馆（双触控食券机、暖帘开口与立食台），御堂筋南口闸外紧邻 `551 蓬莱` 新增 **`マネケン`**（让清 `x=120` 盲道主干）；② 南口大厅新增 **3 联活显 LED 发车屏**、**`6.4×1.8 m` Big Sheet**、博物馆射灯照明的 **`水の時計` 深青铜铭牌**与 **1st–5th 代大阪站历史展廊**；③ **3F 连络桥口 #7** 与 **B1 梅北地下口 #5** 实装 2026 粉/蓝 `顔認証専用` 地贴与低矮蓝色摄像头横梁；④ **2F 中庭** 补齐 **4 根玻璃洒水柱**、O-Vision 背侧灯箱与紧贴 `y=11.28 m` 顶棚的 **LUCUA 1100 2F 西入口**玫瑰粉门头；⑤ 新增全站第 **45 部**全景玻璃公共电梯 **南门电梯 `U`**（`B1/1F/2F` 含待机活显 LED、对向出轿与非开门侧拒呼）及直通 **`2F↔B1` 扶梯 `#62`**（同步切开 1F 楼板/吊顶与 `subgrade.json` 基底）；⑥ 封齐 **1F 北大厅密闭瓷板吊顶** 配暗槽灯带。 |
| **统一接线、烘焙、19 处 4K 机位与 Phase 3 回归测试** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[district.ts](../src/stations/osaka/district.ts)、[halls.ts](../src/stations/osaka/station/halls.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)、[world.ts](../src/stations/osaka/world.ts)、[places.ts](../src/stations/osaka/places.ts)、[stationLeases.ts](../src/stations/osaka/station/stationLeases.ts)、[concourseFacilities.ts](../src/stations/osaka/station/concourseFacilities.ts)、[jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+19 机位至 **418**）；重烘 `public.nav`/`station.nav` 与派生 JSON；新增专项回归 [jr-phase3-crost-west-mido-gates.test.mjs](../tests/stations/osaka/jr-phase3-crost-west-mido-gates.test.mjs)，同步更新 11 份既有单测。 |

</details>

<details>
<summary>上一轮（2026-12-24 PR #20 / 7da2748）：JR 大阪站站内精细化 Phase 2（1F 中央核心、Entrée Marché、Eki Marché 50 店与樱桥口闸内大厅）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 30 份 1F 站内 2024–2026 资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/jr-osaka-station/`：新增 `floor_1f_osc_travel_service_center_ja.jpg` 与 **29 张 2024–2026 实景照**（覆盖 1F 中央服务大厅西/南/北立面、`Travel Service Center OSAKA`、`みどりの窓口`、`Crosta 大阪`、中央东西走廊白肋拱顶与 `Entrée Marché` 伴手礼岛、中央闸内导视、Eki Marché 大阪 `エキマルひろば` / `With Green` / `BIO-RAL` / 厨房餐饮街 `R16 ロマン亭` & `R24 ハイサイ` / 熟食街 / `G02 7-Eleven`、Eki Marché 大阪口磨砂玻璃门廊与 IC 专用闸机、以及 1F 樱桥口闸内大厅与站务室），确立 2026 事实纠偏（`マネケン` 位于御堂筋南口而非中央商业厅；`エキマルスイーツ 大阪店` 位于樱桥口闸内；`G01 エキドンキ` 与 `R01 STARBUCKS` 位于 Eki Marché 西南角），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（760 份 / `348.30 MB` 全绿）。 |
| **步入式 1F 中央服务核心与中央口闸内大厅** | 新增纯 Node 布局 [centralServiceLayout.ts](../src/stations/osaka/station/centralServiceLayout.ts) 与渲染 [centralServiceHall.ts](../src/stations/osaka/station/centralServiceHall.ts)，并升级 [jrTicketing.ts](../src/stations/osaka/station/jrTicketing.ts)（新增 `centralTicketBanks()`）：① 移除旧 `stationService` 实心体，改建为可自由步入的玻璃服务大厅（统一炭黑 `#2c2e33` 门楣、铜胡桃木檐口、洞石壁柱与月牙壁灯、`y=4.20` 声学格栅顶）；西侧由北向南依次为 `日本旅行 TiS 大阪 + 外貨両替`、`? i Travel Service Center OSAKA`（天际线玻璃移门、黑白斜纹棋盘地砖、橙黑大阪观光局柜台与数字咨询台）与 8 台背靠背 `自動きっぷうりば`；南/东南步入式 `中央きっぷうりば / みどりの窓口` 配 7 席玻璃隔断窗口、绿座图标、3 块悬吊叫号屏、蓝（`5489/EX`）/绿（`みどりの窓口`）引导牌与 3 台东侧快捷售取票机；北侧依次为 `JR DotHealth`、红楣暖褐 `Crosta 大阪 手荷物一時預り所`（含价目板与行李架）、`お忘れ物承り所`、木格栅公厕门廊与寄存柜，新增 `centralMidori` 与 `centralCrosta` 公共锚点；② 1F 中央口闸内大厅补齐 5 组双面导视（含 M2 下黄色 `エキマルシェ大阪出口 →`）、落地 `JR大阪駅 駅スタンプ` 印章台（`centralStationStamp` 闸内锚点）、4 张候车长椅、2 组 CURICO 饮品机与回收箱、2 座壁挂 AED 柜与折页架。 |
| **可穿行 1F 中央商业厅 / Entrée Marché、中央白肋拱顶与东侧 7 m 通路** | 新增 [centralCourtArcades.ts](../src/stations/osaka/station/centralCourtArcades.ts) 并升级 [jrSoffits.ts](../src/stations/osaka/station/jrSoffits.ts)：① 移除旧 `entreMarche` 实心体，改建为东西/南北贯通的 1F 中央商业厅（金边白藻井顶 + 暖米抛光石砖），仅实装 2026 核实租户——`アントレマルシェ大阪店（おみやげ 7-ELEVEN Heart-in）`（银色波浪浮雕 `OSAKA Entrée Marché` 门头、3 座橡木伴手礼岛台、饮品冷柜与 4 通道 `¥ CASHIER`）、`551 蓬莱 JR大阪駅中央口店` 冷藏专卖（`centralCourtHorai` 锚点）、`OPAQUE.CLIP`、`ラ・パレット 大阪店` 与 `デリカフェ・キッチン 大阪`，严格清零非中央商业厅的 `マネケン` 与 `エキマルスイーツ`；② 补齐 `x∈[9.25,53)` 1F 中央大走廊白色细肋拱顶（顺应拱向无缝倾角）、暖磨砂连续灯槽与红木收边，精确裁空服务厅与商业厅天棚；③ 活化东侧 7 m 通路（石材走道、盲道、御堂筋玻璃墙壁灯/踢脚、5 块发光导览图与 4 组双面吊牌）。 |
| **可穿行 1F Eki Marché 大阪 50 店商街、IC 专用门廊与樱桥口闸内大厅** | 新增纯 Node 布局 [ekiMarcheLayout.ts](../src/stations/osaka/districts/station/ekiMarcheLayout.ts) 与渲染 [ekiMarcheArt.ts](../src/stations/osaka/districts/station/ekiMarcheArt.ts)，并升级 [jrTurnstiles.ts](../src/stations/osaka/station/jrTurnstiles.ts)、[jrWaymarks.ts](../src/stations/osaka/signage/jrWaymarks.ts) 与 [concourseFacilities.ts](../src/stations/osaka/station/concourseFacilities.ts)：① 移除旧 `ekiNorth`、`ekiMarket`、错置 `sakura` 实心块及临时过街门梁（保留 `umest` 供 Phase 3），构建全 50 单元 2026 核实租户室内街网（严格限于 `x∈[-81.8,-48.2]` 公共区、所有通道 ≥2.7 m，全覆盖蜂蜜橡木格栅顶与齐平 M2 过渡挡板）：核心 `エキマルひろば`（`ekiMaruHiroba` 锚点，黑钢橡木酒红斜纹柱 + 6 桌 12 椅绿植与 `R12 With Green`）、双通道穿行式 **`F17 BIO-RAL`**（`ekiMarcheBioral` 锚点，明装白色圆风管 + 轨灯 + 实木地板 + 阶梯三层有机蔬果台/橡木桶/真实冷柜）、厨房餐饮街 `R09–R24`（`R16 大坂かしわ飯 ロマン亭`、`R15 洋食 北極星`、`R24 沖縄食堂ハイサイ` 等黑框 3D 招牌与暖亮半开放餐饮内景）、熟食街 `F01–F19`、西南角就位搬迁后的 **`G01 エキドンキ`**（`ekiDonki` 锚点）与 **`R01 STARBUCKS`**（M2 边缘店招降高避让零裁切）、开放步入式 `G02 7-Eleven Heart-in`、西北卫生间/母婴/ATM 廊与闸口编织木 `?` 问讯台；② 修正 `エキマルシェ大阪口` `jrIcLanes()` 为全 **8 通道 IC 专用**，实装高对比竖纹磨砂玻璃 `エキ EKI MARCHÉ OSAKA` 门廊、无裁切转角双 LED 宣传屏、酒红主力店牌、古铜员工侧板、2 联活显发车屏与双面出入闸提示；③ 全面翻新 **1F 樱桥口闸内大厅**：密闭平白格栅顶与 5 座 M2→站台楼梯底斜板收口、真实尺度花岗岩拼砖、6 根天蓝 ICOCA 包柱与 `28°` 发光磨砂斜翼、西侧暖亮玻璃有人站务室与 ICOCA 充值机、核实落位于樱桥闸内的 **`エキマルスイーツ 大阪店`**（`ekiMaruSweets` 闸内锚点）、3 张橡木长椅、2 组 CURICO 售货机、楼梯间与高挑空活显发车屏及单面黄色 `桜橋出口` 宽牌。 |
| **统一接线、烘焙、13 处 4K 机位与 Phase 2 回归测试** | 联动 [stationLeases.ts](../src/stations/osaka/station/stationLeases.ts)、[shops.ts](../src/stations/osaka/districts/interiors/shops.ts)、[layout.ts](../src/stations/osaka/layout.ts)、[halls.ts](../src/stations/osaka/station/halls.ts)、[district.ts](../src/stations/osaka/district.ts)、[world.ts](../src/stations/osaka/world.ts)、[places.ts](../src/stations/osaka/places.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+13 机位至 **399**）；重烘 `public.nav`/`station.nav`；新增专项回归 [jr-phase2-1f-core-ekimarche.test.mjs](../tests/stations/osaka/jr-phase2-1f-core-ekimarche.test.mjs)（验证 5 处旧体清除、步入式中央服务核心、穿行中央商业厅与零 `マネケン`/`エキマルスイーツ`、东侧 7 m 通路、Eki Marché 50 单元与严格公共寻路不跨 `x=-48`、M2 净空、Eki Marché 口 8 通道 IC 专用与单次过闸、樱桥闸内 `ekiMaruSweets` 闸内不重过闸及全 13 处 4K 机位可走与视线清零），同步更新 4 份既有单测。 |

</details>

<details>
<summary>上一轮（2026-12-24 PR #19 / 8a3a0d5）：JR 大阪站站内精细化 Phase 1（垂直电梯全活显、3F 连络桥口与南门 2026 重构、5F 时空广场乃村翻新）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 33 份站内 2024–2026 资料归档** | 查阅并补齐 `references/osaka/01_osaka-station-city/jr-osaka-station/`：新增 `floor_3f_osc_info_officetower_ja.jpg` 与 **32 张 2024–2026 实景照**（覆盖 3F 连络桥口闸内/ICOCA 精算机/第二座北侧 Heart-in、南北连络桥双面吊牌/南门 2026 玻璃格墙/南门 3F 肋板银顶与花岗岩柱、中庭观光梯 B 井道与 3F 梯厅、5F 时空广场 2026 乃村翻新与 `Bar del Sole` 夜色露台），同步更新 `manifest.json` / `README.md` / `INDEX.md`，通过 `tools/refs.mjs audit`（730 份 / `339.42 MB` 全绿）。 |
| **垂直电梯活显、6 部连桥梯封顶、中庭 3F 停层与第 44 部公共电梯** | 升级 [jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts)、[atriumLiftLayout.ts](../src/stations/osaka/lifts/atriumLiftLayout.ts)、[atriumLiftArt.ts](../src/stations/osaka/lifts/atriumLiftArt.ts)、[atrium.ts](../src/stations/osaka/station/atrium.ts) 与 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)，新增 [southGateBridgeLiftLayout.ts](../src/stations/osaka/lifts/southGateBridgeLiftLayout.ts) 与 [southGateBridgeLiftArt.ts](../src/stations/osaka/lifts/southGateBridgeLiftArt.ts)：① 修复全部 23 组 `jrLiftArt` + 中庭梯 + 南门连络桥梯待机实时楼层 LED（随玩家所在楼层即时显示 `2F`/`3F`/`5F` 等）；② 将 3F 全部 6 部 `bridgeLifts`（`B1–B11`）井道由 `4.051 m` 加高至 `5.35 m`（`y=17.35`）配金属收口箍紧贴天棚；③ 扩展中庭观光梯至 **8 停层**（`B2/B1/1F/2F/3F/5F/7F/10F`，新增 `atriumLift3` 公共梯厅与 3F 东连廊直通门廊），以香槟石材壁柱、铝格栅与磨砂玻璃重塑 1F–10F 东井道面及南向 42.6 m 井道立面并补齐 3F/5F 亮敞吊顶与防剪裁栏杆收口；④ 新增第 **44 部**交互式电梯——**南门连络桥玻璃观光贯通电梯**（2F 南门大厅 `+Z` 开门 ↔ 3F 南北连络桥 `-Z` 开门，对向出轿、非开门侧拒呼）。 |
| **3F 连络桥口闸内大厅、南北连络桥与南门 2026 玻璃格墙** | 新增 [bridgeConcourseArt.ts](../src/stations/osaka/station/bridgeConcourseArt.ts) 并联动 [concourseFacilityLayout.ts](../src/stations/osaka/station/concourseFacilityLayout.ts)、[jrStandsLayout.ts](../src/stations/osaka/station/jrStandsLayout.ts)、[station.ts](../src/stations/osaka/station/station.ts)、[atriumGallery.ts](../src/stations/osaka/station/atriumGallery.ts)、[skyCorridorArt.ts](../src/stations/osaka/station/skyCorridorArt.ts) 与 [cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)：① 3F 闸内实装白色铝条板连续吊顶与线性 LED（净避椭圆顶与 6 部站台梯并移除穿顶斜撑）、6 根奶油石材/炭黑番线包柱、天蓝色 ICOCA 精算亭与 AED 柜、北侧第二座闸内 `7-Eleven Heart-in`（`id=4`，正对 `DELI CAFE Express`）、CURICO 饮品机/座椅与东侧站台俯瞰窗；② 公共南北连络桥新增 6 组双面吊牌（含宽幅双层北枢纽吊牌与避让扶梯的南主吊牌）、南段浅色声学圆灯吊顶、扶梯下触控问讯岛、东侧大理石展示墙、西窗座椅与消防栓/周边图柜；升级 `oscInfo3f` 综合问讯台（发光白门楣 + 三联蓝屏），以中空黑框玻璃门廊重塑 `LUCUA 1100 3F` 与 `オフィスタワー 14F–27F` 入口并切开 `atriumGallery` 3F/5F 东侧过梁；③ 实装 2026 南门紫红白背光玻璃格墙（含 `DAIMARU` / `LUCUA SOUTH` / `ホテルグランヴィア大阪` / `総合クリニック` / `Pokémon Center OSAKA` / `CAPCOM` / `Nintendo OSAKA`）、正面朝向藏蓝 `3F JR改札階` vs 鹅黄 `3F サウスゲートビル` 扶梯徽章、南门 3F 肋板银顶、花岗岩导览柱（`← 連絡橋・連絡橋口エレベーター`）与背光 `HOTEL GRANVIA OSAKA` 灯箱。 |
| **5F 时空广场 2026 乃村工艺社翻新、南散步道贯通与 Bar del Sole 夜色露台** | 新增纯 Node 布局 [tokiPlazaLayout.ts](../src/stations/osaka/station/tokiPlazaLayout.ts) 与渲染 [tokiPlaza2026.ts](../src/stations/osaka/station/tokiPlaza2026.ts)，并升级 [stationClocks.ts](../src/stations/osaka/station/stationClocks.ts)、[stationFronts.ts](../src/stations/osaka/station/stationFronts.ts)、[environment.ts](../src/stations/osaka/station/environment.ts)、[layout.ts](../src/stations/osaka/layout.ts)、[places.ts](../src/stations/osaka/places.ts) 与 [world.ts](../src/stations/osaka/world.ts)：① 布置 6 片人造草坪与深玄武岩收边、3 件圆垫雕塑座椅（阶梯红半球、黄拱门、浅蓝波浪）、16 张天然雪松厚板长椅、13 组灯柱雪松花箱、3 面绿框 `広場のご利用について` 告示牌与 4 组西栏杆发光海报箱；② 将银钟升级为 2026 三层八角水平木栅坐席底座配暖琥珀底灯；③ 升级 `Bar del Sole` 暖黄发光 `DEL SOLE` 门楣、意大利三色旗、酒红雨棚与 15 m 南扩草坪露台（17 套冬日桌毯/餐桌椅、8 棵上照橄榄树与低矮铜栏，严格仅保留 `Bar del Sole`，零 `英国屋`）；④ 拆除 `z=41.5` 旧栏杆将 5F 南散步道贯通至 `z=62` 大丸 6F 联络口（新增 `daimaru6fToki` 锚点，精确避开西侧 3F→5F 扶梯井并配玻璃围栏与目录立牌），升级南墙紫红蓝方格灯阵与青色 `DAIMARU` 标志，并补齐北侧 `とき 時空の広場` 双柱拱门、`5F` 扶梯徽章、`LUCUA 1100 5F` / `LUCUA 5F` 门头与 12 块东西俯瞰轨道图牌。 |
| **烘焙、15 处 4K 巡检机位与 Phase 1 回归测试** | 更新 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+15 机位至 **386**），重烘 `public.nav`/`station.nav` 与 `floors.json`；新增专项回归 [jr-phase1-lifts-3f-5f.test.mjs](../tests/stations/osaka/jr-phase1-lifts-3f-5f.test.mjs)（校验全部 25 组活显 LED、6 座连桥梯井道高度、中庭 8 停层与南门连络桥梯对向出轿/非开门侧拒呼、3F 闸内吊顶/ICOCA/北侧 Heart-in/2026 南门墙、5F 南散步道/零 `英国屋`/木栅银钟及全部 15 处机位），同步更新 9 份既有测试断言。 |

</details>

<details>
<summary>上一轮（2026-12-23 PR #18 / 2bb5d0f）：阪急百货梅田本店 9F 祝祭广场 2026 圣诞集市与 10F うめだスーク / HANKYU BEAUTY MAISON 深度建设</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 23 份 9F/10F 资料归档** | 查阅并补齐 `references/osaka/03_east-hankyu-chayamachi/hankyu-dept/` 官方 2026 9F/10F 日英楼层图、`christmas_market_2026_9f_hankyu_dept_ja.pdf` 及 **20 张带日期室内实景照**（`9f_festival_plaza_christmas_01~07`、`9f_hankyu_cafes_halls_01~07`、`10f_umeda_souq_balcony_01~03`、`9f_10f_hankyu_lifts_signage_01~03`），完成三大 2026 实景纠偏（平顶象牙白中庭 + 圆环灯架镜球；旧 `Café Le Pin` 撤店换为 `À le Loïc` / `丸福珈琲店` / `Starbucks Tea & Café`；10F 南区 2026-11-11 翻新为 `HANKYU BEAUTY MAISON`），通过 `tools/refs.mjs audit`（697 份全绿）。 |
| **共享契约、6 站直梯、大阶梯与双组 9F↔10F 扶梯** | 新增纯 Node 共享契约 [hankyuUpperLinks.ts](../src/stations/osaka/districts/south/hankyuUpperLinks.ts) 与连接艺术模块 [hankyuUpperLinksArt.ts](../src/stations/osaka/districts/south/hankyuUpperLinksArt.ts)：确立 `arcade` 对齐的 15 顶点安全内包络（距 `flagshipTower.ts` 中空裙楼壳体 ≥2.529 m）、`28 × 48 m` 中央挑空 `HANKYU_ATRIUM_VOID`、`9 m` 宽 9F→10F 祝祭广场大阶梯（附 Rapier 安全梯下填块）与コンコース/阪神侧两组 9F↔10F 成对扶梯（含不透光夹层围板、4 根阪急深梅紫 `#4a325c` 电梯引导立柱与 6 块双面 `hankyuDept` 吊牌）；扩展 [deptStoreLiftLayout.ts](../src/stations/osaka/lifts/deptStoreLiftLayout.ts) / [deptStoreLiftArt.ts](../src/stations/osaka/lifts/deptStoreLiftArt.ts) 使 `hankyuDeptLift` 升至 6 停层（`B2/B1/1F/2F/9F/10F`，全站候梯点 114 → **116**），9F/10F 门套实景还原奶油石灰石 + 深古铜竖槽柱 + 磨砂发光玻璃侧柱 + 暖琥珀过梁光条。 |
| **9F 祝祭广场、2026 圣诞集市、三家咖啡馆与文化翼** | 新增 [hankyu9fPlazaLayout.ts](../src/stations/osaka/districts/south/hankyu9fPlazaLayout.ts) 与 [hankyu9fPlazaArt.ts](../src/stations/osaka/districts/south/hankyu9fPlazaArt.ts)（`y=33, style:'gallery'`）：中庭布置 8 m 丝带镜球棱镜圣诞树 + 欧式旋转木马、大阶梯双侧 12 级砂岩看台坐席、白色串灯温室亭与红白/原木欧式木屋（广场 A–E 区 + 北/东催场 1–8 区含德国 `ケーテ・ウォルファルト`）、南壁炉塔下段与西常绿植生墙下段；周边实装 2026 核实三家咖啡馆（`à le Loïc PROVENCE`、`丸福珈琲店` 含复古木轮甜点车/藤编落地灯/JR 侧白梃夜景窗、`STARBUCKS TEA & CAFÉ` 含金赭色 `TEAVANA` 展示墙）、`阪急うめだギャラリー`、`阪急うめだホール`、`アートステージ` 与 `H2O サンタ`，配 22 名柜员与 33 处晚间访客停留点。 |
| **10F 梅田集市 Souq、Beauty Maison 与四层中庭上层建筑** | 新增 [hankyu10fSouqLayout.ts](../src/stations/osaka/districts/south/hankyu10fSouqLayout.ts) 与 [hankyu10fSouqArt.ts](../src/stations/osaka/districts/south/hankyu10fSouqArt.ts)（`y=39, style:'gallery'`）：环绕中庭洞口布置无框钢化玻璃 + 香槟金属俯瞰护栏（大阶梯口洁净开口）；北/东 `うめだスーク` 实装落地式伊东屋白色人字尖顶开放木作工坊与 ROMEO 试写台、`SPECIALTY COFFEE UNIR`、`スークパーク`、`セッセ・ミシン` 及西北 `ギフトサロン`；南区实装 2026-11 翻新 `HANKYU BEAUTY MAISON`（白大理石/黑曜石香槟金发光香水壁龛专柜）与东南封闭会员区 `クリスタルサロン`；并完整承建 `world y=39→50 m` 四层中庭立面（11F/12F 剧场包厢、四色深凹壁龛、南壁炉塔上段 + `Tie the Magic` 巨幅 + `6m×6m ART VISION` 巨幕与 11F→12F 斜扶梯、西植生墙上段 + 古铜双面 `阪急百貨店` 挂钟、`H umeda SOUQ` 发光招牌、4 面 `祝祭広場` 竖旗）及 `y=50 m` 暖象牙白平顶 + `8.5 m` 白色圆环灯架与银色镜球，配 24 名柜员与 32 处观景/逛店静立点。 |
| **16 层启用、地坪着色、相机净空与专项回归** | 联动 [layout.ts](../src/stations/osaka/layout.ts)（启用 `9F` 扩展至 16 层）、[tools.ts](../src/stations/osaka/tools.ts)（10F 自动裁切 `HANKYU_ATRIUM_VOID`）、[world.ts](../src/stations/osaka/world.ts)（7 枚新公共锚点 + 节日/咖啡声场）、[district.ts](../src/stations/osaka/district.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)（9F/10F 周边吊顶避空挑空与扶梯口）、[environment.ts](../src/stations/osaka/station/environment.ts)（9F 暖蜂蜜砂岩乱纹 + 10F 北/东桦木长条地板 + 10F 南暖白大理石，严格隔离 LUCUA 10F 餐饮层）、[style.css](../src/style.css)（16 层地图切层栏适配 720p）与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts)（+10 机位至 371）；重烘 `public.nav`/`station.nav` 与 `floors.json`；新增 [hankyu-festival-plaza.test.mjs](../tests/stations/osaka/hankyu-festival-plaza.test.mjs) 并更新 `dept-store-lifts` / `station-interior-completion` 回归用例。 |

</details>

<details>
<summary>上一轮（2026-12-23 PR #17 / 3c312f6）：北门大楼 LUCUA & LUCUA 1100 B1F 商业通道与 B2F 美食层深度建设</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **本地实景调研与 24 张 B1F/B2F 实拍归档** | 逐像素核查 `references/osaka/01_osaka-station-city/lucua-osaka/` 全部官方 2026 B1F/B2F 平面图，纠偏 B2F 东西翼真实分区（西翼 = `LUCUA FOOD HALL` 含 `Kitchen & Market` 15 店，中东/东翼 = `LUCUA バルチカ` 26 店）；定向补搜并归档 **24 张带日期 B1F/B2F 室内实景照**（`b2f_barchica_alley_01~06`、`b2f_lucua_foodhall_01~06`、`b1f_lucua_east_arcade_01~05`、`b1f_lucua1100_concourse_01~04`、`b1f_b2f_lucua_signage_lifts_01~03`），同步更新 `manifest.json` / `README.md` / `INDEX.md` 并通过 `tools/refs.mjs audit`（674 份全绿）。 |
| **共享契约、4 组 B2↔B1 成对扶梯与双电梯下延 B2** | 新增纯数据布局契约 [lucuaUndergroundLinks.ts](../src/stations/osaka/districts/north/lucuaUndergroundLinks.ts) 与渲染模块 [lucuaUndergroundLinksArt.ts](../src/stations/osaka/districts/north/lucuaUndergroundLinksArt.ts)，注册 4 组 `w=1.72, L=11.6 m` B2→B1 成对扶梯（远西/中西/中东/东）、不透光夹层扶梯井围裙（`world y = -7.68 → -6.02`）与 11 块双面 `umedaHangingSign` 吊牌；扩展 [atriumLiftLayout.ts](../src/stations/osaka/lifts/atriumLiftLayout.ts) / [atriumLiftArt.ts](../src/stations/osaka/lifts/atriumLiftArt.ts) 至 7 停层（`B2–10F`，`atriumLiftB2`）及 [carillonLiftLayout.ts](../src/stations/osaka/lifts/carillonLiftLayout.ts) / [carillonLiftArt.ts](../src/stations/osaka/lifts/carillonLiftArt.ts) 至 4 停层（`B2–2F`，`carillonLiftB2` + B2 四面独立石材井道），总停层由 112 增至 **114**。 |
| **B1F LUCUA 1100 西馆与 LUCUA East 东馆穿行商街** | 新增 [lucuaB1Layout.ts](../src/stations/osaka/districts/north/lucuaB1Layout.ts) 与 [lucuaB1Art.ts](../src/stations/osaka/districts/north/lucuaB1Art.ts)（`y=-6, style:'subway'`）：西翼实装 `GU` / `UNIQLO` 主力大卖场（4000K 冷白平顶、石材方柱、悬吊红蓝品牌立方灯箱）、东南角 `NATURAL KITCHEN &` 与 `McDonald's` 及直连 Grand Front / 梅北的北连廊；东翼填充既有南北通道间核心空带，完整落位 22 家 2026 实名店（`Kiehl's`、`Biople`、`PRESS BUTTER SAND`、`MAISON KAYSER`、`Soup Stock Tokyo`、`Lindt`、`3COINS OOOPS!`、内凹卫生间/ATM/`PERFUMATIC` 厅等），采用纯白错层悬浮灯箱天花、暖米白抛光水磨石地砖与中央黄盲道，严格避让既有 `z=-72/-97` 通道与双电梯净空。 |
| **B2F 西翼 LUCUA Food Hall & Kitchen & Market（15 店）** | 新增 [lucuaFoodHallLayout.ts](../src/stations/osaka/districts/north/lucuaFoodHallLayout.ts) 与 [lucuaFoodHallArt.ts](../src/stations/osaka/districts/north/lucuaFoodHallArt.ts)（`y=-12, style:'gallery'`, `x∈[-112,-16]`）：最西 `KITCHEN & MARKET (HANKYU OASIS)` 还原深灰工业裸顶＋银铝圆风管＋黑轨射灯、欧式暖棕乱拼石板地砖、红砖 `Meat Festa` 石窑灶与柴薪架、弧形蔬果岛与 `NUTREE` 坚果塔/圆盘徽章/编织篮架、橡木酒桶高脚餐席及零食圆台；东半采用浅橡木饰面黑缝吊顶与大尺浅米灰石砖，落位 `Starbucks Reserve Bar`、西南 6 家正餐店及中央 5 店甜品饮品岛，东缘 `x=-16` 全通衔接 Barchica。 |
| **B2F 中东＋东翼 LUCUA バルチカ Barchica（26 店）** | 新增 [lucuaBarchicaLayout.ts](../src/stations/osaka/districts/north/lucuaBarchicaLayout.ts) 与 [lucuaBarchicaArt.ts](../src/stations/osaka/districts/north/lucuaBarchicaArt.ts)（`y=-12, style:'gallery'`, `x∈[-16,126]` 宽西段＋东窄廊＋御堂筋侧东扩厅）：通铺东西向暖蜂蜜橡木长条木纹地砖、暖米白/木格栅＋深炭槽 2800K 吊顶与玻璃防烟垂壁，完整落位全部 26 家 2026 实名居酒屋与名店（`フレンチおでん「赤白」コウハク`、`徳田酒店`、`やきにく萬野`、`松葉`、`CRAFT BEER MARKET`、`銀座 篝`、`旧ヤム鐵道`、`人類みな麺類 Premium`、`宮崎酒場 ゑびす` 等）、2 处吸烟室、无障碍卫生间/婴儿护理室、东端炭黑门头与 26 店触控导览机，并配备 17 名柜台厨师与 25 处排队/候位点。 |
| **系统接线、地砖着色、相机净高与专项回归** | 联动 [layout.ts](../src/stations/osaka/layout.ts)、[world.ts](../src/stations/osaka/world.ts)、[district.ts](../src/stations/osaka/district.ts)、[cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)、[environment.ts](../src/stations/osaka/station/environment.ts) 与 [surveySpots.ts](../src/stations/osaka/surveySpots.ts) 接入 4 套地下模块、分区地砖着色器、B2 全域相机吊顶与 4 扶梯开孔、3 处餐饮声场与 10 处 4K 巡检机位；重烘 `public.nav`/`station.nav` 与 `floors.json`/`soffits.json`；新增 [lucua-underground.test.mjs](../tests/stations/osaka/lucua-underground.test.mjs) 并同步更新 `atrium-lift` / `carillon-lift` / `station-interior-completion` 回归用例。 |

</details>

<details>
<summary>上一轮（2026-12-20 PR #15 / 8f26536 + 2026-12-21 references/ 子模块）：JR 大阪站站内全域细节补齐与素材子模块建设</summary>

| 波次 / 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **Wave 1：1F/3F 主视线门面、商业街与站内设施** | 升级 [stationLeases.ts](../src/stations/osaka/station/stationLeases.ts) 与 [shops.ts](../src/stations/osaka/districts/interiors/shops.ts) 支持多面开放橱窗与暖石材背墙：`ekiNorth` 主面翻东直面 Eki Marché 大阪口（`洋食 北極星`、`牛たん炭焼 利久`、`回転寿司がんこ`、`博多もつ鍋 やまや`、`だし茶漬け えん`、`彩色ラーメン きんせい`、`ゴンチャ`），三面开放 `ekiMarket` 与 `entreMarche`，新增高架下美食街 `umest`（`串かつ 松葉`、`HUB`、`くくる`、`焼肉さつま`、`赤福`、`ビアードパパ`、`7-ELEVEN Heart-in`），消除 2F 北廊暗棕色服务背墙；[jrTicketing.ts](../src/stations/osaka/station/jrTicketing.ts) 为中央服务大厅南/北/东三面补齐石材壁柱、三跨柱间居中 JR 路线/番线灯箱、ATM 外币兑换与不锈钢寄存柜；[jrSoffits.ts](../src/stations/osaka/station/jrSoffits.ts) 与 [jrPassages.ts](../src/stations/osaka/station/jrPassages.ts) 扩展 Eki Marché / 中央闸内 / 樱桥 / 西口木格栅吊顶与 6 组双面悬吊导视；新增 [concourseFacilityLayout.ts](../src/stations/osaka/station/concourseFacilityLayout.ts) / [concourseFacilities.ts](../src/stations/osaka/station/concourseFacilities.ts) 补齐 Eki Marché 与 UMEST 入口门楣及 1F/3F/B1 闸内精算机、寄存柜、木格栅洗手间门廊与座椅；[skyCorridorLayout.ts](../src/stations/osaka/station/skyCorridorLayout.ts) / [skyCorridorArt.ts](../src/stations/osaka/station/skyCorridorArt.ts) 实装 3F 大阪站城综合问讯台并升级 LUCUA / LUCUA 1100 3F 玻璃门廊。 |
| **Wave 2：无障碍电梯网全闭环（41 → 43 部，101 → 112 停层）** | 联动 [atrium.ts](../src/stations/osaka/station/atrium.ts)、[atriumGallery.ts](../src/stations/osaka/station/atriumGallery.ts)、[northRoofLayout.ts](../src/stations/osaka/districts/north/northRoofLayout.ts)、[atriumLiftLayout.ts](../src/stations/osaka/lifts/atriumLiftLayout.ts) 与 [atriumLiftArt.ts](../src/stations/osaka/lifts/atriumLiftArt.ts) 清除北楼中庭南侧活化井道内 `y=27` 的静态幽灵轿厢，切开 5F/7F 门洞与廊架并扩停至 6 层（`B1/1F/2F/5F/7F/10F`）；新增第 42 部 [南门太阳广场电梯（1F/2F/14F/15F/16F）](../src/stations/osaka/lifts/southLocalLiftLayout.ts) 彻底消除 15F 太阳广场无障碍盲区；在 [inogateLiftLayout.ts](../src/stations/osaka/lifts/inogateLiftLayout.ts) / [inogateLiftArt.ts](../src/stations/osaka/lifts/inogateLiftArt.ts) / [inogate.ts](../src/stations/osaka/districts/west/inogate.ts) 活化第 43 部 INOGATE 1F–2F 中心穿梭梯（与两侧古铜门扇毫米级齐平）；延伸[梅北绿境电梯至 B1](../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts)（`B1–3F`）与[大丸中央电梯至 B1](../src/stations/osaka/lifts/terminalLiftLayout.ts)（`B1–2F`）；在 [jrLiftArt.ts](../src/stations/osaka/lifts/jrLiftArt.ts) 将梅北 B2 站台电梯井道封顶至 `4.62 m` 消除顶部 `0.57 m` 接缝。 |
| **Wave 3：JR 大阪站 8 座站台全线升级** | 新增 [platformAmenitiesLayout.ts](../src/stations/osaka/rail/platformAmenitiesLayout.ts) 与 [platformAmenities.ts](../src/stations/osaka/rail/platformAmenities.ts)，在全部 8 座站台安全净空内实装 **7 座空调玻璃候车室**（3/4、5/6、7/8、9/10、11、21/22、23/24 番，内配木长椅与顶灯）、**2 座干线站台亭**（5/6 番 `7-Eleven Heart-in`、7/8 番 `麺家・キヨスク`）与 **16 组 CURICO ICOCA 饮品机+三分类回收箱**；[boardingArt.ts](../src/stations/osaka/rail/boardingArt.ts) 将 3–10 番地贴升级为 JR 神户/京都蓝橙与宝塚线黄色双列脚印排队带及黄色 `降車エリア` 降车区；[platformMarkers.ts](../src/stations/osaka/rail/platformMarkers.ts) 将动态特急座席 LED 扩展至 3、21、24 番（保留 11 番雷鸟号与 21 番机场门楣），新增 1/2 番 4 号车与 6/7 番 5 号车粉色 `女性専用車` 吊牌及全 15 番线轨道侧 `停止位置目標` 标牌；[loopDetails.ts](../src/stations/osaka/rail/loopDetails.ts) 将梅北地下 21–24 番立柱导向升级为 `+X`/`-X` 双面（`-X` 侧避让红色紧急按钮箱）。 |
| **Wave 4：LUCUA 1100 1F 与 B1 地下连廊 / 大丸 B1** | 新增 [lucua1100GroundLayout.ts](../src/stations/osaka/districts/north/lucua1100GroundLayout.ts) 与 [lucua1100Ground.ts](../src/stations/osaka/districts/north/lucua1100Ground.ts)，沿北大厅 1F 柱网实装东西两座双面玻璃展馆（`isetan Seasonal Selection`、`サンリオ`、`SHOLAYERED`、`LeSportsac`、`よーじや`、`AYANOKOJI`、`THE BODY SHOP`、`FamilyMart`），中央 `5.2 m` 穿廊精准对齐两柱之间直通 JR 高速巴士 3 号站台，并补齐 2F LUCUA 1100 西入口悬吊门楣；[station.ts](../src/stations/osaka/station/station.ts) 延伸 2F 西侧吊顶封补 `z∈[-78,-72.3]` 露天缝隙；[stationLeases.ts](../src/stations/osaka/station/stationLeases.ts) 填补 `hanshinNorth`/`hanshinSouth` 大丸梅田 B1 `ごちそうパラダイス` 8 家实名食品品牌；新增 [stationUnderpass.ts](../src/stations/osaka/districts/underground/stationUnderpass.ts) 为中央北 B1、樱桥 CROST 与大丸 B1 通道补齐建筑灯带吊顶、6 处入口门楣与 8 组双面吊牌；同步固化 [station-interior-completion.test.mjs](../tests/stations/osaka/station-interior-completion.test.mjs) 与 14 处 4K `surveySpots.ts` 机位（全库 **351 机位**）。 |

</details>

<details>
<summary>上一轮（2026-12-20 多站四层模块化架构重构与行为等价验收，基线 b09d32c）</summary>

| 专题 | 重构内容与涉及模块 |
| --- | --- |
| **多站契约与静态资源隔离** | 新增 [station.ts](../src/core/station.ts) 与 [assets.ts](../src/core/assets.ts) 定义 `StationManifest`、`StationAssetPaths`、`StationAudioConfig`、`StationToolsAdapter` 与 `DeviceHooks`；选站页 [menu/index.ts](../src/menu/index.ts) 支持按站点动态预览背景；将 `public/` 彻底拆分为 `public/shared/` 与 `public/stations/<id>/`。 |
| **4+1 跨站运行时与 `src/kit/` 工具箱** | 将原大阪专属多线程代码抽离为跨站 `src/core/runtime/`；新建跨站建站工具箱 `src/kit/`，各站共享数据驱动的 `loading.worker.ts` 与 `render.worker.ts`，仅自持极薄的 `workers/device.worker.ts`。 |
| **大阪站蓝图化与东京/新宿标准骨架** | 将大阪站 280+ 平铺文件按标准蓝图归类，收口电梯至单一真源 [lifts/index.ts](../src/stations/osaka/lifts/index.ts)；预置 [src/stations/tokyo/](../src/stations/tokyo/README.md) 与 [src/stations/shinjuku/](../src/stations/shinjuku/README.md) 空骨架（`enabled: false` 零进包）。 |
| **站无关 CLI、测试分层与架构守门** | 抽离公共导航烘焙库 [navBake.mjs](../tools/lib/navBake.mjs) 与多站参数解析器 [stations.mjs](../tools/stations.mjs)；新增 [architecture.test.mjs](../tests/core/architecture.test.mjs) 与 [station-contract.test.mjs](../tests/core/station-contract.test.mjs) 自动守卫四层依赖与站点契约。 |

</details>

<details>
<summary>上一轮（2026-12-20 PR #14）：北门大厦 3F 室外空中连廊全线贯通、钟琴广场 2F→3F 开放式楼梯与第 41 部公共电梯（fade763）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **钟琴广场 2F→3F 东南开放式楼梯与 3F 东观景平台** | 新增 [skyCorridorLayout.ts](../src/stations/osaka/station/skyCorridorLayout.ts) 与 [skyCorridorArt.ts](../src/stations/osaka/station/skyCorridorArt.ts)，配合 [carillonLayout.ts](../src/stations/osaka/districts/north/carillonLayout.ts)、[northElevation.ts](../src/stations/osaka/station/northElevation.ts) 与 [halls.ts](../src/stations/osaka/station/halls.ts)：在 2F 钟琴广场东南弧形玻璃护栏露台新建直上 3F 东观景平台的开放式步梯（暖琥珀灯带中央不锈钢扶手 + 玻璃侧板），切分 LUCUA 东南幕墙 3F 底层骑楼并平齐 4F 以上悬挑，可由 3F 平台直视 11 番站台、股道列车与车站大屋顶。 |
| **北楼 3F 东/西空中连廊全线贯通与公共设施** | 联动 [station.ts](../src/stations/osaka/station/station.ts)、[atrium.ts](../src/stations/osaka/station/atrium.ts)、[atriumGallery.ts](../src/stations/osaka/station/atriumGallery.ts)、[platformRoof.ts](../src/stations/osaka/rail/platformRoof.ts)、[environment.ts](../src/stations/osaka/station/environment.ts) 与 [cameraCeilings.ts](../src/stations/osaka/station/cameraCeilings.ts)：沿北门大厦 3F 南侧贯通全线公共高架连廊（浅/深灰横向分带铺砖、1.54 m 轨道侧防风玻璃护栏、白色挑檐圆灯与连续盲道），在 3F 东段检票外北侧实装投币寄存柜与木格栅洗手间门廊并打通 `x=16.24` 3F 中庭东门廊；在 3F 西段衔接 3F 南北连络桥并补齐中段洗手间与 OSC 双面导视牌，11 番站台雨棚北侧衔接处转为平顶无干涉。 |
| **西端风向之庭 2F→3F 室外步梯与第 41 部公共电梯** | 在 3F 西端角落平台新增下往 2F 风向之庭 / INOGATE 大阪的室外步梯与 2F 独立落脚平台（保留 2F 北大厅 `x=-120` 既有转角护栏），并实装第 41 部交互式电梯——**北楼西侧公共电梯（1F–2F–3F，3 个新候梯点，全图 101 个候梯点 / 297 个可搜地名）**；新增 [sky-corridor.test.mjs](../tests/stations/osaka/sky-corridor.test.mjs) 专项契约测试与 9 处 4K `survey.mjs` 机位（全库 **337 机位**）。 |

</details>

<details>
<summary>上一轮（2026-12-20 PR #13）：40 部交互式电梯大满贯、实时列车时刻/换乘指引与 2D 地图路线预览（e28d4d0）</summary>

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **6 部核心商业与枢纽电梯（34 → 40 部，81 → 98 候梯点）** | 新增 6 部严格隔离于 JR 闸外的交互式公共电梯（全图达 **40 部电梯 / 41 台轿厢 / 98 候梯点 / 291 地名**）：<br>1. [梅北 Green Place 1F–3F 观光电梯](../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts)（无缝融入绿叶广场既有 3.5 m 玻璃观光井道 `cores[0]`，连通 1F 公园地面、2F 美食餐饮廊与 3F 屋顶露台）；<br>2. [Grand Green 北馆 JAM BASE 1F–2F 电梯](../src/stations/osaka/lifts/umekitaNorthLiftLayout.ts)（洞石雪松核心筒，串联北公园绿道与 2F 北馆连廊）；<br>3. [阪急百货梅田本店 B2–2F 电梯](../src/stations/osaka/lifts/deptStoreLiftLayout.ts)（奶油石灰石 + 阪急栗红冠顶 + 镀金门框，直通 B2 生鲜市场/木村水果、B1 Depachika 食品馆、1F 配饰馆与 2F 美妆馆）；<br>4. [阪神梅田本店 B1–2F 电梯](../src/stations/osaka/lifts/deptStoreLiftLayout.ts)（直接活化既有实测 `publicElevators[1]` 深胡桃石材电梯井，无障碍贯通 B1 食品馆/Snack Park、1F 食祭露台与 2F 步行天桥）；<br>5. [阪急大阪梅田站 1F–3F 电梯](../src/stations/osaka/lifts/terminalLiftLayout.ts)（象牙石材 + 阪急栗红冠顶与 `HK` 标徽，紧邻西侧扶梯群直通 1F BIGMAN/纪伊国屋、2F 中央检票口与 3F 站台检票层）；<br>6. [大丸梅田・南门大楼 1F–2F 电梯](../src/stations/osaka/lifts/terminalLiftLayout.ts)（对齐南门柱网轴线与炭黑泛光柱头，直连 1F 大丸腕表区与 2F 南门美妆连廊）。 |
| **多停层电梯寻路三角不等式根治** | 修复 [bake.mjs](../tools/bake.mjs) 原按单层对判定 `besideEscalator` 导致同一电梯井内混用 `area: 4`（10.5×）与 `area: 0`（1.0×）的根因缺陷；改为按整部电梯井统一分配一致的 `area` 代价类别，根除 KITTE、INOGATE、Grand Green 南馆、阪急百货与阪神百货等约 30 条多跳同梯折返路径（全站同梯折返清零），并在 [dept-store-lifts.test.mjs](../tests/stations/osaka/dept-store-lifts.test.mjs) 与 [terminal-lifts.test.mjs](../tests/stations/osaka/terminal-lifts.test.mjs) 固化回归契约。 |
| **`E` 地点详情：实时发车表与地下换乘方向指引** | 新增 [departuresInfo.ts](../src/stations/osaka/rail/departuresInfo.ts) 并联动 [game.ts](../src/core/game.ts)、[game.html](../src/core/game.html)、[style.css](../src/style.css) 与 [transferLayout.ts](../src/stations/osaka/districts/underground/transferLayout.ts)：在 JR 1–11 / 21–24 番站台、各检票口与阪急大阪梅田站按 `E` 即时读取 2026-12-15 平日时刻表，显示车次色标、编组与与 3D `trainState()` 同步的「乘车中 / X 分后」倒计时；在大阪 Metro（M16/T20/Y11）、阪神（HS01）与 JR 东西线（JR-H44）13 处地下检票口复用单一真源展示官方固定站台方向指引（零虚构时刻），并配 [live-departures-ui.test.mjs](../tests/stations/osaka/live-departures-ui.test.mjs) 全量校验。 |
| **2D 互动地图悬停、双击导航与路线预览** | 升级 [map.ts](../src/core/map.ts)：新增画布地标悬停金环与圆角浮标提示、动态手型指针、画布/列表双击直接开导、**选中目的地即实时绘制青色虚线步行预览路线**（本层粗虚线 + 跨层细虚线），并在底部详情卡与实时导航栏显示真实步行距离、预计步行分钟数与乘梯次数（`⇅×N`）。 |
| **32 点位 4K 深度巡检与实景修复** | 巡检 Whity、五座地下换乘站、NOMOKA、百货、屋顶冬景等 32 处 4K 机位，修复 3 类实景问题：<br>1. [transferArt.ts](../src/stations/osaka/districts/underground/transferArt.ts)：为东梅田 `T20` 14 根数字柱配置谷町线专属紫底轮播图（`東梅田 T20 / 大阪城 T23 / 天王寺 T27`）替代原蓝色 `梅田 M16`，并封补北通道西侧加宽段缺失的混凝土灯带吊顶；<br>2. [underground.ts](../src/stations/osaka/districts/underground/underground.ts)：将 NOMOKA 居酒屋灯笼内收并上移至 `3.52 m`，消除对 `CRAFT BEER MARKET`、`徳田酒店` 等店招的遮挡；<br>3. [survey.mjs](../tools/survey.mjs)：修复 `metro`、`gfo-north`、`fountain`、`hilton`、`track7`、`track21`、`track24`、`izumi`、`nu` 9 处越界/贴墙旧机位并新增 13 处新电梯与 NOMOKA 机位（全库 **328 机位**）。 |

</details>

<details>
<summary>上一轮（2026-12-20 PR #11 / #12）：商业电梯 26→34 部、地图筛选与快捷键、本地声场与屋顶冬景（06256e0）</summary>

| 专题 | 实装内容与涉及模块 |
| --- | --- |
| **商业综合体公共电梯（26 → 34 部，58 → 81 候梯点）** | 新增北楼影院 10F–11F、KITTE 大阪 B1–3F、LINKS UMEDA B1–2F、阪急三番街北 B2–1F、INOGATE / バルチカ03 2F–5F、Grand Green 南馆 / Time Out Market B1–2F 以及 Grand Front 南/北馆 1F–2F 共 8 部交互式公共电梯。 |
| **2D 互动地图筛选、乘梯快捷键与 WebAudio 声场** | 新增 5 类筛选胶囊、实时匹配计数、`/`/`Enter`/`PageUp`/`PageDown`/`+/-/0` 热键、金/蓝 `⇅` 电梯徽标、电梯弹窗 `1–9`/`↑↓`/`Home`/`End` 快捷键；新增木栈道/地毯脚步声与滑冰场/美食厅/钟琴/冬树 4 类纯本地 WebAudio 空间氛围音。 |
| **Grand Green Holiday 2026、屋顶冬夜灯饰与宽幅店招修复** | 补齐罗敦心广场大顶棚星灯、南草坪镜池 9 枚漂浮水灯、10F 和之庭竹灯、11F 风之广场挂灯与 15F–17F 太阳广场树灯；优化 [showcases.ts](../src/stations/osaka/districts/interiors/showcases.ts) 宽跨商铺布招并修正 3 处旧机位。 |

</details>

<details>
<summary>上一轮（2026-12-20 PR #9 / #10）：JR 无障碍电梯网（10→26 部）、DIAMOR/三番街/西梅田与冬景盛典（f58db33）</summary>

**2026-12-20 大阪站无障碍枢纽、梅田深度商圈补齐与 2026 年冬景盛典全量验收完成（分支 `feat/osaka-barrier-free-and-umeda-polish`，基线 [`f58db33`](https://github.com/TzeHimSung/jr-eki-h5/commit/f58db33)）。**

| 专题 | 本轮实装内容与涉及模块 |
| --- | --- |
| **JR 与公共无障碍电梯网（10 → 26 部）** | 补齐[西口 6 部站台电梯（`V–AA`）与梅北 B1↔B2 2 部地下站台电梯（`AD–AE`）](../src/stations/osaka/lifts/westLiftLayout.ts)、[梅北 B1↔B2 双扶梯](../src/stations/osaka/layout.ts)、[3F 连络桥 6 部高架站台直梯（`B1–B11`）](../src/stations/osaka/lifts/bridgeLiftLayout.ts)与 **6 组 3F 连络桥双扶梯**（垂直桥缘修正 1 番观屏净空与 1.1 mm 梯顶微缝）、[北楼中庭 B1–10F 观光电梯](../src/stations/osaka/lifts/atriumLiftLayout.ts)及[钟琴广场御堂筋侧 B1–2F 电梯](../src/stations/osaka/lifts/carillonLiftLayout.ts)；高架 1–11 番与梅北 21–24 番实现端到端无障碍换乘，公共电梯与 JR 闸内严格隔离，不印内部编号字母。 |
| **JR 3–11 番与梅北 21–24 番站台细化** | [platformDepartures.ts](../src/stations/osaka/rail/platformDepartures.ts)、[platformBoards.ts](../src/stations/osaka/rail/platformBoards.ts)、[platformVault.ts](../src/stations/osaka/rail/platformVault.ts) 为 3–11 番补齐连桥下双面站名灯箱、同步模拟时间的绿面站钟、广播喇叭与监控；为梅北地下 21–24 番补齐隧道弧墙、低净空柱灯与 24 番京都端施工导槽。 |
| **DIAMOR 东侧三街角、采光穹顶与 Snow Fantasy** | [diamorEastLayout.ts](../src/stations/osaka/districts/underground/diamorEastLayout.ts) 与 [diamorEast.ts](../src/stations/osaka/districts/underground/diamorEast.ts) 在圆形广场东侧实装 `Made in ピエール・エルメ`、`Venchi`、`コクミン 药妆`（从市场街去重）；[shoppingLanes.ts](../src/stations/osaka/districts/underground/shoppingLanes.ts) 将 Market / Variety / Fashionable Street 升级为拱肋采光穹顶（Galleria）；[diamorPlaza.ts](../src/stations/osaka/districts/underground/diamorPlaza.ts) 增设 `DIAMOR Snow Fantasy 2026` 圣诞树与飘雪。 |
| **阪急站楼封补、三番街北 B1/B2 与茶屋町** | [eastLayout.ts](../src/stations/osaka/districts/east/eastLayout.ts) 与 [east.ts](../src/stations/osaka/districts/east/east.ts) 封齐全部 5 处隐形碰撞块与 1F 北馆东侧；实装[三番街北馆 B1（`KIDDY LAND`、`ポポンデッタ` 等 14 具名店）与地下扶梯](../src/stations/osaka/districts/east/sanbangaiLayout.ts)、[B2 `UMEDA FOOD HALL`（17 名厨师 + 3D 餐盘座席）](../src/stations/osaka/districts/east/foodHallLayout.ts)及 1F **`HANKYU BRICK MUSEUM`**（5 座积木雕塑展柜）；茶屋町新增冬季街灯、`6F TOWER RECORDS / 4F TOWER VINYL` 铜鳍导览与 `NU! CHRISTMAS! 2026` 4 米簇绒树 `Kuuntele kuusta`。 |
| **西梅田沿街旗舰、INOGATE、KITTE 3F 与地下街** | [westLayout.ts](../src/stations/osaka/districts/west/westLayout.ts) 与 [west.ts](../src/stations/osaka/districts/west/west.ts) 实装 Hilton Plaza 东/西馆与 HERBIS / Ritz-Carlton 1F 沿街奢牌旗舰门头（`HERMÈS`、`ROLEX`、`LOUIS VUITTON`、`BVLGARI`、`GUCCI`、`TIFFANY & CO.`、`EMPORIO ARMANI` 等，修正檐口遮挡）；细化花园大道拱廊、Hilton B1、站前第 1–4 大楼 B1（32 家实名店）、INOGATE 1F 北立面与核心筒、[KITTE 3F 工艺生活真实租户](../src/stations/osaka/districts/west/kitte.ts)及 Green Place 107 闭店卷帘门。 |
| **全域冬季化与 2026-12-15 圣诞灯饰盛典** | 清零全仓旧版夏绿 `greenery()`，蓝天大厦中自然之森、11F 风之广场、5F 时空广场与东侧街花坛全部切换冬季植物图集；上线 11 处有日期依据的 2026 年 12 月冬季景观：[梅田滑冰场 つるんつるん 与 TED HYBER 绿熊喷泉](../src/stations/osaka/districts/umekita/umekitaPlaza.ts)、[北馆 12.8 m Evergreen Forest Tree](../src/stations/osaka/districts/umekita/grandFront.ts)、[蓝天大厦 25 m 星光树与 Wonder Christmas Marche 4 座木屋集市](../src/stations/osaka/districts/umekita/skyBuilding.ts)、[阪急 1F Lumière 丝带灯与 7 座雪球橱窗](../src/stations/osaka/districts/east/hankyuArcade.ts)、[KITTE 5.2 m 木制机关圣诞树](../src/stations/osaka/districts/west/kitte.ts)、[HEP FIVE 6.8 m 十胜真杉树](../src/stations/osaka/districts/east/hep.ts)、[LUCUA 东墙 24 m 灯树与 5F 时空广场 Twilight Fantasy 星帘](../src/stations/osaka/station/station.ts)、[LINKS UMEDA 2F A/B 连桥与南步廊冬季灯串](../src/stations/osaka/districts/east/linksDeck.ts)、[梅北 51 万球香槟金 + 御堂筋烛光金树灯](../src/stations/osaka/districts/interiors/planter.ts)及 [Whity 泉之广场冬环](../src/stations/osaka/districts/underground/underPlazas.ts)。 |
| **共面零闪烁、GPU 实例化、线程收口与双语文案** | 逐项排查清零全站静态共面冲突（`coplanar.mjs` `largeDifferent` 由 `93` 降至 `52`，0 处真实可见闪烁）；将滑冰者、水花、光雨、灯饰 LED 全部 GPU 实例化并按密闭楼板分楼层裁剪（大厅/商业层减少 147–220 绘制对象）；将 [boards.worker.ts](../src/stations/osaka/workers/boards.worker.ts) 提升至 [runtime.ts](../src/stations/osaka/runtime.ts) 顶层经 `MessageChannel` 直连设备线程，彻底消除 Windows Chrome 嵌套 Worker 退站关闭竞态；修正 [map.ts](../src/core/map.ts) 多建筑标高/楼层名显示与 `zone()` 票区一致性；为全部 251 个地点补全非占位双语说明并纳入契约测试；刷新 4K 选站背景图 [backdrop.jpg](../public/stations/osaka/backdrop.jpg)。 |

</details>

<details>
<summary>上一轮（2026-12-18 至 2026-12-19）：PR #1 – PR #7 架构、标识、动作与真实时刻表交付</summary>

| 阶段 / PR | 核心提交 | 实装内容与涉及模块 |
| --- | --- | --- |
| **PR #7 真实时刻表与实车** | [`c9babbd`](https://github.com/TzeHimSung/jr-eki-h5/commit/c9babbdfc6f6fa21c3e1508b0160ae43aabfc037) | [timetable.ts](../src/stations/osaka/rail/timetable.ts) 录入 JR 1,354 班 + 阪急 798 班 2026-12-15 平日时刻表，14 种 JR 车型 / 43 编组变体与全站发车屏单一真源联动。 |
| **PR #6 跨平台启动** | [`f78ce62`](https://github.com/TzeHimSung/jr-eki-h5/commit/f78ce6215a1d0bb2a9c42c908f73d0fe058c734f) / [`1dc698a`](https://github.com/TzeHimSung/jr-eki-h5/commit/1dc698a4082c0e9930f806dd46fa42c7d822a352) | 新增 POSIX Shell 启动脚本 [start.sh](../start.sh)（兼容 macOS/Linux，按需构建 `dist/`）；[launch.mjs](../tools/launch.mjs) 自动打开浏览器适配 `explorer.exe` / `open` / `xdg-open`。 |
| **PR #5 全域标识实景规范重建** | [`6d98a7a`](https://github.com/TzeHimSung/jr-eki-h5/commit/6d98a7ad6f286c8d9e3c8351fdcf024d93d5942a) / [`8e5dbcb`](https://github.com/TzeHimSung/jr-eki-h5/commit/8e5dbcb5c082833edff79d4a5387576fab354610) | 建立[统一标识引擎](../src/stations/osaka/signage/index.ts)（27 套运营商配色、JIS 矢量箭头/象形/标徽、按物理宽高比缓存贴图、5 类双面实体载体），全仓清零旧版 `art.ts` `hanging()`/`board()` 与 `#111e2a` 遗留色；重做 JR 全 15 番线站名灯箱、八口门楣与通道、OSC、五座换乘铁道站、地下街及周边商业体标识。 |
| **镜头预测与退场回收** | [`c72edc6`](https://github.com/TzeHimSung/jr-eki-h5/commit/c72edc67cd3ef0d014874ced88b1b821dd2f3d69)、[`448c7d2`](https://github.com/TzeHimSung/jr-eki-h5/commit/448c7d2388b448e7ddc6e1c4b58b1019ba97ca7e) | [boom.ts](../src/core/boom.ts) 4 探针预测镜头防穿模；[frameTrace.mjs](../tools/frameTrace.mjs) 与 [turn.mjs](../tools/turn.mjs) `--trace` 换帧剖析；[canvas.ts](../src/core/canvas.ts) 退站释放画布存储。 |
| **PR #4 列车 GPU 实例化与流式贴图** | [`e904817`](https://github.com/TzeHimSung/jr-eki-h5/commit/e9048173bd6b8f2ea6140a5131f5dfa4ec959850) / [`e37f041`](https://github.com/TzeHimSung/jr-eki-h5/commit/e37f0417ecec57b3e1938e14f36f8ab4039d53b5) | [railMotion.ts](../src/stations/osaka/rail/railMotion.ts) GPU 实例化列车位姿池；[textureStream.ts](../src/core/runtime/textureStream.ts) 2 MiB 分条大贴图流式上传。 |
| **PR #3 发车屏异步与帧稳定** | [`93f54ad`](https://github.com/TzeHimSung/jr-eki-h5/commit/93f54adb1f67272596075ea1669ba8500a6f252e) / [`7bd420c`](https://github.com/TzeHimSung/jr-eki-h5/commit/7bd420cfdfd3307ecac9b1643ad42b3376d93df2) | [boards.worker.ts](../src/stations/osaka/workers/boards.worker.ts) 离屏发车屏队列、[firstFrame.ts](../src/core/firstFrame.ts) 首帧 GPU 围栏同步与 `--walk` 压测。 |
| **PR #2 主角走跑跳跃与路人步态** | [`d730f97`](https://github.com/TzeHimSung/jr-eki-h5/commit/d730f97483d56d36a9a3a5acca309f831cd5652e) / [`68c2979`](https://github.com/TzeHimSung/jr-eki-h5/commit/68c2979b4ec07389996f6aad8939e3112d5d2fbd) | [locomotion.ts](../src/core/locomotion.ts) 逆解走跑、[jump.ts](../src/core/jump.ts) `Space` 跳跃与路人步态纠偏。 |
| **多线程管线、阴影与着色器预热** | [`478134b`](https://github.com/TzeHimSung/jr-eki-h5/commit/478134b1c92cea56b6a2917f06d50631c1f53715)–[`92aa91c`](https://github.com/TzeHimSung/jr-eki-h5/commit/92aa91ccf28d1ebbd232cca7749670890a421ec1) | 4+1 Worker 多线程帧管线、PCF 阴影、静态合批视锥剔除、异步着色器编译与首次行人淡出预热。 |
| **PR #1 渲染画质、LOD 与深度精度** | [`a37d6f0`](https://github.com/TzeHimSung/jr-eki-h5/commit/a37d6f05571b1b4cd805c7bf0d26f30f15bd4dbe) / [`b569806`](https://github.com/TzeHimSung/jr-eki-h5/commit/b569806f95b169ffc79cbe2f5d5ef072c82338fe) | 可变分辨率（默认 `auto` 封顶 2K + 手动 720p–4K）、3 档人群 LOD、2×2 远景 LOD、32 位反向深度与共面退让。 |

</details>

<details>
<summary>上一轮：2026-12-18 西口至梅北的检票内换乘（58172d6）</summary>

**2026-12-18 01:00（台北时间）完成西口至梅北的检票内换乘本轮验收（[`58172d6`](https://github.com/TzeHimSung/jr-eki-h5/commit/58172d6fe2c599f3bfef6e31a2cc7ef19c511793)）。** 接续 [7b7fba5](https://github.com/TzeHimSung/jr-eki-h5/commit/7b7fba5d9f71d70e7631e0e73ce6bc4109682245) 的[中庭与环状线实拍校对](#实拍阶段改动)。地图扩充至 **202 个目的地、15 个导航层、8 处 JR 检票口、197 段梯道和 10 部可乘电梯**（新增 4 个候梯点、2 部换乘电梯 `AB`/`AC`，未增加闸口或开放轨道）。

| 位置 | 走到这里能看到什么 |
| --- | --- |
| 2F 高架站台西端 | 六座高架站台的西端梯口重做了双面导视。白底是换乘 21 至 24 番，列出大阪东线、HARUKA 和 KUROSHIO；黄底是西出口和梅北地下出口。走过梯口回头看，箭头也会指回楼梯。 |
| 1F 西口、B2 联络通道、B1 梅北 | 修正下到 B2 后迎面指回西口的旧牌。往北读地下番线，反向读高架番线。补齐梯段围墙和盲道支线，改用间距不一的顶墙线灯、金属分板和四根发光方柱。移除缺少实景依据的柜机与广告屏。 |
| 两端电梯 | [西口 1F ↔ B2、梅北 B2 ↔ B1](walkthrough.md#从高架站台换乘到地下)各自独立，开门侧相对。选择大厅侧的电梯可导航换乘；带「· B2」的是下层候梯点。抵达判定检查楼层和可呼梯的一面。 |
| 通行与导航 | 封住西口梯下空间、井道背面与收边缝，移开贴墙的盲道。普通站台换乘优先步梯与扶梯，不为缩短步行距离默认连续乘梯。两个公共点之间仍只走公共网。 |

[实景依据与近似边界](reference/station.md#西口至梅北的检票内换乘) · [布局与候梯点](../src/stations/osaka/station/westTransferLayout.ts) · [通道模型](../src/stations/osaka/station/westTransfer.ts) · [双向牌面](../src/stations/osaka/signage/westTransferSigns.ts) · [选路](../src/core/route.ts)

| 项目 | `58172d6` 西口换乘实测（历史记录） |
| --- | --- |
| 测试与构建 | `npm test` 894 项全部通过，失败、跳过、取消均为 0。TypeScript 检查和 Vite 生产构建通过。 |
| 烘焙与寻路 | 全站网 63,857 个三角形，公共网 57,516 个。重烘焙后只有全站网和 B2 楼板轮廓变化，公共网内容未变。含开场点共 203 个起终点、41,006 条有向路线、4,560,038 个行走子步、32 条电梯换层边，无失败、断层或几何阻挡。 |
| 换乘抽查 | 高架 1 至 11 番与地下 21 至 24 番之间双向共 88 条路线都经过 B2 通道，不出闸、不调用电梯。另用寻路器从通道内重算到站台的 432 条路线和到大厅侧电梯的 336 条路线，均未越过票区，后者均选中正确的电梯。 |
| 通行与镜头 | 197 段梯道、22,083 个实体边界、918,277 个可见几何包围体，无阻挡。6,497 个固定视角与 50,164 个行进视角合计 56,661 个，无受阻、命中或漏跑。 |
| 定点与实走 | 新增 10 个机位连同 `transfer` 复查 6 张入画廊；Chrome 从选站页实走“乘两梯往返 1/2/21/24 番”及“不乘电梯直走 1→24 番再出梅北口”两趟连续行程，均无传送、进出闸次数准确。 |
| 浏览器 | Chrome 与 Edge 双端通过 `npm run check`，5 次进退后保留场景、活动 Worker 与画布数均为 0。见[西口通道双向跑动与帧时间](rendering-review.md#西口通道实走)。 |

</details>

### 2026-12-26 验证记录

以下为 **2026-12-26** 完成 Grand Front 大阪全楼层与大阪洲际酒店建设 Stage 0 + Phase 0–5（PR #38–#43：PLATEAU 截切与 `0x4000`/`0x8000` 分区、取消人为上限、南馆 `B1–9F`、北馆 `B1–9F`、大阪洲际酒店 `1F/2F & 20F` 空中大堂与全部 6 组公共垂直电梯）后的全量核验实测（Windows / GeForce RTX 5080 / ANGLE D3D11 / Node.js v24.14.0 / 最新生产构建）：

| 项目 | 2026-12-26 终验实测结果（Grand Front 大阪全楼层 Stage 0 + Phase 0–5 全部收官 · 南馆 B1–9F · 北馆 B1–9F · 大阪洲际酒店 1F/2F & 20F） |
| --- | --- |
| 单元测试与架构守门 | `npm test` **1,230 / 1,230 项全部通过**（覆盖全部 **215 个** `*.test.mjs` 文件：`tests/core/` 24 套件 + `tests/stations/osaka/` 190 套件 + `tests/stations/tokyo/` 1 套件，失败、跳过、取消均为 0），含新增 [gfo-phase0-base.test.mjs](../tests/stations/osaka/gfo-phase0-base.test.mjs)、[gfo-phase1-south-low-mid.test.mjs](../tests/stations/osaka/gfo-phase1-south-low-mid.test.mjs)、[gfo-phase2-south-dining-terrace.test.mjs](../tests/stations/osaka/gfo-phase2-south-dining-terrace.test.mjs)、[gfo-phase3-north-b1-mid.test.mjs](../tests/stations/osaka/gfo-phase3-north-b1-mid.test.mjs)（含南北 B1 防地下捷径验证）、[gfo-phase4-north-dining-terrace.test.mjs](../tests/stations/osaka/gfo-phase4-north-dining-terrace.test.mjs)（含北馆东梯跳过 7F–8F 验证）与 [gfo-phase5-intercontinental.test.mjs](../tests/stations/osaka/gfo-phase5-intercontinental.test.mjs)（含 `y=76` 洲际 `20F` vs 格兰维亚 `19F` 层标分流、3 停穿梭梯与非公开 `21F–32F` 客房厅验证）；`node tools/refs.mjs audit --station osaka` 全绿（**1,160 份 / 471.65 MB**，`grand-front-osaka` **121 份 / 45.13 MB**，0 孤立/缺失/损坏）。 |
| 烘焙、构建与首包 | `npm run bake` 重建全站网（77,723 顶点 / **84,946 三角形**，`13.72 MB` 未压 / `4,686,513 B` gzip）与公共网（70,702 顶点 / **77,228 三角形**，`12.96 MB` 未压 / `4,409,540 B` gzip）及派生 JSON（`envelopes.json` / `floors.json` / `soffits.json` / `subgrade.json`）；`npm run build`（`tsc --noEmit && vite build`）0 错误；选站首包 `index-*.js`（含日本列岛地图选站页）保持 **`39.33 kB`**（gzip `17.03 kB`，Layer 0 零 Three.js/WASM/站点泄露，Stage 0–Phase 5 零字节增量）。 |
| 寻路、行走、视线与共面 | `npm run routes`（**597 起终点、355,812 条有向路线、1,313 条电梯边**，0 失败 / 0 断层 / 0 阻挡）、`npm run grid`（**全部 20 个标高层 `-12..76`**、**291 梯段**、27,681 实体边界、**1,044,222 可见包围体**，0 阻挡）、`npm run sightlines`（19,105 停点 + 71,356 行进 = **90,461 视线**，0 受阻 / 0 命中 / 0 漏跑）及 `coplanar.mjs`（**342,750** 实例、**`largeDifferent: 52`**，全程 5 个阶段 0 新增可见闪烁）全部通过。 |
| 浏览器双端回归（Chrome & Edge） | 最新生产构建在 `npm run check`（[tests/e2e/browser.mjs](../tests/e2e/browser.mjs)，已改为按实时 `places` 动态校验 Grand Front 搜索数）中 **Chrome 与 Edge 双端 100% 全部通过**：<br>- **Chrome**：冷启动 **`13,728 ms`**，并行编译 `parallel: true` / 6 批 / 预热 `119` 程序（**驻留 `124` 严格不变、0 新增驻留着色器变体**），14/14 4K `3840×2160` 检查点全通（**`56.4–56.9 FPS`**，`p95_ms 18.4–19.5`，`calls 87–1,509`，发车屏 `68 / 0`），全部 5 组交互 E2E + 断网重试全通，Osaka 5 次进退 + Tokyo 进退全部零残留（`workers: 0, frames: 0, retained: 0, playing: false, canvases: 0`）。<br>- **Edge**：冷启动 **`13,556 ms`**，并行编译 `parallel: true` / 6 批 / 预热 `119` 程序（**驻留 `124`**），14/14 4K `3840×2160` 检查点全通（**`56.3–56.9 FPS`**，`p95_ms 18.4–19.3`，`calls 87–1,509`，发车屏 `70 / 0`），全部 5 组交互 E2E + 断网重试全通，全轮进退零残留（`workers: 0, frames: 0, retained: 0, playing: false, canvases: 0`）。 |
| 83 机位 4K 实机审图闭环 | 独立只读 4K `2160p` 巡检分五阶段严格执行 Pass 1 → 精修 → Pass 2 闭环：**Phase 1 南馆 B1 & 3F–6F 20/20 PASS**（修复 JINS 门牌构图、KEYUCA 弧形透光圆鼓、りくろー 24 肋贯顶树柱与燕麦地毯、纪伊国屋线灯格栅与 B1 导视锚点）、**Phase 2 南馆 7F–9F 15/15 PASS**（修复 LA BODEGA 7 弦弧形檐带、银平框装门楣、9F 露台 HUD 覆写与 Tower A 静音舱/便利店）、**Phase 3 北馆 B1 & 3F–5F 19/19 PASS**（修复 MUJI 横置抱枕、Bornelund 海洋球池、Café&Meal MUJI/SHIMANO 椅腿接地、HDC 导览牌与浅橡木色温）、**Phase 4 北馆 6F–9F 15/15 PASS**（四根圆鼓柱齐平封顶于 9F 露台下、Rojiura 红砖与吊顶净空、黑白格大理石零 Z-fight、West Window 镂空饰架与近大招牌净空）、**Phase 5 大阪洲际 1F/2F & 20F 14/14 PASS**（STRESSED 中空青铜外框零 Z-fight、1F/2F 穿梭梯门楣抬升、3-60/Pierre/adee 视角与朱红周圈光槽、NOKA 砖框铁栅炉口与 20F 梯厅锚点），累计 **83/83 处 4K 实机画面 0 缺陷通过**（精选 32 张入画廊）。 |

## 分区与系统现状

按源码逐模块审计结果汇总各区域与子系统的当前状态（均以 **2026-12-15 18:18** 实景为基准）：

| 分区 / 子系统 | 已实装范围与核验规模 | 当前边界与后续方向 |
| --- | --- | --- |
| **JR 大阪站主体与八口** | [闸列配置](../src/stations/osaka/station/jrGateLayout.ts)按模型依次为连络桥 10、中央 16、御堂筋 24、樱桥 17、西口 7、EKI MARCHÉ 2、南口 11、梅北地下口 5 条通道。进出闸、换层、宽通道、出轿方向和回程均受同一份空间数据约束。 | 通道数量为实景资料和模型净宽共同约束下的模拟值，不代表实时设备开放状况。营业边界及特定方向的复验见[接手顺序](#接手顺序)。 |
| **铁路、时刻表与站台** | 8 座站台岛、15 条番线。1、2、6、7 番滑动门，5、8 番升降绳门，21 番可变全高门；3、4 番按基准日未启用绳门处理。站牌、编组和候车动作按[列车资料](reference/rail.md)与模拟时间联动。 | 1、2 番旧 Kiosk 不按在营店计入。可在站台及 11 番待合室候车，不能进入轨道、车厢、员工区。 |
| **北梅田（LUCUA / 梅北 / 蓝天大厦）** | **北门大楼 LUCUA & LUCUA 1100 `B2F–11F`、Grand Front 大阪全楼层（南馆 `B1–9F` / 北馆 `B1–9F` / 大阪洲际酒店 `1F/2F & 20F`）、Grand Green 大阪（南馆 `B1–3F` / 北馆 `1F–3F`）及梅北绿境（`B1–3F`）全部全面贯通**：`LUCUA & LUCUA 1100` `B2F–11F` 完整室内商街、4 部直达 `10F` 电梯、`6.0 m` 挑空 `9F` 梅田茑屋书店与梅田 LOFT；**Grand Front 大阪全楼层 100% 竣工**：梅北广场真冰滑冰场、TED HYBER 绿熊喷泉、`Umekita Cellar` B1 及 `B1–1F` 全景玻璃梯；**南馆 `B1–9F`**（无缝连 `Umekita Cellar` 且与北馆 B1 严格隔离 `>= 12.88 m`，含 2026-09-24 步入式 `りくろー陸カフェfika` 与 `KEYUCA`、1F–2F 商街、3F–6F 43 m 白色 Y 型 Wishbone 中庭与 5F 连桥、`JINS`/`NOSE SHOP`/`THE NORTH FACE+`、步入式 `6F 紀伊國屋書店` 与西北暮色展望廊、`7F–8F うめきたダイニング`、`9F` 100% 露天 `南館テラスガーデン` / `THE COSMOPOLITAN` / Tower A 9F 办公大堂，西/东双核 10 停 `B1–9F` 公共电梯 + 叠层扶梯）；**北馆 `B1–9F`**（`B1` `ナレッジキャピタル イベントラボ` & `世界のビール博物館`、`1F–2F` 知识广场与 12.8 m Evergreen Forest Tree、`3F–5F` 真实可步行 `2F↔5F` 交叉扶梯、`無印良品 3F–4F + Café&Meal MUJI`、`4F ナレッジシアター`、`5F HDC大阪` / `島村楽器` / 朱红饰边、`6F UMEKITA FLOOR` 三大社交区 + `近畿大学水産研究所` + `清十郎`、`7F–8F` 可视非步入中庭幕墙、`9F` 100% 露天 `北館テラスガーデン` 与 Tower B 9F 办公大堂，跳停东梯 `B1–6F, 9F` + 西梯 `B1–6F`）；**大阪洲际酒店**（`1F Water & Light` 到达大堂与步入式 `STRESSED`、`2F` 穿梭梯廊、第 6 组 `1F, 2F ↔ 20F` 直通穿梭梯与 **`20F` 空中大堂** `y=76` [`grandFrontFloor(p)` 独立显示 `20F`] 含三环发光藻井、四面暮色全景幕墙、`3-60` / `NOKA Roast & Grill` / `Pierre` / `adee` 与封闭 `21F–32F` 客房厅）；**Grand Green 大阪南馆全线贯通**：`B1` Time Out Market + 西 1 梯厅、`1F–2F` Gate Tower 与新镂空 **Park Tower**（含华尔道夫大阪 `1F` 入口与 `2F` 办公大堂）、**South `3F`**（Gate Tower `S1 うめきた温泉 蓮` 公共前厅 + 露天蓝宝石无边泳池、Park Tower `UMEKITA GRANDTABLES S2–S7` 及封闭 `3F` V 桁架天桥）、南馆东梯与西 1 梯 `B1–3F`；**Grand Green 大阪北馆 `1F–3F`**（含 North `3F JAM BASE` `Blooming Kitchen` / `Blooming Camp` / `J6` 1,214 m² 露天观园露台与 `jamBaseLift`）；梅北公园（342 棵实测冬树 + 51 万球香槟金树灯 + 罗敦心广场星灯与南草坪镜池水灯）；**梅北绿境 Green Place `B1–3F`**（保留 `107` 闭店卷帘门、`301 skai` / `307 LA BODEGA` 细部与 `B1–3F` 玻璃观光电梯）；梅田蓝天大厦中自然之森冬季树林 + 25 m 星光 LED 圣诞树与 4 座木屋集市。 | 北门大楼 `B2F–11F`、Grand Front 南北馆 `B1–9F` + 洲际酒店 `1F/2F/20F` 与 Grand Green 南/北馆公共商业层（至 `3F`）均已 100% 打通；Tower A/B `10F+` 办公门禁、北馆 `7F–8F` 会员/办公层、大阪洲际 `21F–32F` 客房厅、华尔道夫 `29F+` 客房电梯、`パークタワー` `A/B/C` 办公闸机、`S1 蓮` 收费浴池/泳池区、`にじいろ保育園`、`JAM-STUDIO 301–308` 会员室、`14F` 天空农园（18:18 闭园）与蓝天大厦高空展望台按实景非公开。 |
| **东与南梅田（大丸梅田 / LUCUA SOUTH / 格兰维亚大酒店 / LINKS / 阪急 / 阪神 / HEP）** | **南门大楼全楼宇垂直体系 100% 全面收官（大丸梅田店 `B2F–8F` + `LUCUA SOUTH` `10F–13F` + `14F–17F` 餐饮层与太阳广场 + 大阪格兰维亚大酒店 `1F` 完整大堂 / 直通梯 `A–E` / `19F` 空中大堂）**：`B2F` 2026 年 12 月新开 **`ヤマダストアー（YAMADA STORE）`**、`B1F ごちそうパラダイス` 东西全厅（与 CROST 4 处直连门廊）、`1F` 东翼大丸 `ROLEX`/`OMEGA` + 西翼完整 **大阪格兰维亚大酒店 `1F` 大堂**（`CAFE & DINING IGNITE`、`ティーラウンジ` 含 `SEIKO` 六城钟、礼宾台、皇家紫纹章包柱与直通电梯 `No. A–E`）、`2F` 美妆主廊与西南 `STARBUCKS`、`3F` `PRADA`/`GUCCI`/`STAR JEWELRY`/`ROYAL ASSCHER`/`Tax-Free` 与 JR `3F` 双自动门入口、`4F/5F 改装中` 写实围挡过道井道、`6F` `5.90 m` 门廊直通 5F 时空广场（`EXPO 2025`/`TOP TOY`/西南 `HARBS`）、`7F` `アートギャラリーウメダ`/`mofusand`/西南 `CACAO SAMPAKA`、`8F` 浅橡木高尔夫男装馆/西南 `コーヒーサロン 蘭館` 与 SE 弧形全景展望廊、`9F 改装中` 围挡过道井道、`10F–13F` `LUCUA SOUTH` 角色世界全层（`JOJO`/`namco`/`GUNDAM HEAD LAB`、`ちいかわ`/`サンリオ`/`TAMASHII NATIONS`/`EVANGELION`/`ナガノマーケット`、`JUMP SHOP`/`PUPPET SUNSUN`/`STAR WARS`/`LEGO`/`ULTRAMAN`/`刀剣乱舞`、`Nintendo OSAKA`/`Pokémon Center`/`ONE PIECE`/`CAPCOM`/`Harry Potter`/`POP MART` 与 `SQUARE ENIX NEXUS "2026.12.23 OPEN"` 围挡）、既有 `14F–17F` 餐饮层与太阳广场（`17F` 保持西露台），以及由第 52 部公共电梯 **`granviaExpressLift`（`1F ↔ 19F`）** 直达的 **`19F` 格兰维亚空中大堂**（南北通高全景幕墙直眺 JR 大屋顶/梅北与御堂筋、水都大阪前台与浪速锡器透光展柜、衣帽间、全景长椅、自助精算机、问询岛台、`5+3` 装饰客室梯厅与封闭 `20F` 宴会大阶梯、肋拱天窗 **`ラウンジ「リバーヘッド」`** 及全 6 家标志性餐厅与酒吧——**`大阪 浮橋` / `しずく`**、**`バー「サンドバンク」`**、**`フレンチ「フルーヴ」`**、**`スカイダイニング「アブ」`**、**`鉄板焼「季流」`**）；友都八喜/LINKS B1–2F + LINKS 中央 B1–2F 公共电梯；阪急大阪梅田 1F–3F + 三番街南/北 B2–1F + 茶屋町 + **阪急百货 B2–2F & 9F 祝祭广场 / 10F うめだスーク・HANKYU BEAUTY MAISON** + 芝田拆除工地；阪神百货 1F–2F & B1 + 御堂筋烛光金树灯；HEP FIVE / HEP NAVIO。 | **大阪站城（OSC）北门与南门大楼全七阶段（Phase 0–6）已 100% 竣工！** 按批准的 Option 2A，17F 保持西露台、20F 宴会厅与 21F–27F 客房层不开放进入；大丸 `4F/5F/9F` 保持 2026-12 改装闭馆状态；摩天轮、阪急 3F–8F/11F+ 中高层与 10F 会员制 `クリスタルサロン` 及高楼层办公/影院厅不开放进入。 |
| **西梅田、地下街与五座换乘站** | **KITTE 大阪 `B1–6F` 全商业层贯通**（`B1 うめよこ` 17 家实名店与发光灯环 + Daily Mall + 东南下沉庭院 + 第 54 部 `B1–2F` 全景玻璃梯、`1F–4F` 四层挑空与 5.2 m 木制机关圣诞树、`2F` 立体折纸朱红檐篷、`3F` 工艺生活、`4F` 餐饮与 1939 橡木拼花 `AxCROSS`、`5F` 精致餐饮、`6F SkyシアターMBS` 40 级弧形白楼梯与 `GiGO Arcade Café` / `STARBUCKS`、延伸至 `B1–6F` 的 7 停层 `kitteLift` 与 `kitteFloor(p)` 楼内层标）；**INOGATE 大阪 `1F–6F` 全商业/空中大堂贯通**（`1F` 北立面/核心筒 + 第 43 部 `1F–2F` 中心穿梭梯 + 第 53 部 `EV3–EV6` `1F↔2F↔6F` 直通穿梭梯、`2F–5F` バルチカ03 与内凹电梯厅、**`6F` 空中大堂** `UMEKITA SCOPE` / `TSUTAYA BOOKSTORE & STARBUCKS` / `SHARE LOUNGE` / 露天 `6F スカイガーデン` 与 `5F→6F ESCAホール`）；Hilton Plaza 东/西馆与 HERBIS / Ritz-Carlton 沿街奢牌旗舰门头 + HERBIS 总站与 6-71 公共梯 + 花园大道拱廊 / Hilton B1 / 站前第 1–4 大楼 B1（32 实名店）；**JR 大阪站 B1 樱桥 CROST 15 店 / `#67–#69` 扶梯 / 大丸 B1 中央南通道与四连口 / 樱桥地下街 42.45 m 展墙与 7 吊旗、中央北 B1 通道与西口–樱桥四桥筋高架过街**；丸大楼工地与 U3；DIAMOR 全域（含东侧三街角、Galleria 采光穹顶与 `DIAMOR Snow Fantasy 2026` 飘雪圣诞树）；Whity 东街、NOMOKA 与泉之广场冬环；5 座换乘铁道站闸外（东梅田 `T20` 紫底柱屏）。 | KITTE `7F+` 办公/酒店与 Sky Theater 观众席内部、INOGATE `7F+` 办公塔、非公开办公大堂与员工区关闭；站前大楼与 Hilton 止于公共通行层。 |
| **核心引擎、多站框架、标识、地图与声场** | 选站外壳 → `core` 运行时 → `kit` → 单站实现，站点按需加载。地图保留整站图层，同时用本地层名标识分层电梯；搜索优先精确匹配，放大后显示密集地点。座位、门口、站内设施和电子屏均用本地资源。 | 参见[本轮验证](#本轮验证)和[渲染设置](development.md#webgpu-输出与-amd-fsr-31-upscaler)。场景几何和资料库分离，保持运行时不依赖外站。 |

## 接手顺序

先读[站内校对依据](reference/station.md)和 `references/osaka/01_osaka-station-city/jr-osaka-station/README.md`。如变更入口、屏幕或座位，从选站页重走以下路线。每趟从 2F 中庭实际出发，结尾回选站并重新进站；镜位巡检只辅助看立面，不替代行走。

1. **公共街廊。** 从中庭下到晓之广场，经北门 1F 办公塔入口与 `Work PLACE COCOLO 大阪`，穿南北自动门步入 `JR 高速巴士售票中心` 与候车室并落座起身，出北门绕行至 `大阪站交番` 再返回；随后穿过中央通道到启程之钟、绕过双面展板、从南门到水钟。分别试走广场短扶梯、B1 至 2F 直达扶梯、公共电梯及两端折角楼梯。回程穿中庭两翼门廊，去 3F 问讯台和 5F 露台，再到大丸。最后核对 Manneken 旁小梯与南口东侧大梯；CROST 3 号与 M2 的 QB 不在同一票区。
2. **东西两端。** 经 EKI MARCHÉ 1–6 号公共门、R06、G02、广场与 BIO-RAL 到樱桥。切换 UMEST 101/102 闸内外售窗必须过闸；201–205 及 N 柜仍在外面。东侧从 ikari、DELI CAFE mido 和闸外麺家去御堂筋口，检查 11 番和环状线的两个夹层不能互穿。
3. **站内换乘。** 从连络桥闸外便利店进站，到 iicot、Express 窗边、11 番两店和候车室。由 M2 去しおつる吧台和卡座，接环状线站台；再经西口换乘通道到梅北，闸内全程不出闸。
4. **梅北两面。** B1 搜四季触控台，切换四季与合影、返回地图、继续步行。21/22 和 23/24 到发及可变门按模拟钟。出闸经 1 号上地面、2 号返回，或沿 B1 直走 Grand Green。做一次大于 5 分钟的连续行程，检查出地面不退站。
5. **证据边界。** 仅在新增有日期的证据时复评 F11、UMEST 201 东门、北侧便利店临时停用侧门、樱桥旧甜点柜与 11 番旧店。基准日之后的店铺、未开放的后厨和员工区、轨道车厢都不作为待打通路径。站外余项仍按[未立项规划](#下一阶段与远期规划未立项)独立处理。

### 历史项目记录

以下保留当时验收范围。历史的地点数、闸道数量、站台门类型、设备位置和未开放站状态不覆盖本轮核验。

- [x] **Grand Front 大阪 Phase 5（最终章）：大阪洲际酒店（InterContinental Hotel Osaka）`1F` 到达大堂 / `STRESSED`、`2F` 穿梭梯廊、`20F` 空中大堂（`y = 76`，`floorLabel === '20F'`）与第 6 组直通穿梭梯 `interContinentalLift`（`2026-12-26`，PR #43 / `184122a`）。** 实装 `1F Water & Light` 弧形背光玻璃到达大堂、步入式 `STRESSED` 甜品店与 `2F` 穿梭梯门套；在 Tower C `y = 76` 完整构建 `20F` 空中大堂（三环同心椭圆发光藻井与水晶棒吊灯、四面无遮挡暮色全景落地幕墙、胡桃木前台与非公开 `21F–32F` 客房电梯厅、`3-60` 酒廊、`NOKA Roast & Grill` 柴火开放厨房、`Pierre` 三悬浮环吊灯与红枫盆景及 `adee` 碎冰水晶盘酒吧），新增全站第 59 部电梯 `interContinentalLift`（`1F, 2F ↔ 20F`；全站 **596 地名 / 597 端点 / 59 电梯 / 60 轿厢 / 240 候梯点 / 291 梯道 / 638 机位 / 5,332 行人**）；全量 **215 套件 / 1,230 单测**、7 项自动门禁、**14/14** 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（`56.3–56.9 FPS` / 驻留 `124` 程序）100% 通过。

- [x] **Grand Front 大阪 Phase 4：北馆 `6F UMEKITA FLOOR`、`7F–8F` 可视非步入中庭幕墙、`9F` 露天花园 / Tower B 办公大堂与跳停电梯（北馆 `B1–9F` 100% 收官，`2026-12-26`，PR #42 / `5a29746`）。** 还原 `6F UMEKITA FLOOR` 三大社交区、`近畿大学水産研究所`、`お好み焼 清十郎` 及余下 12 家摊位、`GRAVITY RESEARCH`、`コイズミ` 与 `5F→6F` 扶梯；实装 `7F–8F` 暖光中庭幕墙、`9F` 100% 露天 `北館テラスガーデン`（四根圆鼓柱齐平封顶于露台之下）、9F 东玻璃梯顶层前厅与 Tower B 9F 办公空中大堂；将 `grandFrontNorthLift` 延伸为实景跳停 8 停层 `B1–6F, 9F`、将 `gfoNorthWestLift` 延至 `B1–6F`；全量 214 套件 / 1,226 单测、7 项自动门禁、**15/15** 4K 两轮实机审图及双端 `npm run check` 100% 通过。

- [x] **Grand Front 大阪 Phase 3：北馆 `B1`（`イベントラボ` / `世界のビール博物館`）、`3F–5F`（`無印良品` / `ナレッジシアター` / `HDC大阪` / 知识广场真扶梯）与双核电梯（`2026-12-26`，PR #41 / `d53d4a4`）。** 实装严格与南馆 B1 地下物理隔离 `12.88 m` 的北馆 B1（步入式 1,074 m² `イベントラボ` 与 `世界のビール博物館` 等）、环绕知识广场开放中庭的真实可步行 `2F↔5F` 交叉扶梯、`無印良品 3F–4F + Café&Meal MUJI`、`The Lab.`、`ボーネルンド`、`ASICS`、`4F ナレッジシアター`、`SHIMANO SQUARE`、`5F HDC大阪`、`好日山荘`、`島村楽器`、`HMV` 与 5F 朱红中庭饰边；延伸 `grandFrontNorthLift`（`B1–5F`）并新增 `gfoNorthWestLift`（`B1–5F`）；全量 213 套件 / 1,220 单测、7 项自动门禁、**19/19** 4K 两轮实机审图及双端 `npm run check` 100% 通过。

- [x] **Grand Front 大阪 Phase 2：南馆 `7F–8F うめきたダイニング`、`9F` 露天花园 / `THE COSMOPOLITAN` / Tower A 大堂与 `B1–9F` 十停双核电梯（南馆 `B1–9F` 100% 收官，`2026-12-26`，PR #40 / `fa7b4e2`）。** 实装 `7F–8F` 餐饮层（`RUBIN`、`LA BODEGA`、`白雲台`、`魚匠 銀平`、`JOE'S SHANGHAI`、`村かみ` 等）封顶 Wishbone 中庭、`9F` 100% 露天 `南館テラスガーデン`、步入式 `THE COSMOPOLITAN` 与 Tower A 9F 办公大堂（`ファミマ!!` & 4 `TELECUBE`），将南馆西/东双核电梯均延伸至 10 停层 `B1–9F` 并补齐 `6F→9F` 叠层扶梯；全量 212 套件 / 1,216 单测、7 项自动门禁、**15/15** 4K 两轮实机审图及双端 `npm run check` 100% 通过。

- [x] **Grand Front 大阪 Phase 1：南馆 `B1` & `3F–6F`（`りくろー陸カフェfika` / `KEYUCA` / 43 m Wishbone 中庭 / `紀伊國屋書店` / 西北展望廊）与双核/广场电梯（`2026-12-26`，PR #39 / `1a5e265`）。** 实装无缝对接 `Umekita Cellar` 的南馆 B1（2026-09-24 步入式 `りくろー陸カフェfika`、`KEYUCA` 旗舰等）、`3F–6F` 43 m 白色 Y 型 Wishbone 中庭与 5F 空中连桥、`JINS`/`NOSE SHOP`/`THE NORTH FACE+`、步入式 `6F 紀伊國屋書店` 与西北暮色展望廊，延伸 `grandFrontSouthLift`（`B1–6F`）并新增 `gfoSouthEastLift`（`B1–6F`）与 `umekitaCellarLift`（`B1–1F`）；更新 `browser.mjs` 动态校验搜索数；全量 211 套件 / 1,210 单测、7 项自动门禁、**20/20** 4K 两轮实机审图及双端 `npm run check` 100% 通过。

- [x] **Grand Front 大阪 Stage 0 + Phase 0：`references/` 补归档 +91 份、PLATEAU 截切、`0x4000`/`0x8000` 导航分区、`gfoCoreLayout` 底座与全面取消人为数量上限（`2026-12-26`，PR #38 / `89ac303`）。** 归档 91 份视觉审验高清资料至 `references/ @ 2e00e5d`（`grand-front-osaka` 121 份 / 45.13 MB，全库 **1,160 份 / 471.65 MB**）；抬升 `947f6fc4 → 49.1 m` 与 `99632e72 → 82.0 m`、建立 `0x4000`/`0x8000` `navZones`、`grandFrontFloor(p)` 与 `gfoCoreLayout.ts`、拆除 `grandFront.ts` 假上层与 8 组假扶梯；全面取消 `places <= 560` 等人为上限及历史单测死锁。

- [x] **梅田直连商圈 Phase 3：Grand Green 大阪 Park Tower `1F–2F`、South `3F`（`S1 うめきた温泉 蓮` + `UMEKITA GRANDTABLES` + `3F` 天桥）、North `3F JAM BASE`（`J1–J6` + `J6` 露天露台）与梅北绿境精修（`2026-12-26`，PR #36 / `b2758d1`）。** 向 `references/` 归档 36 份资料（全库 **1,069 份 / 436.24 MB**）；抬升 Grand Green 三座 PLATEAU 高度（`18 / 19.5 / 18.5 m`）确保 `S1 蓮` 无边泳池与 `J6` 露台 100% 露天零悬空板；镂空南馆 Park Tower `1F–2F`、延伸 `ggoLift`（`B1–3F`）与 `jamBaseLift`（`1F–3F`）并新增第 55 部 `ggoParkTowerLift`（西 1 `B1–3F`，全站 **55 电梯 / 56 轿厢 / 204 候梯点 / 511 地名 / 571 机位**）；实装华尔道夫大阪 `1F` 前厅、Park Tower `2F` 办公大堂、`S1 蓮` 公共前厅与露天蓝宝石无边泳池、`UMEKITA GRANDTABLES S2–S7`、`3F` V 桁架天桥、`JAM BASE 3F`（`Blooming Kitchen` / `Blooming Camp` / `J6` 展亭露台 / `JAM-STUDIO 301–308`）及梅北绿境 `2F/3F` 细部（保留 `107` 闭店卷帘门）；全量 **209 套件 / 1,198 单测**、7 项自动门禁、**20/20** 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（驻留 `124` 程序）100% 通过。

- [x] **梅田直连商圈 Phase 2：KITTE 大阪 `B1 うめよこ`、东南下沉庭院、`1F–4F` 四层中庭、`2F` 朱红折纸檐篷、`4F–6F` 剧场层与双电梯（`2026-12-26`，PR #35 / `b819f49`）。** 向 `references/` 归档 37 份资料（`kitte-osaka` **65 份 / 31.75 MB**）；实装 `B1 うめよこ` 17 店与发光灯环、Daily Mall、东南下沉庭院与第 54 部 `kitteSunkenLift`（`B1–2F` 全景玻璃梯）、延伸 `kitteLift` 至 `B1–6F`（7 停层）、重建 `2F` 立体折纸朱红檐篷、`4F` 餐饮与 `AxCROSS`、`5F` 精致餐饮与 `6F SkyシアターMBS`（40 级弧形白梯 + 7F 夹层 + 64 段灯环）/`GiGO Arcade Café`/`STARBUCKS`；全量 208 套件 / 1,191 单测、7 项自动门禁、**15/15** 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **梅田直连商圈 Phase 1：INOGATE 大阪 `6F` 空中大堂、`TSUTAYA BOOKSTORE & STARBUCKS`、`SHARE LOUNGE`、`6F スカイガーデン` 露天庭院与 `EV3–EV6` 直通穿梭梯（`2026-12-26`，PR #34 / `7f1d086`）。** 向 `references/` 归档 33 份资料（`inogate-osaka` **57 份 / 18.53 MB**）；抬升 `4fbf020a` 至 `38.2 m` 并补建 7F–8F 肋纹塔冠，切开 `5F→6F ESCAホール` 双扶梯，新增第 53 部 `inogateOfficeShuttleLift`（`1F↔2F↔6F`）；全量 207 套件 / 1,182 单测、7 项自动门禁、**15/15** 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **梅田直连商圈 Phase 0：Detour `navZones` 容量分区治理、`kitteFloor(p)` 楼栋层标与 `<= 560` 地名护栏（`2026-12-26`，PR #33 / `136f339`）。** 在 Layer 1 `src/core/world.ts` / `route.ts` 与 `tools/lib/navBake.mjs` 落地站无关 `NavZone` 多边形位掩码隔离，于大阪配置 13 处死胡同商业高/地下分区将最坏跨梅田 Detour A* 节点由 `48,839` 压降至 `40,355`（Phase 3 收官后仍控在 `41,804 < 45,000`），新增 `kitteFloor(p)` 与 `umeda-capacity-guardrails.test.mjs` 长期契约守门。

- [x] **大阪站城（OSC）Phase 6（最终章）：大阪格兰维亚大酒店（Hotel Granvia Osaka）`1F` 完整大堂、可乘 `1F ↔ 19F` 五联直通高速电梯 `No. A–E` 与 `19F` 空中大堂（`y = 76`）100% 收官（OSC Phase 0–6 全七阶段竣工，`2026-12-25`，PR #32 / `6957a9c`）。** 查阅并向 `references/` 补归档 22 份格兰维亚 `1F & 19F` 官方平面图、2026-10 手册 PDF 与 2019–2026 室内外实景照（全库 **963 份 / 399.94 MB**，`south-gate-daimaru` **135 份 / 37.90 MB**）；精密切分 `southElevation.ts:granvia()` 塔楼于 `y∈[75.85, 81.80]` 开启南北双面通高全景玻璃幕墙（北瞰 JR 大阪站大屋顶与梅北高楼、南俯御堂筋与阪神夜色，保留 `118.64 m` 屋顶轮廓与 `17F` 西露台零干涉）；实装第 52 部公共电梯 `granviaExpressLift`（`No. A–E`、`1F ↔ 19F` 双停直达、活显 `1F`/`19F` LED 与实乘 Car `C` 轿厢，全站 **52 电梯 / 189 候梯点**）；完整构建 `1F` `CAFE & DINING IGNITE`、`ティーラウンジ (Tea Lounge)`、礼宾台与皇家紫纹章包柱，以及 `19F` 空中大堂（水都大阪波纹前台与浪速锡器透光展柜、衣帽间、全景长椅、自助精算机、问询岛台、装饰性 `5+3` `21F–27F` 客室梯厅与封闭 `20F` 宴会大阶梯、肋拱天窗 `ラウンジ リバーヘッド` 与全 6 家标志性高空餐厅/酒吧：`大阪 浮橋` / `しずく`、`バー サンドバンク`、`フレンチ フルーヴ`、`スカイダイニング アブ`、`鉄板焼 季流`；按 Option 2A 保持 `17F` 西露台与不开放 `20F` 宴会厅；全站 **484 地名 / 485 寻路端点 / 530 机位**）；全量 **205 套件 / 1,175 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`39.33 kB` Layer 0 首包、14/14 处 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（`59.9–60.1 FPS` / 驻留 `124` 程序）100% 通过。

- [x] **大阪站城（OSC）Phase 5：南门大楼 `LUCUA SOUTH` `10F–13F`（`LUCUA キャラクターズワールド`）、`9F 改装中` 围挡过道井道与既有 `14F–16F`（`sunLayout.ts`）垂直对接 100% 收官（`2026-12-25`，PR #31 / `14817e4`）。** 查阅并向 `references/` 补归档 27 份 `LUCUA SOUTH 10F–13F` 官方平面图与 2023–2026 室内/预热实景照（全库 **941 份 / 388.73 MB**，`south-gate-daimaru` **113 份 / 26.70 MB**）；镂空南门大楼 `10F–13F` 外壳与 SE `corner()` 真透光落地弧形全景玻璃（齐平 `k=4..8` 窗间板于 `10F–14F` 梁缝零悬空梁，封补 `14F` 西北退台屋面）；延伸东梯 `#7–10`（`B2F–14F` 13 停层）与南贯通梯 `#31–33`（`B1F–16F` 14 停层、`10F–16F` 朝 `-Z` 开门）跳过 `4F/5F/9F` 直通 `14F–16F`（全站 **51 电梯 / 187 候梯点**，自动启用双列紧凑 `#lift-buttons.cols-2` 选层面板）；实装 14 组成对 `8F→14F` 扶梯（全站 **270 梯段 / 340 扶梯带**，`8F→10F` 包裹双语 `9F 改装中` 围挡井道，`13F→14F` 东/南双塔无感接入 `14F` 餐饮层）；还原 `10F` `JOJO`/`IGGY`/`namco`/`GUNDAM HEAD LAB`/万代群、`11F` `ちいかわ`/`サンリオ`/`TAMASHII NATIONS`/`EVANGELION`/`ナガノマーケット`、`12F` `JUMP SHOP`/`PUPPET SUNSUN`/`NARUMIYA`/`STAR WARS`/`LEGO`/`ULTRAMAN`/`刀剣乱舞`、`13F` `Nintendo OSAKA`/`Pokémon Center OSAKA`/`ONE PIECE`/`CAPCOM`/`Harry Potter Mahoudokoro`/`POP MART` + 远西 `SQUARE ENIX NEXUS "2026.12.23 OPEN"` 黑曜石预热围挡及 `10F–12F` 官方 `"coming soon"` 围挡（全站 **476 地名 / 477 寻路端点 / 518 机位**）；全量 **204 套件 / 1,171 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`39.33 kB` Layer 0 首包、18/18 处 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（`59.8–60.2 FPS` / 驻留 `124` 程序）100% 通过。

- [x] **大阪站城（OSC）Phase 4：南门大楼大丸梅田店 `6F–8F` 室内全层、`5F` 时空广场 ↔ `6F` 平层直通玻璃门廊、东南弧形玻璃全景展望廊与 `4F/5F 改装中` 围挡过道井道（大丸梅田店 `B2F–8F` 100% 收官，`2026-12-25`，PR #29 / `f9c1cfe`）。** 查阅并向 `references/` 补归档 18 张大丸 `6F–8F` 与 `4F/9F` 改装 2025–2026 实景照（全库 **914 份 / 382.79 MB**，`south-gate-daimaru` **86 份 / 20.75 MB**）；中空南门大楼 `6F–8F` 外壳与西南咖啡凹室、在东南弧角开启真透光落地全景幕墙（齐平 `k===3` 梁缝零遮挡）、打通 5F 时空广场南端 **`5.90 m` 实穿玻璃门廊**无缝直入大丸 `6F`（`5F→6F` 层标自动切换、公共 `0` 过闸）；延伸东梯 `#7–10`（`B2F–8F` 8 停层）与南贯通梯 `#31–33`（`B1F–8F` 7 停层，`6F–8F` 朝 `-Z` 开门）至 `8F` 并按实景跳停改装中的 `4F/5F`（全站 **51 电梯 / 175 候梯点**）；实装 9 组成对 `3F→6F→7F→8F` 扶梯（全站 **256 梯段 / 312 扶梯带**）并包裹写实 `4F・5F 改装中` 围挡井道；全层还原 `6F` `EXPO 2025` / `TOP TOY` / 女装 / 西南 `HARBS`、`7F` 东北 `アートギャラリーウメダ` / `mofusand` / 名品手袋童装婴儿室 / 西南 `CACAO SAMPAKA`、`8F` 浅橡木高尔夫男装馆 / 西南圆拱 `コーヒーサロン 蘭館` 及东南弧形玻璃御堂筋全景展望廊（全站 **459 地名 / 460 寻路端点 / 502 机位**）；全量 **202 套件 / 1,163 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`13.78 kB` Layer 0 零泄露首包、13/13 处 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（`138.9–144.0 FPS` / `118` 程序）100% 通过。

- [x] **大阪站城（OSC）Phase 3：南门大楼大丸梅田店 `B2F–3F` 室内全层、CROST 地下四连口、JR `3F` 南北连络桥双入口与 3 座室内垂直电梯（`2026-12-25`，PR #28 / `c10fd5a`）。** 查阅并向 `references/` 补归档 23 份大丸 `B2F–3F` 官方平面图与 2023–2026 室内实景照（全库 **896 份 / 375.77 MB**，`south-gate-daimaru` **68 份 / 13.73 MB**）；镂空南门大楼 `B2F–3F` 外壳与南扩翼，在 `3F` 南北连络桥北墙实开西/东双自动玻璃门入口直连大丸 `3F`，在 `B1F` CROST 中央南通道实开 4 处大丸公共直连门廊（`0` 过闸），新增 **3 座大丸低区室内公共电梯**（`daimaruEastLift` `B2–3F`、`daimaruSouthExtLift` `B1–3F` 贯通轿厢 `-Z/+Z/+Z/-Z` 且禁停 `B2F`、`daimaruShuttle34Lift` `2F–3F`，全站 **51 电梯 / 169 候梯点**）与 **9 组 `B2F↔3F` 成对扶梯**（全站 **247 梯段 / 294 扶梯带**）；实装 2026 年 12 月新开 `B2F ヤマダストアー`（8 通道市集 / `立喰い寿司` / `窯焼きピッツァ` / 红酒试饮沙龙 / 烘焙咖啡与花店）、`B1F ごちそうパラダイス` 西馆玻璃球吊灯甜品大堂（`りくろーおじさん`/`喜八洲`）与东馆（`RF1`/`D-Baguette`/`STARBUCKS RESERVE` 梯厅）、`1F` `ROLEX`/`OMEGA`（完整保留大阪格兰维亚大酒店 `1F` 西前厅）、`2F` 美妆主廊与西南角景观 `STARBUCKS` 及 `3F` `PRADA`/`GUCCI`/`STAR JEWELRY`/`ROYAL ASSCHER`/`Tax-Free`（全站 **449 地名 / 450 寻路端点 / 491 机位**）；全量 **200 套件 / 1,146 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`13.24 kB` 首包、16/16 处 4K 两轮实机审图及 Chrome/Edge 双端 `npm run check`（`137.3–144.0 FPS`）100% 通过。

- [x] **大阪站城（OSC）Phase 2：北门大楼 LUCUA & LUCUA 1100 `7F–9F` → `10F` 上部室内商业层与 `6.0 m` 挑空 `9F` 旗舰全面贯通（北门大楼 `B2F–11F` 收官，`2026-12-25`，PR #26 / `9289484`）。** 查阅并向 `references/` 补归档 22 张 LUCUA `7F–9F` 2024–2026 室内照（全库 **873 份 / 371.32 MB**）；镂空双翼 `7F–9F` 建筑外壳（保持 `7F` 跨翼室外连廊双入口直连、`8F`/`9F` 严禁跨桥），将 4 座 LUCUA 垂直电梯全部延伸至 **`10F`**（12 停层 `B2–10F` `carillonLift` 新开 `10F` 东馆梯厅直通 `LUCUA DINING`，全站 **48 电梯 / 158 候梯点**），续建 12 组 `6F→10F` 成对扶梯（全站 **238 梯段**）并切空 `6F` 吊顶井口；实装 `LUCUA 1100` `7F` `bills` / `KEYUCA`、`8F` `isetan Men's Style` / `SANWA COFFEE WORKS`、`6.0 m` 挑空 `9F` **梅田 蔦屋書店** 椭圆书墙 + `Starbucks` + 霓虹 `SHARE LOUNGE` + `Camera Kitamura Apple ASP` + `LE GARAGE`，以及 `LUCUA` 东馆 `7F` `URBAN RESEARCH` / `WIRED CAFE`、`8F` 2024 **`無印良品 MUJI`** / **`どんぐり共和国`（吉卜力）** + `キキの看板`、`6.0 m` 挑空 `9F` **梅田ロフト（LUCUA Osaka LOFT）** + `Starbucks` + `baseyard tokyo` + `LUCUA HALL`（全站 **430 地名 / 431 寻路端点 / 477 机位**，`14F` 天空农园 18:18 按实景闭园）；全量 **199 套件 / 1,141 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`13.24 kB` 首包、17/17 处 4K 三轮实机审图及 Chrome/Edge 双端 `npm run check`（`138.1–144.0 FPS`）100% 通过。

- [x] **大阪站城（OSC）Phase 1：北门大楼 LUCUA & LUCUA 1100 `1F–6F` 全层室内漫游与垂直交通（`2026-12-25`，PR #25 / `809715d`）。** 查阅并向 `references/` 补归档 24 张 LUCUA `1F–6F` 2024–2026 室内照（全库 **851 份 / 365.17 MB**）；镂空双翼 `3F–6F` 建筑外壳并实开 **13 处 `3F`/`5F` 出入口**（`4F`/`6F` 保持中庭观景窗、无跨翼天桥），延伸 `carillonLift` 至 **8 停层 `B2–6F`** 并新增 **3 座室内公共翼梯**（全站 **48 电梯 / 142 候梯点**）；实装 `LUCUA 1100` `1F→6F` 交叉扶梯核与 `2F–4F` 三层挑空 + `isetan Urban Market` / `@cosme OSAKA` / `isetan Closet` / `Pathfinder` / 东侧 `※改装中` 围挡 / `Disney Store` / `chano-ma` / `LUCUA OUTDOOR` / `mont-bell` / `OSHMAN'S` / `ABC-MART GRAND STAGE`，以及 `LUCUA` 东馆东西双组 `2F→6F` 扶梯塔 + `BEAMS` / `TOMORROWLAND` / `RELAQUA` / `DIESEL` / `Afternoon Tea LOVE&TABLE`（观大屋顶透景窗） / `sanrio house` / `PLAZA`（全站 **406 地名 / 407 寻路端点 / 226 梯道 / 462 机位**）；全量 **198 套件 / 1,136 单测**、`routes`/`grid`/`sightlines`/`coplanar: 52`、`13.24 kB` 首包、16/16 处 4K 实机审图及 Chrome/Edge 双端 `npm run check`（`137.9–144.0 FPS`）100% 通过。

- [x] **大阪站城（OSC）20 导航层、南门本地层标、双列紧凑 UI 与 4K 共享渲染工具包底座（Phase 0，`2026-12-25`，PR #24 / `a71ab10`）。** 全局 `levels`/`floorNames` 扩展至 **20 层**（`B2`–`19F`，新增 `6F y=22`、`8F y=29.5`、`13F y=51`、`19F y=76`），导出 `southGateFloor(p)` 与 `herbisFloor(p)` 共存于 `floorLabel(p)`，落地 `#floors.cols-2`（`>16` 层）与 `#lift-buttons.cols-2` + `#lift-choice.wide`（`>8` 停层）双列紧凑面板；新建 `oscSharedArt.ts`（`oscFloorVisibility`、`OscSignAtlas`、`oscRetailPbr`、`addOscHoarding` 及 `resetArt()` 零泄露清理）、统一 `'station-paving-osc-upper'` 着色器缓存键（保持 118 着色器程序）、提升 Detour `maxNodes: 65535` 并刷新 3F 南门花岗岩导览柱 2026 文本与实机截图；全量 **197 套件 / 1,131 单测**、`routes`/`grid`（全 20 层）/`sightlines`/`coplanar: 52`、`13.24 kB` 首包及 Chrome/Edge 双端 `npm run check`（`138–144 FPS`）100% 通过。

- [x] **JR 大阪站站内精细化 Phase 5（最终收官）：站台安全门与运维设施、11 番西挡风玻璃幕墙、东西延伸段/连桥声学顶、30 座实时联动信号机与大屋顶补完（`2026-12-24`，PR #23 / `ede565b`）。** 查阅并向 `references/` 补归档 12 张 2020–2026 站台/信号/大屋顶实景照（全库 **827 份 / 357.92 MB**）；启用 3/4 番 2026 昇降式绳门（全站绳门 `3, 4, 5, 8` 番），实装 1/2 番活跃开放式 `セブン-イレブン キヨスク 1番のりば`（移除旧失实 `kiosk56`/`kiosk78` 并转为站务室 `staffBooth56` 与 FR 排烟控制核心 `controlCore78`，零虚构 3/4·9/10 亭与零站台吸烟室），补齐 6 座高架 `駅員詰所`、3 座 FR 控制核心、18 组 CURICO、34 组候车长椅、11 座官方壁挂 AED 与面向 `±X` 的 `+ AED` 侧牌、105 处紧急停靠单元（按钮/对讲/`SOS` 侧牌/柱顶红灯）、全 15 股道 138 处顶部 ITV/出发反应标识/凸面安全镜、全 8 岛 1,499 块 `+Y` 法线横向黄色引导盲道及升级版 11/21/24 番特急与 22/23 番 `直通快速 8両` 地贴；重建 11 番西段钢化挡风玻璃幕墙，补齐东西延伸段站名牌/车号灯箱/黄黑端头门/6 座站外 FR 排烟立管、雨棚穿孔电缆桥架/天沟雨水管与 3F 连桥声学顶；实装全 15 股道 30 座 `trainState()` 实时联动三灯位信号机与道床转辙机/阻抗联结器/公里标/声屏障，补齐大屋顶 `x=±88` 山墙抗风桁架/高棚灯与南侧 14 根巨柱雨水管/防撞护笼（全站 **374 地名 / 45 电梯 / 122 候梯点 / 213 梯道 / 448 机位**）；全量 **1,124** 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、11 处 4K 机位像素缺陷闭环复验及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **JR 大阪站站内精细化 Phase 4：梅北地下 B1/B2 未来车站、B2 西口联络通道、三处 M2 夹层与御堂筋 9 号口（`2026-12-24`，PR #22 / `9d441f2`）。** 查阅并向 `references/` 补归档 1 份官方 M2F 店位图与 30 张 2023–2026 实景照（全库 815 份 / 355.04 MB）；完成梅北 B1 全厅圆形声学灯盘与拉丝铝/浅橡木/哑光黑吊顶、14 m `JR WEST LABO` 「水の都・大阪」水景巨幕 + 5 联 LCD + `SEASONS` 触控台、`AE/97` 旁 `トイレDX` 感应洗手间与哺乳室（退役旧 `umekitaPaidWestWC`）、`COLD+` 旅弁当可视自贩机、`SPACER` + `STATION WORK`、壁挂 AED、闸外 AI 案内亭与 `21・22`/`23・24` 炭黑蓝光门廊；梅北 B2 `94–97` 全封闭玻璃防烟门廊与钴蓝 LED 扶梯光带、21 番线动态全彩 PSD LED 顶带/状态灯/65" 竖屏、16 根赤白斜线顶箍中间结构柱 + `ご案内 Information` 信息板 + `消火栓` 及 22/23 番西端液压 `車止め` 车挡；B2 西口联络通道 `AB`/`AC` 对向无障碍吊牌、7 块距离牌、6 座消防栓/非常通报柜、9 只 CCTV 与 B1 `umekitaBank` 炭黑门廊/转角墙；三处 M2 夹层严格按官方图采用 **Option A（无虚构北侧 M2 横连廊）** 实装全部 3 座检票内洗手间、樱桥/中央 `600×600` 格栅顶、洞石/白瓷砖/黄铜扶手、酒红圆角包柱、`U-1`/`S-2` 寄存柜、5 座数字钟、翻新 `A-1 Bakery` 与 `QB HOUSE`、精确 23 面 `大阪環状線集中シート23` B0 海报、御堂筋 11 番线 M2 卡拉拉大理石/黑白斜纹花岗岩/2026 **`敦賀のりかえ 北陸新幹線`**（零 2024 年前 `金沢のりかえ`）及御堂筋 9 号口白色背光门楣 + 14 面阶梯壁面海报（当时全站 375 地名 / 45 电梯 / 122 候梯点 / 213 梯道 / 437 机位）；全量 1,120 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、19 处 4K 机位两轮审图纠偏及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **JR 大阪站站内精细化 Phase 3：CROST B1、西口 UMEST、御堂筋与南口站内补完（`2026-12-24`，PR #21 / `94c627e`）。** 查阅并向 `references/` 补归档 24 张 2024–2026 实景照（全库 784 份 / 350.25 MB）；拆除最后 2 处旧实心体（错置 `umest` 与旧 `crost`），实装 B1 樱桥 CROST 15 店商街 / 壁挂 AED / `#67–#69` 扶梯 / `24.6 m` 大丸 B1 中央南直连通道 / 樱桥地下街 `42.45 m` B0 展墙与 7 吊旗；迁驻 JR 西口严格未入闸公共区的 `EKIMARCHÉ UMEST` 8 店（`101–103` 与 `201–205` 含东南角 `201` 7-Eleven）、荒木飞吕彦 Ø1.98 m 彩绘玻璃球 `THE FOUNTAIN BOY`、西口闸内大理石洗手间核 `87–89` 与 10 组黄色包柱、西口–樱桥四桥筋高架下过街；改建 2025 可步入式 `麺家 大阪店` 并在御堂筋南口补齐 `マネケン`、南口 3 联活显 LED / Big Sheet / `水の時計` 青铜铭牌 / 1st–5th 代历代展廊、3F #7 & B1 #5 2026 脸部识别专用闸道、2F 中庭 4 洒水柱与 LUCUA 1100 西入口、第 45 部南门全景公共电梯 `U`（`B1/1F/2F`）与直达 `2F↔B1` 扶梯 `#62` 及 1F 北大厅密闭瓷板顶（当时全站 368 地名 / 45 电梯 / 122 候梯点 / 213 梯道 / 418 机位）；全量 1,114 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、19 处 4K 机位 (+ 4 复核机位) 多轮审图纠偏及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **JR 大阪站站内精细化 Phase 2：1F 中央服务核心、Entrée Marché 穿行改造、中央白肋拱顶、Eki Marché 大阪 50 店与樱桥口闸内大厅（`2026-12-24`，PR #20 / `7da2748`）。** 查阅并向 `references/` 补归档 1 份 1F 平面图与 29 张 2024–2026 实景照（全库 760 份 / 348.30 MB）；移除 5 处旧实心体（`stationService`/`entreMarche`/`ekiNorth`/`ekiMarket`/`sakura`），实装步入式中央服务核心（`TiS`/`Travel Service Center OSAKA`/`みどりの窓口` 7 席窗口/红楣 `Crosta 大阪`）、东西/南北可穿行中央商业厅 `Entrée Marché`（`551 蓬莱`、`OPAQUE.CLIP`、`ラ・パレット`、`DELI CAFE KITCHEN`，零 `マネケン`/`エキマルスイーツ`）、1F 中央白肋拱顶与东侧 7 m 通路、中央闸内 `駅スタンプ` 与设施；重构 50 单元可穿行 Eki Marché 大阪 1F（`エキマルひろば`、`With Green`、双通道 `BIO-RAL`、厨房餐饮街 `R09–R24`、熟食街 `F01–F19`、西南角就位 `G01 エキドンキ` & `R01 STARBUCKS`、开放式 `G02 7-Eleven`），修正 Eki Marché 大阪口为全 8 通道 IC 专用配竖纹磨砂门廊，翻新 1F 樱桥口闸内大厅（密闭平白顶、6 根发光斜翼 ICOCA 柱、暖亮玻璃站务室、`エキマルスイーツ 大阪店`、活显发车屏与单面黄色宽出口牌；当时全站 352 地名 / 44 电梯 / 399 机位）；全量 1,109 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、13 处 4K 机位两轮纠偏及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **JR 大阪站站内精细化 Phase 1：垂直电梯活显与 3F/5F 贯通、3F 连络桥口与南门 2026 重构、5F 时空广场 2026 乃村翻新（`2026-12-24`，PR #19 / `8a3a0d5`）。** 查阅并向 `references/` 补归档 1 份 3F 平面图与 32 张 2024–2026 实景照（全库 730 份）；修复全部 25 组电梯待机实时楼层 LED，加高 6 部 3F 连桥梯井道至 `y=17.35`，北楼中庭梯扩至 8 停层含 `3F` 并重塑东/南井道立面与 3F/5F 梯厅，新增第 44 部南门连络桥 2F↔3F 玻璃贯通公共梯（全站 119 候梯点）；3F 闸内实装铝条板吊顶/番线包柱/天蓝 ICOCA 亭与 AED/北侧第二座 `Heart-in`，公共区升级 `oscInfo3f`、双面吊牌、中空 `LUCUA 1100 3F` 与办公塔门廊、2026 南门玻璃格墙与藏蓝/鹅黄 3F 扶梯徽章；5F 时空广场实装 6 片草坪/雕塑座椅/雪松长椅/三层木栅银钟/`Bar del Sole` 15 m 南扩夜色露台（零 `英国屋`）并打通 `z=62` 大丸 6F 联络口散步道（全站 344 地名 / 44 电梯 / 386 机位）；全量 1,103 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、16 处 4K 两轮审图纠偏及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **阪急百货梅田本店 9F 祝祭广场（2026 圣诞集市「Tie the Magic」）与 10F うめだスーク 梅田集市 / HANKYU BEAUTY MAISON 深度建设（`2026-12-23`，PR #18 / `2bb5d0f`）。** 查阅并向 `references/` 补归档 3 份 2026 官方图与 20 张带日期 9F/10F 室内实景照；启用 `9F` 导航层（全站 15→16 层），将 `hankyuDeptLift` 延伸至 6 停层（`B2–2F/9F/10F`，全站 116 候梯点），新建 9 m 宽祝祭广场大阶梯、2 组 9F↔10F 成对扶梯、四层挑高 9F 圣诞集市/催场/三家实名咖啡馆/文化翼及 10F 玻璃俯瞰回廊/梅田集市 Souq/HANKYU BEAUTY MAISON/中庭上层立面与 8.5 m 圆形灯架镜球（全站 340 地名 / 209 梯道 / 371 机位），全量 1,099 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、10 处 4K 实机两轮审图及 Chrome/Edge 双端 `npm run check` 60 FPS 100% 通过。

- [x] **北门大楼 LUCUA & LUCUA 1100 B1F 商业通道与 B2F 美食层深度建设（`2026-12-23`，PR #17 / `3c312f6`）。** 按 `references/` 官方 2026 平面图与新归档 24 张带日期 B1F/B2F 实景照，补建 B1F LUCUA 1100 西馆（GU / UNIQLO / 麦当劳 / Natural Kitchen + Grand Front 北连廊）与 LUCUA East 穿行商街（22 店）、B2F 西翼 `LUCUA FOOD HALL & Kitchen & Market`（15 店）与中东/东翼 `LUCUA バルチカ`（26 店），新增 4 组 B2↔B1 成对扶梯与夹层井道围裙、延伸中庭观光梯（B2–10F）与御堂筋侧钟琴梯（B2–2F）至 B2（当时全站 333 地名 / 114 候梯点 / 206 梯道 / 361 机位），全量 1,093 单测、`routes`/`grid`/`sightlines`/`coplanar: 52`、10 处 4K 实机像素审图及 Chrome/Edge 双端 `npm run check` 100% 通过。

- [x] **独立实景素材子模块建设与双仓许可证切换（`2026-12-21`，`17a24e1` – `bc0c708`）。** 新建私有仓库 `TzeHimSung/jr-eki-references` 并以 Git Submodule 挂载至 `references/`（收录梅田 7 大分区 / 21 个商业综合体与换乘单元共 650 份官方楼层图、设计图纸与实景照片，配套 [tools/refs.mjs](../tools/refs.mjs) 审计/索引工具与 [architecture.test.mjs](../tests/core/architecture.test.mjs) 运行时隔离守门，全量单测增至 1,088 项）；更新协作约定与全部项目文档确立“先查本地子模块、再补搜线上”的开发流程，并将主仓与素材子模块统一切换为 `MITNC-1.0` 许可证。
- [x] **JR 大阪站站内全域细节补齐与 43 部无障碍电梯闭环（Wave 1–4，PR #15 / `8f26536`）。** 完成 1F Eki Marché / UMEST / Entrée Marché 多面开放与中央服务大厅三面翻新、1F/3F/B1 闸内精算机与洗手间门廊、3F OSC 综合问讯台；北楼中庭梯扩停 5F/7F 并清零幽灵轿厢、新增第 42 部南门太阳广场电梯（1F–16F 覆盖 15F）与第 43 部 INOGATE 1F–2F 穿梭梯、延伸梅北绿境与大丸中央电梯至 B1 并封齐梅北 B2 井道；JR 8 座站台实装 7 座空调玻璃候车室、2 座站台亭、16 组 CURICO 饮品机与回收箱、3–10 番彩色排队带与降车区、3/21/24 番动态特急座席 LED、女性专用车与停止位置标牌及梅北双面柱牌；补齐 LUCUA 1100 1F 双面展馆、2F 吊顶封口、大丸 B1 `ごちそうパラダイス` 8 家实名店与中央北/CROST/大丸 B1 地下连廊导视。当时全量 1,087 项单测（现已扩至 1,088 项）、`coplanar: 52`、`routes/grid/sightlines` 全 0 故障、14 张 4K 实机审图纠偏及 Chrome/Edge 双端 `npm run check` 100% 通过。
- [x] **多站四层模块化架构重构与东京/新宿骨架预留。** 抽离 `src/core/runtime/` 与 `src/kit/`、隔离 `public/shared/` 与 `public/stations/<id>/`、统一多站 CLI（`--station <id>`）、将大阪站按标准蓝图归类并收口电梯至 `lifts/index.ts`、预置通过类型检查的 `src/stations/tokyo/` 与 `src/stations/shinjuku/` 空骨架（保持 `enabled: false`），并建立 `tests/core/architecture.test.mjs` 与 `station-contract.test.mjs` 守门测试。
- [x] **北门大厦 3F 室外空中连廊全线贯通与第 41 部公共电梯实装。** 补齐钟琴广场 2F→3F 东南开放式步梯、3F 东观景平台、东段寄存柜与洗手间、3F 中庭东门廊、西段连廊与洗手间、风向之庭 3F→2F 室外步梯及北楼西侧 1F–3F 公共电梯。
- [x] **梅田全域无障碍直梯闭环、多停层寻路根治、`E` 实时发车表与 2D 地图路线预览。** 接入 JR 大阪 1–11 / 21–24 番与阪急三线 2026-12-15 实时发车倒计时及 5 座地下换乘站官方固定方向指引；2D 地图支持悬停浮标、双击开导、青色虚线预览与步行 ETA。
- [x] **32 点位 4K 深度实机巡检修复。** 升级东梅田 `T20` 谷町线紫底柱屏并补齐北通道吊顶接缝、上移 NOMOKA 居酒屋灯笼让清招牌、修复 9 处旧版越界/贴墙巡检机位。

### 下一阶段与远期规划（未立项）

- [ ] **梅田其余商业综合体与地下/步行通廊深度补完（未立项）。** 大阪站城（OSC）Phase 0–6、西口/梅北直连核心（INOGATE 6F、KITTE B1–6F、Grand Green Park Tower 1F–2F & 3F、Green Place 精修）以及 **Grand Front 大阪全楼层（南馆 B1–9F、北馆 B1–9F、大阪洲际酒店 1F/2F & 20F）**均已 100% 收官；后续可按需立项拓展 LINKS UMEDA / 友都八喜中高楼层、阪神/阪急余下楼层、HEP FIVE / 茶屋町或 Whity / DIAMOR 细部延展。
- [ ] **其它站点。** 本轮不调整开站状态。[车站注册表](../src/stations/registry.ts)当前可选择大阪和东京，新宿仍未开放。

## 复现

使用 [Node.js 24 和生产构建](development.md#本地启动)。完整检查按[验证矩阵](development.md#验证矩阵)执行。先运行 `npm run build`。`survey.mjs` 现内置 **1,309 个机位**，常规模式会自动在选站页选择 `2160p` 4K（`--baseline` 保持默认 `auto`），每次调用都会改写 `.cache/survey/checkpoints.json`。

本轮短回归：检查 1F 北侧高速巴士中心、COCOLO/办公塔/交番/西段饰面，玻璃的外观、反向窗口和叠门收纳，复看各商街的柜台及顾客区、梯底、梅北两座上地面出口和触控屏。一次不带参数的 `npm run survey` 依次覆盖全部 1,309 个机位。

```sh
npm run build
npm run survey -- bus-center-north-entry bus-center-south-entry bus-center-counter bus-center-lounge north-koban-south north-koban-west cocolo-office-corridor office-tower-1f-portal north-hall-west-frieze akatsuki-doors
node --experimental-strip-types --test tests/stations/osaka/jr-north-completion.test.mjs tests/stations/osaka/service-screens.test.mjs tests/stations/osaka/seating.test.mjs
npm run survey -- akatsuki-vision akatsuki-doors akatsuki-bus-return tabidachi-glass tabidachi-hokuriku-concourse tabidachi-hokuriku-south south-central-in south-central-out
npm run survey -- south-61-street south-62-lobby south-70-hall south-71-hall south-72-turn south-73-b1 south-74-shared corner-prayer
npm run survey -- atrium-void-east atrium-void-west atrium-lift-3-close atrium-lift-5-close mido-551-showcase m2-a1-chiller eki-tasting-on office-west-recess
npm run survey -- atrium-2f-west-glazing atrium-2f-east-glazing atrium-2f-nw-return sky-west-rail sky-west-rail-return south-3l-east-rail
npm run survey -- ikari-glass-west ikari-glass-east central-atm-face central-atm-reverse prayer-entrance prayer-pebble-roof
npm run survey -- eki-door2 eki-door5 eki-westsign eki-ganko-counter eki-hiroba-table eki-f17-return eki-sakura-window
npm run survey -- crost-06-clinic-glass crost-10-atms crost-13-griddle crost-15-dining umest-101-inside umest-102-outside umest-201-b-door umest-204-glass
npm run survey -- m2-heart-doors m2-shiotsuru-booths m2-qb-return central-loop-30 central-soffit-east central-direct-78 platform-11-bento-glass
npm run survey -- bridge-mid-n bridge-outer-glass bridge-paid-machines bridge-iicot-earrings express-window toki-south-menu toki-wrap
npm run survey -- umekita-b1-labo-entry umekita-b1-labo-face umekita-b1-digital-east umekita-b1-vacancy umekita-b1-coldplus
npm run survey -- umekita-exit-b1-one-steps umekita-exit-1f-one-lip umekita-exit-b1-two-turn umekita-exit-1f-two-upper umekita-exit-b1-ggo-return
node --experimental-strip-types --test tests/stations/osaka/station-glazing.test.mjs tests/stations/osaka/station-edge-glass.test.mjs tests/stations/osaka/umekita-exhibit.test.mjs tests/stations/osaka/umekita-street-exits.test.mjs

# 南口和 East Court 保留路径
npm run survey -- south-windows-west mido-manneken-south south-stair-down south-stair-up south-stair-turn south-stair-lockers
npm run survey -- south-metro-down south-metro-up crost-qb-return crost-shirts-east crost-shirts-aisle south-metro-sign
npm run survey -- east-mido-entry east-mido-ticket east-mido-tables east-mido-pass east-mido-return east-heart-front
npm run survey -- east-heart-interior east-heart-exit deli-door deli-bakery deli-loft book-in
npm run survey -- book-travel book-out episode-entry episode-north episode-south ikari-entry
npm run survey -- ikari-deli ikari-wine ikari-aisle ikari-out north-jr-heart north-jr-devices
npm run survey -- north-jr-side north-jr-lottery north-jr-coffee north-jr-counter north-jr-tables north-jr-coffee-out
npm run survey -- north-jr-paid central-piccolo-front south-stamp-inner mido-noodles-standing mido-56 mido-eleven
node --experimental-strip-types --test tests/stations/osaka/south-passage-art.test.mjs tests/stations/osaka/jr-north-shops.test.mjs tests/stations/osaka/east-court.test.mjs tests/stations/osaka/deli-cafe.test.mjs

# 上一次的中央厅、站台和售柜保留路径
npm run survey -- central-midori-interior central-north-crosta central-entree-interior central-deli-north-main central-deli-south central-karafune-front
npm run survey -- la-palette-front court-pharmacy-north court-index-west court-foxylash-lobby court-opaque-east central-steps-taxi-return
npm run survey -- central-delicius central-goemon-room central-piccolo-front central-piccolo-counter mido-noodles-tickets mido-noodles-standing mido-noodles-return
npm run survey -- m2-central-30 umekita-b2-portal94-glass waiting-11-interior track21-cabinet entree-snacks court-index-stair central-goemon-front
node --experimental-strip-types --test tests/stations/osaka/east-passenger.test.mjs tests/stations/osaka/court-south.test.mjs tests/stations/osaka/seating.test.mjs
```

以下为其它区域的巡检命令。

```sh
npm run survey -- gfo-ic-1f-arrival gfo-ic-1f-stressed gfo-ic-2f-shuttle gfo-ic-20f-skylobby gfo-ic-20f-panorama gfo-ic-20f-360 gfo-ic-20f-noka gfo-ic-20f-pierre gfo-ic-20f-adee gfo-ic-20f-lifts gfo-intercon-lift-20f
npm run survey -- gfo-north-6f-umekita-entrance gfo-north-6f-kindai gfo-north-6f-seijuro gfo-north-6f-rojiura gfo-north-6f-window-lounge gfo-north-6f-atrium-top gfo-north-9f-terrace-skylight gfo-north-9f-terrace-west gfo-north-9f-tower-b-skylobby gfo-north-9f-lift-vestibule gfo-north-west-lift-6f gfo-north-lift-9f
npm run survey -- gfo-north-b1-eventlab-foyer gfo-north-b1-eventlab-hall gfo-north-b1-beer-museum gfo-north-b1-concourse gfo-north-3f-muji gfo-north-3f-asics gfo-north-3f-thelab gfo-north-3f-bornelund gfo-north-4f-cafemeal-muji gfo-north-4f-shimano gfo-north-4f-theater gfo-north-5f-hdc gfo-north-5f-kojitusanso gfo-north-5f-shimamura gfo-north-west-lift-2f gfo-north-lift-5f
npm run survey -- gfo-south-7f-dining-plaza gfo-south-7f-labodega gfo-south-7f-hakuundai gfo-south-8f-gimpei gfo-south-8f-joes-shanghai gfo-south-9f-cosmopolitan gfo-south-9f-terrace-south gfo-south-9f-terrace-west gfo-south-9f-tower-a-skylobby gfo-south-9f-lift-lobby gfo-south-lift-9f gfo-south-east-lift-9f
npm run survey -- gfo-south-b1-cellar-link gfo-south-b1-rikuro gfo-south-b1-keyuca gfo-south-b1-concourse gfo-south-3f-wishbone-up gfo-south-4f-jins gfo-south-4f-nose-shop gfo-south-5f-wishbone-bridge gfo-south-5f-north-face gfo-south-6f-kinokuniya-portal gfo-south-6f-kinokuniya-aisles gfo-south-6f-nw-overlook umekita-cellar-lift-1f umekita-cellar-lift-b1 gfo-south-east-lift-2f gfo-south-lift-6f
npm run survey -- ggo-waldorf-1f ggo-park-1f-concourse ggo-park-2f-office-lobby ggo-south-2f-bridge ggo-3f-onsen-ren-foyer ggo-3f-onsen-ren-pool-sky ggo-3f-skybridge ggo-3f-grandtables jam-base-3f-lift jam-base-3f-blooming-kitchen jam-base-3f-blooming-camp jam-base-3f-terrace-j6 jam-base-3f-terrace-sky green-place-food-court green-place-3f-midoribe green-place-lift-3f
npm run survey -- kitte-b1-umeyoko-ring kitte-b1-umeyoko-alley kitte-b1-daily-mall kitte-b1-sunken-garden kitte-2f-red-canopy kitte-4f-atrium-axcross kitte-4f-dining-corridor kitte-5f-fine-dining kitte-6f-sky-theater-foyer kitte-6f-gigo-arcade-cafe kitte-6f-starbucks-concourse kitte-6f-lift-lobby
npm run survey -- inogate-1f-shuttle-ev inogate-2f-shuttle-ev inogate-6f-esca-hall-view inogate-6f-sky-lobby-scope inogate-6f-tsutaya-bookstore inogate-6f-starbucks-ev-corridor inogate-6f-share-lounge-entry inogate-6f-sky-garden-deck inogate-6f-sky-garden-trainview inogate-6f-shuttle-archway inogate-6f-east-corridor-wc
npm run survey -- granvia-1f-ignite-facade granvia-1f-tea-lounge granvia-1f-concierge-marble-foyer granvia-19f-front-desk-panorama granvia-19f-info-counter-guest-lifts granvia-19f-lounge-riverhead-vault granvia-19f-ukihashi-shizuku-lattice granvia-19f-bar-sandbank-emerald granvia-19f-fleuve-midosuji-dining granvia-19f-abu-kiryu-east-wing granvia-19f-north-great-roof-view granvia-19f-express-lift-hall
npm run survey -- daimaru-8f-10f-renovation-shaft lucua-10f-jojo-iggy lucua-10f-namco-portal lucua-10f-gundam-head-lab lucua-11f-chiikawa-arch lucua-11f-sanrio-stage lucua-11f-tamashii-nagano lucua-12f-jump-shop lucua-12f-puppet-sunsun lucua-12f-star-wars-lego lucua-12f-ultraman-token lucua-13f-nintendo-osaka lucua-13f-pokemon-center lucua-13f-onepiece-capcom lucua-13f-harry-potter-capcom lucua-13f-sqex-nexus-popmart
npm run survey -- daimaru-6f-toki-portal daimaru-3f-6f-renovation-shaft daimaru-6f-expo2025 daimaru-6f-toptoy-ladies daimaru-6f-harbs daimaru-7f-art-gallery daimaru-7f-mofusand-bags daimaru-7f-cacao-sampaka daimaru-8f-golf-mens daimaru-8f-rankan daimaru-8f-se-overlook
npm run survey -- daimaru-b2-yamada-market daimaru-b2-yamada-sushi-pizza daimaru-b2-yamada-wine-lounge daimaru-b1-gochipara-west-chandeliers daimaru-b1-gochipara-east-deli-portal daimaru-b1-starbucks-reserve-lobby daimaru-b1-crost-west-portal daimaru-1f-rolex daimaru-2f-cosmetics daimaru-2f-starbucks daimaru-3f-jr-portal daimaru-3f-jewelry daimaru-3f-taxfree daimaru-3f-luxury-prada-gucci
npm run survey -- lucua1100-7f-bills-cafe lucua1100-7f-keyuca-ombre lucua1100-8f-isetan-mens lucua1100-8f-sanwa-coffee lucua1100-9f-tsutaya-entrance lucua1100-9f-tsutaya-loft-starbucks lucua1100-9f-share-lounge lucua-east-7f-urban-research lucua-east-7f-wired-cafe lucua-east-8f-muji-2024 lucua-east-8f-donguri-ghibli lucua-east-9f-loft-starbucks lucua-east-9f-baseyard-tokyo lucua-east-9f-lucua-hall lucua-10f-carillon-portal
npm run survey -- lucua1100-2f-urban-void lucua1100-3f-cosme lucua1100-4f-closet-void lucua1100-5f-disney lucua1100-6f-outdoor-montbell lucua1100-6f-abcmart lucua-east-3f-beams lucua-east-3f-corridor lucua-east-4f-relaqua lucua-east-5f-diesel lucua-east-5f-afternoon-tea lucua-east-6f-sanrio-plaza lucua-3f-carillon-lobby lucua1100-3f-atrium-lift
npm run survey -- p5-11track-west-glass-wall p5-56-west-ext-fr-signals p5-78-east-ext-signals p5-bridge-acoustic-soffit p5-great-roof-gable-south p5-34-rope-doors-safety p5-12-west-seats p5-56-staff-booth-aed p5-78-smoke-core-benches p5-11-express-decals-tactile p5-22-direct-rapid-8car
npm run survey -- west-transfer-ab-lift-sign west-transfer-corridor-wall umekita-b1-transfer-corner-west umekita-b1-labo umekita-b1-restrooms-dx umekita-b1-ekiben-portal umekita-b1-unpaid-concourse umekita-b2-track21-psd umekita-b2-portal94-glass umekita-b2-piers-info umekita-b2-buffer-stops m2-sakurabashi-burgundy m2-sakurabashi-restroom m2-south-cross-a1bakery m2-central-restrooms-north m2-central-loop-strip m2-midosuji-loop-qbhouse m2-midosuji-11track-marble midosuji-exit9-posters
npm run survey -- crost-esc67-southgate daimaru-b1-central-south crost-east-anker-aed crost-west-matsukiyo-esc68 sakurabashi-avenue-wall west-gate-fountain-boy west-gate-umest-north west-paid-hall-restrooms west-paid-hall-exit umest-viaduct-crosswalk umest-terracotta-arcade mido-menya-2025 mido-manneken-south south-gate-led-bigsheet south-waterclock-history face-gate-3f-bridge atrium-2f-lucua1100-west southgate-2f-lift-u-esc62 north-hall-1f-soffit
npm run survey -- central-service-west-facade central-midori-interior central-north-crosta central-concourse-vault central-entree-interior central-east-passage central-paid-hall ekimarche-gate-hiroba ekimarche-gate-paid-approach ekimarche-bioral-aisle ekimarche-kitchen-marche ekimarche-sw-donki sakurabashi-paid-hall
npm run survey -- atrium-lift-3f-lobby atrium-lift-5f-lobby bridge-lift-3f-shaft southgate-lift-i-2f southgate-lift-i-3f bridge-paid-3f-gate bridge-paid-3f-north ns-bridge-south-grid southgate-3f-landing ns-bridge-north-portals toki-5f-turf-south toki-5f-sculpt-lounge toki-5f-bardelsole-terrace toki-5f-south-promenade toki-5f-north-oval-portal
npm run survey -- hankyu-9f-plaza-south hankyu-9f-plaza-north hankyu-9f-christmas-booths hankyu-9f-marufuku hankyu-9f-starbucks-hall hankyu-9f-lift hankyu-10f-overlook-south hankyu-10f-souq hankyu-10f-beauty-maison hankyu-10f-lift
npm run survey -- lucua1100-b1 lucua-east-b1 lucua-b1-grandfront-link lucua-foodhall-west lucua-foodhall-island lucua-barchica-west lucua-barchica-alley lucua-barchica-alley-back atrium-lift-b2 carillon-lift-b2
npm run survey -- eki-marche-gate entre-marche-west station-service-south umest-1f osc-info-3f atrium-lift-5f south-sun-lift-15f inogate-shuttle-1f green-place-lift-b1 platform-waiting-56 platform-waiting-11 umekita-pillar-back lucua1100-1f daimaru-b1-hanshin
npm run survey -- carillon-stair-view carillon-stair-2f carillon-stair-3f sky-corridor-east sky-corridor-lockers sky-corridor-east-junction sky-corridor-west west-stair-3f north-west-lift-3f
npm run survey -- hankyu-dept-lift-b1 hankyu-dept-lift-1f hanshin-dept-lift-b1 hanshin-dept-lift-1f
npm run survey -- hankyu-terminal-lift-2f hankyu-terminal-lift-3f daimaru-lift-1f daimaru-lift-2f
npm run survey -- higashi nomoka izumi metro gfo-north fountain hilton track7 track21 track24 nu
npm run survey -- gfo-south-lift-1f gfo-north-lift-2f cinema-lift-10f kitte-lift-1f links-lift-2f sanbangai-lift-b2 inogate-lift-2f ggo-lift-b1
npm run survey -- grand-green-canopy grand-green-pool yawaragi-winter sun-plaza-winter jr-gold lucua-wall-tree umeda-ice-rink knowledge-tree-1f
```

如需复测多线程转身帧率、换帧追踪或静态共面候选，可在 `npm run build` 后运行（详见[开发与验证](development.md#逻辑渲染和加载)）：

```sh
node tools/turn.mjs
node tools/turn.mjs --walk
node tools/turn.mjs --trace
node --experimental-strip-types tools/coplanar.mjs --details
```

## 实机画面

下图为各阶段的浏览器实机截图（在 `2160p` 4K 预算下渲染并按巡检窗口尺寸保存，均非现场照片；较早的交付图保留当时的模型状态）。

### 2026-12-30 中央通道与玻璃收尾

从晓之广场经启程之钟到南门，最后一行对照两处容易漏看的玻璃。画面来自游戏，点击可查看原图。

| 晓之广场与中央横屏 | 中央北口三组感应门与上亮 |
| --- | --- |
| [![晓之广场与中央横屏](umeda-progress/jr-20261230-akatsuki-vision.jpg)](umeda-progress/jr-20261230-akatsuki-vision.jpg) | [![中央北口三组感应门与上亮](umeda-progress/jr-20261230-akatsuki-doors.jpg)](umeda-progress/jr-20261230-akatsuki-doors.jpg) |
| 启程之钟与层叠玻璃 | 北陆冬旅展板与两侧通道 |
| [![启程之钟与层叠玻璃](umeda-progress/jr-20261230-tabidachi-glass.jpg)](umeda-progress/jr-20261230-tabidachi-glass.jpg) | [![北陆冬旅展板与两侧通道](umeda-progress/jr-20261230-tabidachi-hokuriku-concourse.jpg)](umeda-progress/jr-20261230-tabidachi-hokuriku-concourse.jpg) |
| 从广场回看中央南口 | 出站方向的手拉门和吊牌 |
| [![从广场回看中央南口](umeda-progress/jr-20261230-south-central-in.jpg)](umeda-progress/jr-20261230-south-central-in.jpg) | [![出站方向的手拉门和吊牌](umeda-progress/jr-20261230-south-central-out.jpg)](umeda-progress/jr-20261230-south-central-out.jpg) |
| 2F 中庭扶梯井西缘护栏 | 551 热食柜两层陈列 |
| [![2F 中庭扶梯井西缘护栏](umeda-progress/jr-20261230-atrium-void-west.jpg)](umeda-progress/jr-20261230-atrium-void-west.jpg) | [![551 热食柜两层陈列](umeda-progress/jr-20261230-mido-551-showcase.jpg)](umeda-progress/jr-20261230-mido-551-showcase.jpg) |

### 2026-12-29 JR 大阪站：站房玻璃、商街、候车与互动水幕

#### 三处缺玻璃的前后对照

每行取自本轮施工前后相同的玩家站位、视角和画布规格。西翼入口靠近时门扇会滑开；连廊和楼梯用固定护栏，不增加通路。

| 补装前 | 补装后 |
| --- | --- |
| [![2F 中庭西翼：原来的整跨开口](umeda-progress/jr-20261229-atrium-west-before.jpg)](umeda-progress/jr-20261229-atrium-west-before.jpg) | [![自动玻璃门、两侧固定窗和门上亮窗](umeda-progress/jr-20261229-atrium-west-after.jpg)](umeda-progress/jr-20261229-atrium-west-after.jpg) |
| [![北楼 3F 西连廊：原护栏下沿留空](umeda-progress/jr-20261229-north-bridge-before.jpg)](umeda-progress/jr-20261229-north-bridge-before.jpg) | [![补齐临空侧玻璃和底框](umeda-progress/jr-20261229-north-bridge-after.jpg)](umeda-progress/jr-20261229-north-bridge-after.jpg) |
| [![南楼 3L：右梯临空侧缺护栏](umeda-progress/jr-20261229-south-stairs-before.jpg)](umeda-progress/jr-20261229-south-stairs-before.jpg) | [![加装随梯下降的玻璃护栏与扶手](umeda-progress/jr-20261229-south-stairs-after.jpg)](umeda-progress/jr-20261229-south-stairs-after.jpg) |

#### 站内漫游

前七行是 4K 精细档的定点正反向巡检选帧；最后两行来自同一趟连续行程。在 11 番和 21 番分别坐下等车，中间从梅北触控台切换演出及合影。点击图片查看原图。

| 2F 中庭西侧入口：门扇、固定窗与上亮 | 3F 玻璃连廊：左前进闸，直行前往南楼 |
| --- | --- |
| [![2F 中庭西侧入口：门扇、固定窗与上亮](umeda-progress/jr-20261229-atrium-2f-west-glazing.jpg)](umeda-progress/jr-20261229-atrium-2f-west-glazing.jpg) | [![3F 玻璃连廊：左前进闸，直行前往南楼](umeda-progress/jr-20261229-bridge-mid-n.jpg)](umeda-progress/jr-20261229-bridge-mid-n.jpg) |
| 御堂筋 ikari：门楣下的玻璃回填 | EKI MARCHÉ 2 号门，两侧为 BIO-RAL |
| [![御堂筋 ikari：门楣下的玻璃回填](umeda-progress/jr-20261229-ikari-glass-west.jpg)](umeda-progress/jr-20261229-ikari-glass-west.jpg) | [![EKI MARCHÉ 2 号门，两侧为 BIO-RAL](umeda-progress/jr-20261229-eki-door2.jpg)](umeda-progress/jr-20261229-eki-door2.jpg) |
| CROST：相机柜、AED 与南口楼梯 | UMEST 202 松葉玻璃门廊与木吧台 |
| [![CROST：相机柜、AED 与南口楼梯](umeda-progress/jr-20261229-crost-69-from-b1.jpg)](umeda-progress/jr-20261229-crost-69-from-b1.jpg) | [![UMEST 202 松葉玻璃门廊与木吧台](umeda-progress/jr-20261229-umest-202-noren.jpg)](umeda-progress/jr-20261229-umest-202-noren.jpg) |
| M2 樱桥侧：便利店双门及换汇机 | M2 しおつる短阶入口与吧台 |
| [![M2 樱桥侧：便利店双门及换汇机](umeda-progress/jr-20261229-m2-heart-doors.jpg)](umeda-progress/jr-20261229-m2-heart-doors.jpg) | [![M2 しおつる短阶入口与吧台](umeda-progress/jr-20261229-m2-shiotsuru-counter.jpg)](umeda-progress/jr-20261229-m2-shiotsuru-counter.jpg) |
| 11 番旅弁当转角玻璃柜 | 3F DELI CAFE Express 窗席俯看站台 |
| [![11 番旅弁当转角玻璃柜](umeda-progress/jr-20261229-platform-11-bento-glass.jpg)](umeda-progress/jr-20261229-platform-11-bento-glass.jpg) | [![3F DELI CAFE Express 窗席俯看站台](umeda-progress/jr-20261229-express-window.jpg)](umeda-progress/jr-20261229-express-window.jpg) |
| 5F 时空广场：点单与取餐服务窗 | 5F 冬季露台与街头钢琴 |
| [![5F 时空广场：点单与取餐服务窗](umeda-progress/jr-20261229-toki-pickup.jpg)](umeda-progress/jr-20261229-toki-pickup.jpg) | [![5F 冬季露台与街头钢琴](umeda-progress/jr-20261229-toki-wrap.jpg)](umeda-progress/jr-20261229-toki-wrap.jpg) |
| 梅北 1 号出口：并列扶梯与步梯 | 梅北 2 号出口：地上梯口的玻璃围护 |
| [![梅北 1 号出口：并列扶梯与步梯](umeda-progress/jr-20261229-umekita-exit-b1-one-steps.jpg)](umeda-progress/jr-20261229-umekita-exit-b1-one-steps.jpg) | [![梅北 2 号出口：地上梯口的玻璃围护](umeda-progress/jr-20261229-umekita-exit-1f-two-upper.jpg)](umeda-progress/jr-20261229-umekita-exit-1f-two-upper.jpg) |
| 18:24 11 番入座候车，列车到站 | 18:33 21 番可变门随车门开启 |
| [![18:24 11 番入座候车，列车到站](umeda-progress/jr-20261229-train11.jpg)](umeda-progress/jr-20261229-train11.jpg) | [![18:33 21 番可变门随车门开启](umeda-progress/jr-20261229-train21.jpg)](umeda-progress/jr-20261229-train21.jpg) |
| JR WEST LABO 冬雪演出与两组五联屏 | 合影取景，收起控制栏后的人物与水幕 |
| [![JR WEST LABO 冬雪演出与两组五联屏](umeda-progress/jr-20261229-labo-snow.jpg)](umeda-progress/jr-20261229-labo-snow.jpg) | [![合影取景，收起控制栏后的人物与水幕](umeda-progress/jr-20261229-labo-photo.jpg)](umeda-progress/jr-20261229-labo-photo.jpg) |

### 2026-12-28 JR 大阪站：南口、CROST、East Court 与北侧店面

从本轮手动 2160p 精细档的 48 个机位中选取 8 张。图中的店面、标牌和商品均由游戏绘制；[复现命令](#复现)包括室内回望与两侧梯口。

| 1F 南口外的 Manneken 和小梯 | B1 支廊，右侧为 QB HOUSE |
| --- | --- |
| [![1F 南口外的 Manneken 和小梯](umeda-progress/mido-manneken-south.jpg)](umeda-progress/mido-manneken-south.jpg) | [![B1 支廊，右侧为 QB HOUSE](umeda-progress/south-stair-up.jpg)](umeda-progress/south-stair-up.jpg) |
| 南口以东独立的地铁宽斜梯 | 闸外麺家进门右侧的食券机 |
| [![南口以东独立的地铁宽斜梯](umeda-progress/south-metro-sign.jpg)](umeda-progress/south-metro-sign.jpg) | [![闸外麺家进门右侧的食券机](umeda-progress/east-mido-ticket.jpg)](umeda-progress/east-mido-ticket.jpg) |
| 御堂筋北口旁的 BOOK STUDIO | episode 中央展示与两侧开口 |
| [![御堂筋北口旁的 BOOK STUDIO](umeda-progress/book-in.jpg)](umeda-progress/book-in.jpg) | [![episode 中央展示与两侧开口](umeda-progress/episode-entry.jpg)](umeda-progress/episode-entry.jpg) |
| ikari 后排熟食与寿司区 | 北侧星巴克，入口在浅色柱东侧 |
| [![ikari 后排熟食与寿司区](umeda-progress/ikari-deli.jpg)](umeda-progress/ikari-deli.jpg) | [![北侧星巴克，入口在浅色柱东侧](umeda-progress/north-jr-coffee.jpg)](umeda-progress/north-jr-coffee.jpg) |

### 2026-12-27 JR 大阪站：换乘、候车和中央商业厅

以下 10 张选自12 月 27 日同一生产构建的 54 个机位。[复现命令](#复现)可重拍相同位置。店内和站台画面均由本项目绘制，不是资料库原图。

| 中央 M2 通往 1、2 番的梯组 | 梅北 21、22 番返回 B1 的步梯与扶梯 |
| --- | --- |
| [![中央 M2 通往 1、2 番的梯组](umeda-progress/m2-central-30.jpg)](umeda-progress/m2-central-30.jpg) | [![梅北 21、22 番返回 B1 的步梯与扶梯](umeda-progress/umekita-b2-portal94-glass.jpg)](umeda-progress/umekita-b2-portal94-glass.jpg) |
| 11 番待合室的临窗座椅与靠墙桌板 | 21 番全高站台门和车厢位置 |
| [![11 番待合室的临窗座椅与靠墙桌板](umeda-progress/waiting-11-interior.jpg)](umeda-progress/waiting-11-interior.jpg) | [![21 番全高站台门和车厢位置](umeda-progress/track21-cabinet.jpg)](umeda-progress/track21-cabinet.jpg) |
| 中央厅的旅弁当柜与 DELI 北门 | Entrée 便利店区与收银台间的走道 |
| [![中央厅的旅弁当柜与 DELI 北门](umeda-progress/central-deli-north-main.jpg)](umeda-progress/central-deli-north-main.jpg) | [![Entrée 便利店区与收银台间的走道](umeda-progress/entree-snacks.jpg)](umeda-progress/entree-snacks.jpg) |
| 同层短阶顶的 index pres 店面 | 东侧通道的蛋糕柜、餐厅橱窗与堂食入口 |
| [![同层短阶顶的 index pres 店面](umeda-progress/court-index-stair.jpg)](umeda-progress/court-index-stair.jpg) | [![东侧通道的蛋糕柜、餐厅橱窗与堂食入口](umeda-progress/central-goemon-front.jpg)](umeda-progress/central-goemon-front.jpg) |
| Piccolo 店内长吧台 | 闸内麺家的立食台、坐席和取餐窗口 |
| [![Piccolo 店内长吧台](umeda-progress/central-piccolo-counter.jpg)](umeda-progress/central-piccolo-counter.jpg) | [![闸内麺家的立食台、坐席和取餐窗口](umeda-progress/mido-noodles-standing.jpg)](umeda-progress/mido-noodles-standing.jpg) |

### 2026-12-26 Grand Front 大阪 Phase 5（PR #43）：大阪洲际酒店 `1F` 到达大堂 / `STRESSED`、`20F` 空中大堂与直通穿梭梯

| 大阪洲际酒店 `1F`：**`Water & Light`** 弧形背光玻璃到达大堂与金徽 | 大阪洲际酒店 `1F`：步入式 **`STRESSED`** 甜品店与中空青铜框灯箱 |
| --- | --- |
| [![大阪洲际酒店 1F Water & Light 弧形背光玻璃到达大堂与金徽](umeda-progress/gfo-ic-1f-arrival.jpg)](umeda-progress/gfo-ic-1f-arrival.jpg) | [![大阪洲际酒店 1F 步入式 STRESSED 甜品店与中空青铜框灯箱](umeda-progress/gfo-ic-1f-stressed.jpg)](umeda-progress/gfo-ic-1f-stressed.jpg) |
| 大阪洲际酒店 `20F`（`y=76`）：**空中大堂**三环椭圆藻井、水晶棒吊灯与暮色全景 | 大阪洲际酒店 `20F`：**`3-60`** 酒廊皇家紫扶手椅、波纹地毯与琥珀酒墙 |
| [![大阪洲际酒店 20F 空中大堂三环发光藻井与四面暮色全景窗](umeda-progress/gfo-ic-20f-skylobby.jpg)](umeda-progress/gfo-ic-20f-skylobby.jpg) | [![大阪洲际酒店 20F 3-60 酒廊皇家紫扶手椅、波纹地毯与琥珀吧台](umeda-progress/gfo-ic-20f-360.jpg)](umeda-progress/gfo-ic-20f-360.jpg) |
| 大阪洲际酒店 `20F`：**`NOKA Roast & Grill`** 砖框铁栅柴火开放厨房与夜景窗 | 大阪洲际酒店 `20F`：**`Pierre`** 三悬浮环吊灯、红枫盆景与朱红周圈光槽 |
| [![大阪洲际酒店 20F NOKA Roast & Grill 柴火开放厨房与高空夜景](umeda-progress/gfo-ic-20f-noka.jpg)](umeda-progress/gfo-ic-20f-noka.jpg) | [![大阪洲际酒店 20F Pierre 三层悬浮环吊灯、红枫盆景与朱红光槽](umeda-progress/gfo-ic-20f-pierre.jpg)](umeda-progress/gfo-ic-20f-pierre.jpg) |
| 大阪洲际酒店 `20F`：**`adee`** 酒吧双碎冰水晶盘吊灯、叠石墙与发光玛瑙吧台 | 大阪洲际酒店 `20F`：第 59 部 **`1F, 2F ↔ 20F`** 香槟金胡桃木直通穿梭梯厅 |
| [![大阪洲际酒店 20F adee 酒吧双碎冰水晶盘吊灯与发光玛瑙吧台](umeda-progress/gfo-ic-20f-adee.jpg)](umeda-progress/gfo-ic-20f-adee.jpg) | [![大阪洲际酒店 20F 香槟金胡桃木直通穿梭梯厅与 20F 层标](umeda-progress/gfo-intercon-lift-20f.jpg)](umeda-progress/gfo-intercon-lift-20f.jpg) |

<details>
<summary>2026-12-26 PR #42 精选：Grand Front 大阪 Phase 4 — 北馆 `6F UMEKITA FLOOR`、`9F` 露天花园与 Tower B 办公大堂</summary>

| 北馆 `6F`：**`UMEKITA FLOOR`** 主入口青铜檐口、同心光环、黑白格地坪与木栅圆吧 | 北馆 `6F`：**`近畿大学水産研究所`** 3D 白海浪灰泥门楣与朱红印章 |
| --- | --- |
| [![Grand Front 北馆 6F UMEKITA FLOOR 主入口同心光环与木栅圆吧](umeda-progress/gfo-north-6f-umekita-entrance.jpg)](umeda-progress/gfo-north-6f-umekita-entrance.jpg) | [![Grand Front 北馆 6F 近畿大学水产研究所 3D 海浪灰泥门楣](umeda-progress/gfo-north-6f-kindai.jpg)](umeda-progress/gfo-north-6f-kindai.jpg) |
| 北馆 `6F`：**West Window Area** 镂空铁艺玻璃饰架、切面石吧与暮色天际 | 北馆 `6F`：**Rojiura** 红陶砖后巷、琥珀灯笼与 **`お好み焼 清十郎`** |
| [![Grand Front 北馆 6F West Window Area 镂空铁艺饰架与暮色天际](umeda-progress/gfo-north-6f-window-lounge.jpg)](umeda-progress/gfo-north-6f-window-lounge.jpg) | [![Grand Front 北馆 6F Rojiura 红陶砖后巷与琥珀灯笼](umeda-progress/gfo-north-6f-rojiura.jpg)](umeda-progress/gfo-north-6f-rojiura.jpg) |
| 北馆 `9F`：**`北館テラスガーデン`** 100% 露天花园环绕发光知识广场天窗 | 北馆 `9F`：**Tower B 办公空中大堂**全景落地幕墙与非公开 `10F–38F` 门禁 |
| [![Grand Front 北馆 9F 露天花园环绕发光知识广场天窗](umeda-progress/gfo-north-9f-terrace-skylight.jpg)](umeda-progress/gfo-north-9f-terrace-skylight.jpg) | [![Grand Front 北馆 9F Tower B 办公空中大堂与幕墙](umeda-progress/gfo-north-9f-tower-b-skylobby.jpg)](umeda-progress/gfo-north-9f-tower-b-skylobby.jpg) |

</details>

<details>
<summary>2026-12-26 PR #41 精选：Grand Front 大阪 Phase 3 — 北馆 `B1`（Event Lab / 啤酒博物馆）与 `3F–5F`（MUJI / 剧场 / HDC）</summary>

| 北馆 `B1`：**`ナレッジキャピタル イベントラボ`** 1,074 m² 黑露桁架主厅 | 北馆 `B1`：**`世界のビール博物館`** 橡木藻井、锻铁车轮吊灯与绯红吧台 |
| --- | --- |
| [![Grand Front 北馆 B1 Knowledge Capital Event Lab 黑露桁架主厅](umeda-progress/gfo-north-b1-eventlab-hall.jpg)](umeda-progress/gfo-north-b1-eventlab-hall.jpg) | [![Grand Front 北馆 B1 世界啤酒博物馆橡木藻井与车轮吊灯](umeda-progress/gfo-north-b1-beer-museum.jpg)](umeda-progress/gfo-north-b1-beer-museum.jpg) |
| 北馆 `3F`：**`無印良品 Grand Front 大阪`** 旗舰展陈与暖木家具区 | 北馆 `4F`：**`Café&Meal MUJI`** 与俯瞰 7 层知识广场中庭 |
| [![Grand Front 北馆 3F 无印良品旗舰与暖木展陈](umeda-progress/gfo-north-3f-muji.jpg)](umeda-progress/gfo-north-3f-muji.jpg) | [![Grand Front 北馆 4F Café&Meal MUJI 与知识广场中庭](umeda-progress/gfo-north-4f-cafemeal-muji.jpg)](umeda-progress/gfo-north-4f-cafemeal-muji.jpg) |
| 北馆 `4F`：**`ナレッジシアター`** 剧场前厅 | 北馆 `5F`：**`HDC大阪 C terrace`** 与标志性朱红中庭饰边 |
| [![Grand Front 北馆 4F Knowledge Theater 剧场前厅](umeda-progress/gfo-north-4f-theater.jpg)](umeda-progress/gfo-north-4f-theater.jpg) | [![Grand Front 北馆 5F HDC 大阪与朱红中庭饰边](umeda-progress/gfo-north-5f-hdc.jpg)](umeda-progress/gfo-north-5f-hdc.jpg) |

</details>

<details>
<summary>2026-12-26 PR #40 精选：Grand Front 大阪 Phase 2 — 南馆 `7F–8F うめきたダイニング`、`9F` 露天花园 / `THE COSMOPOLITAN` 与 Tower A 大堂</summary>

| 南馆 `7F`：**`うめきたダイニング`** 美食廊道与 Wishbone 中庭封顶 | 南馆 `7F`：**`Bar Español LA BODEGA`** 7 弦弧形背光檐带 |
| --- | --- |
| [![Grand Front 南馆 7F うめきたダイニング 美食廊道](umeda-progress/gfo-south-7f-dining-plaza.jpg)](umeda-progress/gfo-south-7f-dining-plaza.jpg) | [![Grand Front 南馆 7F Bar Español LA BODEGA 7 弦弧形背光檐带](umeda-progress/gfo-south-7f-labodega.jpg)](umeda-progress/gfo-south-7f-labodega.jpg) |
| 南馆 `8F`：**`魚匠 銀平`** 框装桧木门楣与晚间美食长廊 | 南馆 `9F`：步入式 **`THE COSMOPOLITAN`** 48 盏哑黑管吊灯与琥珀酒墙 |
| [![Grand Front 南馆 8F 鱼匠银平框装桧木门楣](umeda-progress/gfo-south-8f-gimpei.jpg)](umeda-progress/gfo-south-8f-gimpei.jpg) | [![Grand Front 南馆 9F THE COSMOPOLITAN 48 盏管吊灯与琥珀吧台](umeda-progress/gfo-south-9f-cosmopolitan.jpg)](umeda-progress/gfo-south-9f-cosmopolitan.jpg) |
| 南馆 `9F`：**`南館テラスガーデン`** 100% 露天花园暮色远眺 JR 大阪站 | 南馆 `9F`：**Tower A 办公空中大堂**、`ファミマ!!` 与 4 座 `TELECUBE` 舱 |
| [![Grand Front 南馆 9F 露天花园暮色远眺 JR 大阪站](umeda-progress/gfo-south-9f-terrace-south.jpg)](umeda-progress/gfo-south-9f-terrace-south.jpg) | [![Grand Front 南馆 9F Tower A 办公空中大堂与 TELECUBE](umeda-progress/gfo-south-9f-tower-a-skylobby.jpg)](umeda-progress/gfo-south-9f-tower-a-skylobby.jpg) |

</details>

<details>
<summary>2026-12-26 PR #39 精选：Grand Front 大阪 Phase 1 — 南馆 `B1`（`りくろー陸カフェfika` / `KEYUCA`）与 `3F–6F`（Wishbone 中庭 / `紀伊國屋書店` / 西北展望廊）</summary>

| 南馆 `B1`：2026-09-24 步入式 **`りくろーおじさんの店 / 陸カフェfika`** 24 肋贯顶树柱 | 南馆 `B1`：**`KEYUCA`** 西日本旗舰弧形玻璃圆鼓门厅与浅漂白橡木 |
| --- | --- |
| [![Grand Front 南馆 B1 りくろーおじさんの店 陸カフェfika 24 肋树柱](umeda-progress/gfo-south-b1-rikuro.jpg)](umeda-progress/gfo-south-b1-rikuro.jpg) | [![Grand Front 南馆 B1 KEYUCA 西日本旗舰弧形玻璃圆鼓门厅](umeda-progress/gfo-south-b1-keyuca.jpg)](umeda-progress/gfo-south-b1-keyuca.jpg) |
| 南馆 `3F–6F`：**43 m 白色 Y 型 Wishbone** 挑空结构中庭仰望 | 南馆 `5F`：可步行 **Wishbone 空中连桥**与双 LED 底槽 |
| [![Grand Front 南馆 3F-6F 43 米白色 Y 型 Wishbone 挑空中庭](umeda-progress/gfo-south-3f-wishbone-up.jpg)](umeda-progress/gfo-south-3f-wishbone-up.jpg) | [![Grand Front 南馆 5F 可步行 Wishbone 空中连桥](umeda-progress/gfo-south-5f-wishbone-bridge.jpg)](umeda-progress/gfo-south-5f-wishbone-bridge.jpg) |
| 南馆 `6F`：步入式 **`紀伊國屋書店`** 书架通道与线性 LED 天花格栅 | 南馆 `6F`：**西北透明暮色全景展望廊**直面 Grand Green 大阪 |
| [![Grand Front 南馆 6F 纪伊国屋书店通道与线性 LED 天花格栅](umeda-progress/gfo-south-6f-kinokuniya-aisles.jpg)](umeda-progress/gfo-south-6f-kinokuniya-aisles.jpg) | [![Grand Front 南馆 6F 西北透明暮色全景展望廊面向 Grand Green](umeda-progress/gfo-south-6f-nw-overlook.jpg)](umeda-progress/gfo-south-6f-nw-overlook.jpg) |

</details>

<details>
<summary>2026-12-26 PR #36 精选：梅田直连商圈 Phase 3 — Grand Green 大阪 Park Tower `1F–2F`、South `3F`、North `3F JAM BASE` 与梅北绿境精修</summary>

| 南馆 Park Tower `1F`：**华尔道夫大阪酒店** Art Deco 入口与到达前厅 | 南馆 Park Tower `2F`：**办公大堂**波纹墙、`A/B/C` 梯厅与 `O1 ファミマ!!` |
| --- | --- |
| [![华尔道夫大阪酒店 1F Art Deco 入口与到达前厅](umeda-progress/ggo-waldorf-1f.jpg)](umeda-progress/ggo-waldorf-1f.jpg) | [![Grand Green Park Tower 2F 办公大堂波纹墙与门禁梯厅](umeda-progress/ggo-park-2f-office-lobby.jpg)](umeda-progress/ggo-park-2f-office-lobby.jpg) |
| 南馆 Gate Tower `3F`：**`S1 うめきた温泉 蓮`** 橡木梯厅、弧形拱门与背光莲花徽 | 南馆 Gate Tower `3F`：**`S1 蓮` 露天蓝宝石无边温水泳池**、池畔吧与露天暮色天际 |
| [![S1 うめきた温泉 蓮 3F 橡木梯厅、弧形拱门与背光莲花徽](umeda-progress/ggo-3f-onsen-ren-foyer.jpg)](umeda-progress/ggo-3f-onsen-ren-foyer.jpg) | [![S1 蓮 3F 露天蓝宝石无边泳池、池畔吧与零悬空板暮色天际](umeda-progress/ggo-3f-onsen-ren-pool-sky.jpg)](umeda-progress/ggo-3f-onsen-ren-pool-sky.jpg) |
| 南馆 Park Tower `3F`：**`UMEKITA GRANDTABLES`**（`RUTH'S CHRIS` / `天ぷら圓堂` / `わ美`） | 北馆 `3F JAM BASE`：**`J3 Blooming Kitchen`** 弧形木吧、阶梯看台与裸露银风管 |
| [![Park Tower 3F UMEKITA GRANDTABLES 美食长廊与烧杉门面](umeda-progress/ggo-3f-grandtables.jpg)](umeda-progress/ggo-3f-grandtables.jpg) | [![北馆 3F JAM BASE Blooming Kitchen 弧形木吧与阶梯看台](umeda-progress/jam-base-3f-blooming-kitchen.jpg)](umeda-progress/jam-base-3f-blooming-kitchen.jpg) |
| 北馆 `3F JAM BASE`：**`J6` 玻璃展亭与 100% 露天木栈道观园露台**（零悬空 PLATEAU） | 梅北绿境 `3F` 绿缘之丘：**`301 skai`** 遮阳伞餐桌、**`307 LA BODEGA`** 与远眺 `蓮` |
| [![北馆 3F JAM BASE J6 玻璃展亭与露天木栈道观园露台](umeda-progress/jam-base-3f-terrace-sky.jpg)](umeda-progress/jam-base-3f-terrace-sky.jpg) | [![梅北绿境 3F skai 遮阳伞餐桌、LA BODEGA 与远眺 Grand Green](umeda-progress/green-place-3f-midoribe.jpg)](umeda-progress/green-place-3f-midoribe.jpg) |

</details>

<details>
<summary>2026-12-26 PR #35 精选：梅田直连商圈 Phase 2 — KITTE 大阪 `B1 うめよこ`、东南下沉庭院、`2F` 朱红折纸檐篷与 `4F–6F` 剧场层</summary>

| KITTE `B1`：**`うめよこ`** 发光灯环入口与 17 家实名横丁 | KITTE `B1`：**东南下沉庭院**与第 54 部 `B1–2F` 全景玻璃梯 |
| --- | --- |
| [![KITTE B1 うめよこ 发光灯环入口与横丁 17 店](umeda-progress/kitte-b1-umeyoko-ring.jpg)](umeda-progress/kitte-b1-umeyoko-ring.jpg) | [![KITTE B1 东南下沉庭院与 B1-2F 全景玻璃梯](umeda-progress/kitte-b1-sunken-garden.jpg)](umeda-progress/kitte-b1-sunken-garden.jpg) |
| KITTE `2F`：重建**立体折纸朱红檐篷**与石板镶边 | KITTE `4F`：1939 旧邮局橡木拼花 **`AxCROSS`** 与四层挑空中庭 |
| [![KITTE 2F 重建立体折纸朱红檐篷与石板镶边](umeda-progress/kitte-2f-red-canopy.jpg)](umeda-progress/kitte-2f-red-canopy.jpg) | [![KITTE 4F 1939 旧邮局橡木拼花 AxCROSS 与挑空中庭](umeda-progress/kitte-4f-atrium-axcross.jpg)](umeda-progress/kitte-4f-atrium-axcross.jpg) |
| KITTE `6F`：**`SkyシアターMBS`** 40 级弧形白楼梯、7F 夹层与双 LED 环 | KITTE `6F`：**`GiGO Arcade Café`** 红砖爱迪生灯吧台与立式抓娃娃机群 |
| [![KITTE 6F Sky Theater MBS 40 级弧形白梯与双 LED 环](umeda-progress/kitte-6f-sky-theater-foyer.jpg)](umeda-progress/kitte-6f-sky-theater-foyer.jpg) | [![KITTE 6F GiGO Arcade Café 红砖吧台与抓娃娃机群](umeda-progress/kitte-6f-gigo-arcade-cafe.jpg)](umeda-progress/kitte-6f-gigo-arcade-cafe.jpg) |

</details>

<details>
<summary>2026-12-26 PR #34 精选：梅田直连商圈 Phase 1 — INOGATE 大阪 `6F` 空中大堂、`TSUTAYA` / `SHARE LOUNGE` / 空中庭院与 `EV3–EV6` 穿梭梯</summary>

| INOGATE `6F`：**`UMEKITA SCOPE`** 空中大堂与大屏视野 | INOGATE `6F`：**`TSUTAYA BOOKSTORE & STARBUCKS`** 书架长廊 |
| --- | --- |
| [![INOGATE 6F UMEKITA SCOPE 空中大堂与大屏视野](umeda-progress/inogate-6f-sky-lobby-scope.jpg)](umeda-progress/inogate-6f-sky-lobby-scope.jpg) | [![INOGATE 6F TSUTAYA BOOKSTORE 与星巴克书廊](umeda-progress/inogate-6f-tsutaya-bookstore.jpg)](umeda-progress/inogate-6f-tsutaya-bookstore.jpg) |
| INOGATE `6F`：**`SHARE LOUNGE`** 暖木共享区入口 | INOGATE `6F`：**`6F スカイガーデン`** 100% 露天木栈道空中庭院 |
| [![INOGATE 6F SHARE LOUNGE 入口与暖木共享区](umeda-progress/inogate-6f-share-lounge-entry.jpg)](umeda-progress/inogate-6f-share-lounge-entry.jpg) | [![INOGATE 6F 空中庭院木栈道与 100% 露天暮色天际](umeda-progress/inogate-6f-sky-garden-deck.jpg)](umeda-progress/inogate-6f-sky-garden-deck.jpg) |
| INOGATE `5F→6F`：**`ESCAホール`** 成对扶梯大堂与高空连廊 | INOGATE `1F`：第 53 部 **`EV3–EV6`（`1F↔2F↔6F`）** 直通穿梭梯厅 |
| [![INOGATE 5F 至 6F ESCA 大堂成对扶梯与连廊](umeda-progress/inogate-6f-esca-hall-view.jpg)](umeda-progress/inogate-6f-esca-hall-view.jpg) | [![INOGATE 1F EV3-EV6 1F-2F-6F 直通穿梭梯厅](umeda-progress/inogate-1f-shuttle-ev.jpg)](umeda-progress/inogate-1f-shuttle-ev.jpg) |

</details>

<details>
<summary>2026-12-25 PR #32 精选：大阪站城（OSC）Phase 6（最终章）— 大阪格兰维亚大酒店 `1F` 大堂、直通电梯 `A–E` 与 `19F` 空中大堂</summary>

| 格兰维亚 `1F` 大堂：黑白根大理石直通梯 **`No. A–E`**、礼宾台与 `ティーラウンジ` | 格兰维亚 `19F` 空中大堂：水都大阪波纹前台、浪速锡器透光展柜与立体线框吊灯 |
| --- | --- |
| [![格兰维亚 1F 完整大堂、直通梯 A-E、礼宾台与茶廊](umeda-progress/granvia-1f-concierge-marble-foyer.jpg)](umeda-progress/granvia-1f-concierge-marble-foyer.jpg) | [![格兰维亚 19F 前台水都大阪波纹墙、大阪浪速锡器透光展柜与线框吊灯](umeda-progress/granvia-19f-front-desk-panorama.jpg)](umeda-progress/granvia-19f-front-desk-panorama.jpg) |
| 格兰维亚 `19F`：**`ラウンジ リバーヘッド`** 白色肋拱玻璃天窗与七层水晶光柱 | 格兰维亚 `19F`：**`大阪 浮橋` / `しずく`** 背光编织桧木格栅与室内白砂枯山水 |
| [![格兰维亚 19F Lounge Riverhead 肋拱玻璃筒形天窗与水晶光塔](umeda-progress/granvia-19f-lounge-riverhead-vault.jpg)](umeda-progress/granvia-19f-lounge-riverhead-vault.jpg) | [![格兰维亚 19F 大阪浮桥与雫背光编织桧木格栅及室内枯山水石庭](umeda-progress/granvia-19f-ukihashi-shizuku-lattice.jpg)](umeda-progress/granvia-19f-ukihashi-shizuku-lattice.jpg) |
| 格兰维亚 `19F`：**`バー サンドバンク`** 齐顶蜜色酒柜、红木吧台与 `#18c973` 祖母绿威士忌架 | 格兰维亚 `19F`：**北向通高全景幕墙**俯瞰 JR 大阪站大屋顶与梅北天际线 |
| [![格兰维亚 19F Bar Sandbank 红木吧台、蜜色面板与祖母绿光威士忌架](umeda-progress/granvia-19f-bar-sandbank-emerald.jpg)](umeda-progress/granvia-19f-bar-sandbank-emerald.jpg) | [![格兰维亚 19F 北向无遮挡全景幕墙俯瞰 JR 大阪站大屋顶与梅北高楼](umeda-progress/granvia-19f-north-great-roof-view.jpg)](umeda-progress/granvia-19f-north-great-roof-view.jpg) |

</details>

<details>
<summary>2026-12-25 PR #31 精选：大阪站城（OSC）Phase 5 — `LUCUA SOUTH` `10F–13F` 角色世界、`9F 改装中` 井道与 `14F–16F` 垂直对接</summary>

| 大丸 `8F` → `LUCUA SOUTH 10F`：写实 **`9F 改装中 / 2027年春リニューアル予定`** 围挡扶梯井道 | `LUCUA SOUTH 10F`：**`namco`** 红门廊、照明娃娃机群与南翼官方 `"coming soon"` 围挡 |
| --- | --- |
| [![8F 至 10F 扶梯穿越 9F 改装中双语建筑围挡井道](umeda-progress/daimaru-8f-10f-renovation-shaft.jpg)](umeda-progress/daimaru-8f-10f-renovation-shaft.jpg) | [![10F namco 红门廊、东向娃娃机群与南翼 coming soon 围挡](umeda-progress/lucua-10f-namco-portal.jpg)](umeda-progress/lucua-10f-namco-portal.jpg) |
| `LUCUA SOUTH 11F`：**`TAMASHII NATIONS`** 深灰悬挑圆顶、顶环柔光、双雕像座与扭蛋墙 | `LUCUA SOUTH 12F`：**`STAR WARS`** 巨型霓虹灯碑与 **`LEGO Store`** 环形吊灯彩虹墙 |
| [![11F TAMASHII NATIONS 深灰圆顶、顶环灯与发光展柜](umeda-progress/lucua-11f-tamashii-nagano.jpg)](umeda-progress/lucua-11f-tamashii-nagano.jpg) | [![12F STAR WARS 霓虹碑与 LEGO Store 环形吊灯彩虹积木墙](umeda-progress/lucua-12f-star-wars-lego.jpg)](umeda-progress/lucua-12f-star-wars-lego.jpg) |
| `LUCUA SOUTH 13F`：**`Nintendo OSAKA`** 标志红弧柱、浅橡木展厅与 SE 落地弧形全景玻璃 | `LUCUA SOUTH 13F`：**`ハリー・ポッター マホウドコロ`**、**`CAPCOM`** 橡木门廊与 `#31–33` 南梯 |
| [![13F Nintendo OSAKA 红弧柱、圆台与东南弧形全景玻璃](umeda-progress/lucua-13f-nintendo-osaka.jpg)](umeda-progress/lucua-13f-nintendo-osaka.jpg) | [![13F 哈利波特魔法所星空书墙、CAPCOM 橡木门廊与南贯通电梯](umeda-progress/lucua-13f-harry-potter-capcom.jpg)](umeda-progress/lucua-13f-harry-potter-capcom.jpg) |

</details>

<details>
<summary>2026-12-25 PR #29 精选：大阪站城（OSC）Phase 4 — 大丸梅田店 `6F–8F`、`5F↔6F` 门廊、SE 全景展望廊与 `4F/5F 改装中` 井道</summary>

| `5F` 时空广场 → 大丸梅田 `6F`：实开 **`5.90 m` 玻璃门廊**平层直通 | 大丸梅田 `3F→6F` 扶梯：写实 **`4F・5F 改装中 / 2027年春リニューアル予定`** 围挡井道 |
| --- | --- |
| [![5F 时空广场南散步道直通大丸梅田 6F 实穿玻璃门廊](umeda-progress/daimaru-6f-toki-portal.jpg)](umeda-progress/daimaru-6f-toki-portal.jpg) | [![大丸梅田 3F 至 6F 扶梯穿越 4F/5F 改装中建筑围挡井道](umeda-progress/daimaru-3f-6f-renovation-shaft.jpg)](umeda-progress/daimaru-3f-6f-renovation-shaft.jpg) |
| 大丸梅田 `6F`：**`EXPO 2025` 官方店** 3D 脉脉雕像与「ありがとう」霓虹框 | 大丸梅田 `6F`：西南步入式 **`HARBS`** 花丝门楣、蛋糕柜与藻井水晶吊灯 |
| [![大丸梅田 6F EXPO 2025 官方店 3D 脉脉与ありがとう霓虹](umeda-progress/daimaru-6f-expo2025.jpg)](umeda-progress/daimaru-6f-expo2025.jpg) | [![大丸梅田 6F 西南 HARBS 花丝门楣、照明蛋糕柜与胡桃木藻井吊灯](umeda-progress/daimaru-6f-harbs.jpg)](umeda-progress/daimaru-6f-harbs.jpg) |
| 大丸梅田 `7F`：东北步入式 **`ART GALLERY UMEDA`** 黑轨射灯与策展画作 | 大丸梅田 `8F`：**东南弧形落地玻璃全景展望廊**隔窗远眺御堂筋与阪神百货 |
| [![大丸梅田 7F 美术画廊开放展厅、黑轨射灯与策展画作](umeda-progress/daimaru-7f-art-gallery.jpg)](umeda-progress/daimaru-7f-art-gallery.jpg) | [![大丸梅田 8F 东南弧形落地玻璃全景展望廊眺望御堂筋与阪神](umeda-progress/daimaru-8f-se-overlook.jpg)](umeda-progress/daimaru-8f-se-overlook.jpg) |

</details>

<details>
<summary>2026-12-25 PR #28 精选：大阪站城（OSC）Phase 3 — 南门大楼大丸梅田店 `B2F–3F` 室内全层与 3 座室内垂直电梯</summary>

| 大丸梅田 B2F：2026 年 12 月新开 **`ヤマダストアー（YAMADA STORE）`** 有机市集主通道 | 大丸梅田 B2F：ヤマダストアー **`立喰い寿司`** 吧台与 **`窯焼きピッツァ`** 披萨炉 |
| --- | --- |
| [![大丸梅田 B2F ヤマダストアー 8 通道精品超市与木条板顶](umeda-progress/daimaru-b2-yamada-market.jpg)](umeda-progress/daimaru-b2-yamada-market.jpg) | [![大丸梅田 B2F ヤマダストアー 立食寿司吧台与窑烤披萨区](umeda-progress/daimaru-b2-yamada-sushi-pizza.jpg)](umeda-progress/daimaru-b2-yamada-sushi-pizza.jpg) |
| 大丸梅田 B1F：**`ごちそうパラダイス`** 西馆玻璃球吊灯甜品大堂与名店廊道 | 大丸梅田 B1F：东馆 **`STARBUCKS RESERVE`** 黑金吧台与东梯厅 |
| [![大丸梅田 B1F ごちそうパラダイス 西馆玻璃球吊灯甜品大堂](umeda-progress/daimaru-b1-gochipara-west-chandeliers.jpg)](umeda-progress/daimaru-b1-gochipara-west-chandeliers.jpg) | [![大丸梅田 B1F 东馆 Starbucks Reserve 臻选黑金吧台与梯厅](umeda-progress/daimaru-b1-starbucks-reserve-lobby.jpg)](umeda-progress/daimaru-b1-starbucks-reserve-lobby.jpg) |
| 大丸梅田 1F：东翼 **`ROLEX`** 暖金木饰精品店与主廊 | 大丸梅田 3F：**`STAR JEWELRY`** / **`ROYAL ASSCHER`** 珠宝核心与 JR `3F` 双连口 |
| [![大丸梅田 1F 东翼 ROLEX 精品店暖金木饰与亮框门楣](umeda-progress/daimaru-1f-rolex.jpg)](umeda-progress/daimaru-1f-rolex.jpg) | [![大丸梅田 3F STAR JEWELRY 与 ROYAL ASSCHER 珠宝大厅](umeda-progress/daimaru-3f-jewelry.jpg)](umeda-progress/daimaru-3f-jewelry.jpg) |

</details>

<details>
<summary>2026-12-25 PR #26 精选：大阪站城（OSC）Phase 2 — 北门大楼 LUCUA & LUCUA 1100 `7F–9F` → `10F`（北门大楼 `B2F–11F` 全面收官）</summary>

| LUCUA 1100 9F：`6.0 m` 挑空 **梅田 蔦屋書店** 椭圆书墙环廊与 `Starbucks` 书吧 | LUCUA 1100 9F：霓虹 **`SHARE LOUNGE`**、`Camera Kitamura Apple ASP` 与 `LE GARAGE` |
| --- | --- |
| [![LUCUA 1100 9F 梅田茑屋书店 6m 挑空椭圆书墙与星巴克](umeda-progress/lucua1100-9f-tsutaya-loft-starbucks.jpg)](umeda-progress/lucua1100-9f-tsutaya-loft-starbucks.jpg) | [![LUCUA 1100 9F SHARE LOUNGE 霓虹招牌与苹果授权服务商](umeda-progress/lucua1100-9f-share-lounge.jpg)](umeda-progress/lucua1100-9f-share-lounge.jpg) |
| LUCUA 1100 8F：**`isetan Men's Style`** 绅士精品廊与深木定制展柜 | LUCUA 东馆 8F：2024 焕新全区 **`無印良品 MUJI`** 暖木长桌与明亮格栅 |
| [![LUCUA 1100 8F isetan Men's Style 绅士精品廊](umeda-progress/lucua1100-8f-isetan-mens.jpg)](umeda-progress/lucua1100-8f-isetan-mens.jpg) | [![LUCUA 东馆 8F 2024 焕新全区無印良品 MUJI](umeda-progress/lucua-east-8f-muji-2024.jpg)](umeda-progress/lucua-east-8f-muji-2024.jpg) |
| LUCUA 东馆 8F：**`どんぐり共和国`（吉卜力）** 暖木树屋门廊、龙猫巴士与 `キキの看板` | LUCUA 东馆 9F：`6.0 m` 挑空 **梅田ロフト（LUCUA Osaka LOFT）** 与 `Starbucks` |
| [![LUCUA 东馆 8F どんぐり共和国吉卜力树屋与龙猫巴士](umeda-progress/lucua-east-8f-donguri-ghibli.jpg)](umeda-progress/lucua-east-8f-donguri-ghibli.jpg) | [![LUCUA 东馆 9F 梅田ロフト LOFT 6m 挑空旗舰与星巴克](umeda-progress/lucua-east-9f-loft-starbucks.jpg)](umeda-progress/lucua-east-9f-loft-starbucks.jpg) |

</details>

<details>
<summary>2026-12-25 PR #25 精选：大阪站城（OSC）Phase 1 — 北门大楼 LUCUA & LUCUA 1100 `1F–6F` 室内商业层与垂直交通</summary>

| LUCUA 1100 2F：`isetan Urban Market` 三环吊灯与 `2F–4F` 三层挑空 `吹抜` | LUCUA 1100 3F：`@cosme OSAKA` 黄点柱、重叠圆盘天花与发光美妆大赏墙 |
| --- | --- |
| [![LUCUA 1100 2F 三环吊灯与三层挑空](umeda-progress/lucua1100-2f-urban-void.jpg)](umeda-progress/lucua1100-2f-urban-void.jpg) | [![LUCUA 1100 3F @cosme OSAKA 圆盘天花与美妆大赏墙](umeda-progress/lucua1100-3f-cosme.jpg)](umeda-progress/lucua1100-3f-cosme.jpg) |
| LUCUA 1100 5F：`Disney Store` 巴洛克城堡拱门、格纹地砖与灰姑娘玫瑰壁画 | LUCUA 1100 6F：`LUCUA OUTDOOR from ALBi` 雪松格栅、`mont-bell` 与蓝熊 |
| [![LUCUA 1100 5F Disney Store 巴洛克城堡门廊与灰姑娘壁画](umeda-progress/lucua1100-5f-disney.jpg)](umeda-progress/lucua1100-5f-disney.jpg) | [![LUCUA 1100 6F LUCUA OUTDOOR、mont-bell 雪松招牌与蓝熊](umeda-progress/lucua1100-6f-outdoor-montbell.jpg)](umeda-progress/lucua1100-6f-outdoor-montbell.jpg) |
| LUCUA 东馆 5F：`Afternoon Tea LOVE&TABLE` 落地橡木桌椅与窗外大屋顶钢桁架 | LUCUA 东馆 6F：`sanrio house` 粉白条纹顶、毛绒圆塔与 `PLAZA` 旗舰店 |
| [![LUCUA 东馆 5F Afternoon Tea 落地餐桌椅与窗外大阪站大屋顶](umeda-progress/lucua-east-5f-afternoon-tea.jpg)](umeda-progress/lucua-east-5f-afternoon-tea.jpg) | [![LUCUA 东馆 6F sanrio house 粉白条纹顶、圆塔与 PLAZA](umeda-progress/lucua-east-6f-sanrio-plaza.jpg)](umeda-progress/lucua-east-6f-sanrio-plaza.jpg) |

</details>

<details>
<summary>2026-12-24 PR #23 精选：JR 大阪站站内精细化 Phase 5（最终收官：站台安全门与运维、挡风玻璃幕墙、活显信号机与连桥声学顶）</summary>

| 3・4 番站台：2026 昇降式绳门、面向 `±X` 的 `+ AED` 侧牌、红灯与 4 联 ITV 监控屏 | 1・2 番站台：活跃开放式 `セブン-イレブン キヨスク 1番のりば`、凸面安全镜与 `SOS` 侧牌 |
| --- | --- |
| [![3-4 番 2026 昇降式绳门、AED 侧牌、柱顶红灯与 4 联 ITV](umeda-progress/p5-34-rope-doors-safety.jpg)](umeda-progress/p5-34-rope-doors-safety.jpg) | [![1-2 番活跃 7-Eleven Kiosk、安全镜与 SOS 侧牌](umeda-progress/p5-12-kiosk-7eleven.jpg)](umeda-progress/p5-12-kiosk-7eleven.jpg) |
| 11 番西段：透明钢化挡风玻璃幕墙、磨砂安全带、JR 蓝带踢脚、线形 LED 与横向盲道 | 7・8 番东延伸段：急停/对讲/`SOS` 侧牌、穿孔电缆槽、FR 排烟立管与实时绿灯信号机 |
| [![11 番西端挡风玻璃幕墙、磨砂安全带与横向盲道](umeda-progress/p5-11track-west-glass-wall.jpg)](umeda-progress/p5-11track-west-glass-wall.jpg) | [![7-8 番东延伸段紧急单元、FR 排烟立管与实时信号机](umeda-progress/p5-78-east-ext-signals.jpg)](umeda-progress/p5-78-east-ext-signals.jpg) |
| 5・6 番 3F 连络桥下：微孔暖白声学吊顶块、线灯、`BridgeLift B5` 净空与双侧站台门 | 梅北 22 番站台：`直通快速 8両（白△2）` 地贴、ITV 监控屏与液压车挡上方绿灯信号机 |
| [![5-6 番 3F 连桥微孔声学吊顶与双侧站台门](umeda-progress/p5-bridge-acoustic-soffit.jpg)](umeda-progress/p5-bridge-acoustic-soffit.jpg) | [![梅北 22 番直通快速 8 节地贴、ITV 与实时信号机](umeda-progress/p5-22-direct-rapid-8car.jpg)](umeda-progress/p5-22-direct-rapid-8car.jpg) |

</details>

<details>
<summary>2026-12-24 PR #22 精选：JR 大阪站站内精细化 Phase 4（梅北 B1/B2 未来车站、西口 B2 联络通道、三处 M2 夹层与御堂筋 9 号口）</summary>

| B2 西口↔梅北联络通道：Lift `AB` 对向无障碍吊牌、距离牌、消防栓与 CCTV | 梅北 B1 `JR WEST LABO`：14 m 「水の都・大阪」水景巨幕、5 联 LCD 与 `SEASONS` |
| --- | --- |
| [![B2 西口联络通道 Lift AB 无障碍吊牌、距离牌与消防栓](umeda-progress/west-transfer-ab-lift-sign.jpg)](umeda-progress/west-transfer-ab-lift-sign.jpg) | [![梅北 B1 JR WEST LABO 14 米水景互动巨幕与 5 联 LCD](umeda-progress/umekita-b1-labo.jpg)](umeda-progress/umekita-b1-labo.jpg) |
| 梅北 B1：`COLD+` 旅弁当可视自贩机、`CURICO`、炭黑蓝光 `21・22` 门廊与圆盘灯顶 | 梅北 B2 站台：赤白斜线顶箍双排柱、`ご案内 Information` 板、`消火栓` 与 21 番 PSD |
| [![梅北 B1 COLD+ 旅弁当自贩机与 21-22 炭黑蓝光玻璃门廊](umeda-progress/umekita-b1-ekiben-portal.jpg)](umeda-progress/umekita-b1-ekiben-portal.jpg) | [![梅北 B2 赤白斜线柱、ご案内信息板、消火栓与 21 番 PSD](umeda-progress/umekita-b2-piers-info.jpg)](umeda-progress/umekita-b2-piers-info.jpg) |
| 御堂筋 11 番线 M2：黑白斜纹花岗岩、卡拉拉大理石、黄铜扶手与 2026 敦贺换乘标牌 | 御堂筋 9 号口：白色背光 `Osaka Metro 梅田駅` 门楣、浅银双灯斜顶与 14 面海报 |
| [![御堂筋 11 番线 M2 卡拉拉大理石、黑白斜纹与 2026 敦贺换乘](umeda-progress/m2-midosuji-11track-marble.jpg)](umeda-progress/m2-midosuji-11track-marble.jpg) | [![御堂筋 9 号口 Osaka Metro 门楣、浅银斜顶与 14 面壁面海报](umeda-progress/midosuji-exit9-posters.jpg)](umeda-progress/midosuji-exit9-posters.jpg) |

</details>

<details>
<summary>2026-12-24 PR #21 精选：JR 大阪站站内精细化 Phase 3（CROST B1、西口 UMEST、御堂筋与南口站内补完）</summary>

| B1 樱桥 CROST `#67` 扶梯落脚：`SOUTH GATE BUILDING` 门楣、大丸/LUCUA 柱与玻璃连廊 | 大丸梅田 B1 中央南通道：银灰细肋格栅顶、双层顶悬导视与 `ごちそうパラダイス` |
| --- | --- |
| [![B1 CROST #67 扶梯、SOUTH GATE 门楣与导览柱](umeda-progress/crost-esc67-southgate.jpg)](umeda-progress/crost-esc67-southgate.jpg) | [![大丸梅田 B1 中央南通道格栅顶与双层导视](umeda-progress/daimaru-b1-central-south.jpg)](umeda-progress/daimaru-b1-central-south.jpg) |
| JR 西口广场：荒木飞吕彦 Ø1.98 m 透光彩绘玻璃球 `THE FOUNTAIN BOY` 与拉丝不锈钢铭牌 | 1F 西口闸内大厅：亮黄 `西出口 West Exit` 悬梁、无遮挡 `1F 西出口` 包柱与棋盘地砖 |
| [![JR 西口荒木飞吕彦 THE FOUNTAIN BOY 彩色玻璃球与铭牌](umeda-progress/west-gate-fountain-boy.jpg)](umeda-progress/west-gate-fountain-boy.jpg) | [![1F 西口闸内大厅亮黄西出口悬梁与包柱](umeda-progress/west-paid-hall-exit.jpg)](umeda-progress/west-paid-hall-exit.jpg) |
| 御堂筋闸内 2025 翻新步入式 `麺家 大阪店`：桧木格栅、双触控食券机、暖帘与立食内景 | 南门 2F 东侧大厅：第 45 部全景玻璃公共电梯 `U`（`B1/1F/2F` 活显 LED）与 `#62` B1 扶梯 |
| [![御堂筋闸内 2025 步入式麺家大阪店桧木门头与立食台](umeda-progress/mido-menya-2025.jpg)](umeda-progress/mido-menya-2025.jpg) | [![南门 2F 全景玻璃公共电梯 U 与直达 B1 #62 扶梯](umeda-progress/southgate-2f-lift-u-esc62.jpg)](umeda-progress/southgate-2f-lift-u-esc62.jpg) |

</details>

<details>
<summary>2026-12-24 PR #20 精选：JR 大阪站站内精细化 Phase 2（1F 中央核心、Entrée Marché、Eki Marché 50 店与樱桥口闸内大厅）</summary>

| 1F 中央东西大走廊：白肋拱顶、暖磨砂灯槽、绿色窗口南门廊与 Entrée Marché | 步入式 1F 中央绿色窗口：7 席人工柜台、叫号屏、蓝/绿引导牌与黑白斜纹地砖 |
| --- | --- |
| [![1F 中央东西大走廊白肋拱顶与南北门面](umeda-progress/central-concourse-vault.jpg)](umeda-progress/central-concourse-vault.jpg) | [![步入式 1F 中央绿色窗口 7 席柜台与叫号屏](umeda-progress/central-midori-interior.jpg)](umeda-progress/central-midori-interior.jpg) |
| 可穿行 1F Entrée Marché 与中央商业厅：伴手礼岛、`551 蓬莱` 与 `ラ・パレット` | Eki Marché 大阪口闸内入口：竖纹磨砂玻璃门廊、角屏 LED 与 8 通道 IC 闸机 |
| [![1F Entrée Marché 伴手礼岛与 551 蓬莱](umeda-progress/central-entree-interior.jpg)](umeda-progress/central-entree-interior.jpg) | [![Eki Marché 大阪口竖纹磨砂玻璃门廊与 IC 闸机](umeda-progress/ekimarche-gate-paid-approach.jpg)](umeda-progress/ekimarche-gate-paid-approach.jpg) |
| 双通道穿行式 `F17 BIO-RAL` 自然超市：白色明装风管、三层有机蔬果台与冷柜 | 1F 樱桥口闸内大厅：`エキマルスイーツ`、ICOCA 发光斜翼柱、暖亮站务室与发车屏 |
| [![F17 BIO-RAL 三层有机蔬果台与白色明装风管](umeda-progress/ekimarche-bioral-aisle.jpg)](umeda-progress/ekimarche-bioral-aisle.jpg) | [![1F 樱桥口闸内大厅、Eki Maru Sweets 与 ICOCA 斜翼柱](umeda-progress/sakurabashi-paid-hall.jpg)](umeda-progress/sakurabashi-paid-hall.jpg) |

</details>

<details>
<summary>2026-12-24 PR #19 精选：JR 大阪站站内精细化 Phase 1（垂直电梯全活显、3F 连络桥口与南门 2026 光格墙、5F 时空广场乃村工艺社翻新）</summary>

| 北楼中庭观光电梯 5F 亮敞梯厅（八停层含 3F、香槟竖纹井道与活显 `5F` LED） | 3F 连络桥口闸内大厅：铝条板吊顶、天蓝 ICOCA 精算亭与 2026 检票口 |
| --- | --- |
| [![北楼中庭观光电梯 5F 亮敞梯厅与活显 5F LED](umeda-progress/atrium-lift-5f-lobby.jpg)](umeda-progress/atrium-lift-5f-lobby.jpg) | [![3F 连络桥口闸内吊顶、ICOCA 精算亭与检票口](umeda-progress/bridge-paid-3f-gate.jpg)](umeda-progress/bridge-paid-3f-gate.jpg) |
| 3F 南北连络桥南向：双层主吊牌、第 44 部南门玻璃梯与 2026 紫红白光格墙 | 南门 3F 联络平台：肋板银顶、花岗岩导览柱、鹅黄 3F 徽章与玻璃贯通梯 |
| [![3F 南北连络桥南向与 2026 南门玻璃格墙](umeda-progress/ns-bridge-south-grid.jpg)](umeda-progress/ns-bridge-south-grid.jpg) | [![南门 3F 联络平台花岗岩导览柱与玻璃贯通梯](umeda-progress/southgate-3f-landing.jpg)](umeda-progress/southgate-3f-landing.jpg) |
| 5F 时空广场 2026 乃村翻新：人造草坪、雪松长椅、三层木栅银钟与四沙漏柱 | 5F `Bar del Sole` 暖黄灯箱、酒红雨棚与 15 m 南扩夜色橄榄露台 |
| [![5F 时空广场 2026 乃村翻新人造草坪与三层木栅银钟](umeda-progress/toki-5f-turf-south.jpg)](umeda-progress/toki-5f-turf-south.jpg) | [![5F Bar del Sole 暖黄灯箱与 15 m 夜色露台](umeda-progress/toki-5f-bardelsole-terrace.jpg)](umeda-progress/toki-5f-bardelsole-terrace.jpg) |

</details>

<details>
<summary>2026-12-23 PR #18 精选：阪急百货梅田本店（9F 祝祭广场 2026 圣诞集市与 10F うめだスーク / HANKYU BEAUTY MAISON）</summary>

| 9F 祝祭广场（南向）：8 m 镜球圣诞树、壁炉塔、ART VISION 与圆环镜球 | 9F 祝祭广场（北向）：大阶梯、旋转木马、`H umeda SOUQ` 与古铜挂钟 |
| --- | --- |
| [![阪急 9F 祝祭广场 2026 圣诞集市南向全景](umeda-progress/hankyu-9f-plaza-south.jpg)](umeda-progress/hankyu-9f-plaza-south.jpg) | [![阪急 9F 祝祭广场大阶梯与 10F 回廊北向全景](umeda-progress/hankyu-9f-plaza-north.jpg)](umeda-progress/hankyu-9f-plaza-north.jpg) |
| 9F 圣诞集市摊位区：白色串灯温室亭与红白欧式木屋 | 9F 西翼丸福珈琲店：炭黑门楣、复古甜点车与 JR 侧夜景窗 |
| [![阪急 9F 圣诞集市温室亭与欧式木屋](umeda-progress/hankyu-9f-christmas-booths.jpg)](umeda-progress/hankyu-9f-christmas-booths.jpg) | [![阪急 9F 丸福珈琲店与 JR 夜景窗](umeda-progress/hankyu-9f-marufuku.jpg)](umeda-progress/hankyu-9f-marufuku.jpg) |
| 9F 东翼星巴克茶馆：TEAVANA 金赭展示墙与东扶梯口 | 9F JR 侧电梯厅（B2–10F）：深古铜竖纹柱与琥珀光条门套 |
| [![阪急 9F 星巴克 Tea & Café 与 TEAVANA 展示墙](umeda-progress/hankyu-9f-starbucks-hall.jpg)](umeda-progress/hankyu-9f-starbucks-hall.jpg) | [![阪急百货 9F JR 侧电梯厅](umeda-progress/hankyu-9f-lift.jpg)](umeda-progress/hankyu-9f-lift.jpg) |
| 10F 无框玻璃回廊俯瞰：四层祝祭广场、常春藤壁炉塔与四色竖旗 | 10F うめだスーク：浅蜂蜜桦木地板、伊东屋白尖顶工坊与 Unir 咖啡 |
| [![阪急 10F 玻璃回廊俯瞰四层祝祭广场](umeda-progress/hankyu-10f-overlook-south.jpg)](umeda-progress/hankyu-10f-overlook-south.jpg) | [![阪急 10F 梅田集市伊东屋与桦木地板](umeda-progress/hankyu-10f-souq.jpg)](umeda-progress/hankyu-10f-souq.jpg) |
| 10F 南区 HANKYU BEAUTY MAISON：暖白大理石专柜与封闭式水晶沙龙 | 10F JR 侧电梯厅（B2–10F）：礼品沙龙与 JR 侧白梃夜景窗 |
| [![阪急 10F HANKYU BEAUTY MAISON 与水晶沙龙](umeda-progress/hankyu-10f-beauty-maison.jpg)](umeda-progress/hankyu-10f-beauty-maison.jpg) | [![阪急百货 10F JR 侧电梯厅与礼品沙龙](umeda-progress/hankyu-10f-lift.jpg)](umeda-progress/hankyu-10f-lift.jpg) |

</details>

<details>
<summary>2026-12-23 PR #17 精选：北门大楼 LUCUA & LUCUA 1100（B1F 商业通道、B2F LUCUA Food Hall / バルチカ与 B2 双电梯）</summary>

| LUCUA 1100 B1F：GU / UNIQLO 主力卖场与石材方柱 | LUCUA East B1F：纯白错层悬浮灯箱与 22 家穿行商街 |
| --- | --- |
| [![LUCUA 1100 B1F GU/UNIQLO 卖场](umeda-progress/lucua1100-b1.jpg)](umeda-progress/lucua1100-b1.jpg) | [![LUCUA East B1F 穿行商街与悬浮灯箱](umeda-progress/lucua-east-b1.jpg)](umeda-progress/lucua-east-b1.jpg) |
| LUCUA 1100 B1F 北连廊：直通 Grand Front / 梅北地下口 | B2F 西翼 Kitchen & Market：工业风管顶、NUTREE 与 Meat Festa |
| [![LUCUA 1100 B1F 直通 Grand Front 北连廊](umeda-progress/lucua-b1-grandfront-link.jpg)](umeda-progress/lucua-b1-grandfront-link.jpg) | [![Kitchen & Market 工业风顶与市集岛台](umeda-progress/lucua-foodhall-west.jpg)](umeda-progress/lucua-foodhall-west.jpg) |
| B2F LUCUA Food Hall 东半：中央甜品饮品岛与浅木吊顶 | B2F LUCUA バルチカ西宽段：蜂蜜橡木地砖与居酒屋街景 |
| [![LUCUA Food Hall 中央甜品岛与美食厅](umeda-progress/lucua-foodhall-island.jpg)](umeda-progress/lucua-foodhall-island.jpg) | [![LUCUA Barchica 西宽段与やきにく萬野](umeda-progress/lucua-barchica-west.jpg)](umeda-progress/lucua-barchica-west.jpg) |
| B2F LUCUA バルチカ东窄廊（东向）：木格栅灯带与夹道名店 | B2F LUCUA バルチカ东窄廊（西向回望）：赤白、ゑびす与扶梯井 |
| [![LUCUA Barchica 东窄廊东向全景](umeda-progress/lucua-barchica-alley.jpg)](umeda-progress/lucua-barchica-alley.jpg) | [![LUCUA Barchica 东窄廊西向回望](umeda-progress/lucua-barchica-alley-back.jpg)](umeda-progress/lucua-barchica-alley-back.jpg) |
| 北楼中庭观光电梯新开 B2 停层梯厅（B2–10F 七停层） | 御堂筋侧钟琴电梯新开 B2 停层梯厅与 26 店导览（B2–2F） |
| [![北楼中庭观光电梯 B2 梯厅](umeda-progress/atrium-lift-b2.jpg)](umeda-progress/atrium-lift-b2.jpg) | [![御堂筋侧钟琴电梯 B2 梯厅与バルチカ导览](umeda-progress/carillon-lift-b2.jpg)](umeda-progress/carillon-lift-b2.jpg) |

</details>

<details>
<summary>2026-12-20 PR #15 精选：JR 大阪站站内全域细节补齐（1F/3F 商街、43 部电梯闭环、8 座站台升级与 LUCUA 1100 1F / B1 通道）</summary>

| 1F Eki Marché 大阪口多面门面与木格栅吊顶 | 1F Entrée Marché 三面开放橱窗与寄存柜 |
| --- | --- |
| [![Eki Marché 大阪口美食街与吊牌](umeda-progress/eki-marche-gate.jpg)](umeda-progress/eki-marche-gate.jpg) | [![Entrée Marché 西侧大阪伴手礼橱窗](umeda-progress/entre-marche-west.jpg)](umeda-progress/entre-marche-west.jpg) |
| 中央服务大厅南立面：石材壁柱与柱间 JR 路线灯箱 | 1F 樱桥西高架下 Eki Marché UMEST 美食街 |
| [![中央服务大厅南立面与 JR 路线灯箱](umeda-progress/station-service-south.jpg)](umeda-progress/station-service-south.jpg) | [![Eki Marché UMEST 美食街与吊牌](umeda-progress/umest-1f.jpg)](umeda-progress/umest-1f.jpg) |
| 3F 北门中庭：大阪站城综合问讯台 | 北楼中庭观光电梯新开 5F 停层梯厅（B1–10F 六停层） |
| [![3F 大阪站城综合问讯台](umeda-progress/osc-info-3f.jpg)](umeda-progress/osc-info-3f.jpg) | [![北楼中庭观光电梯 5F 梯厅](umeda-progress/atrium-lift-5f.jpg)](umeda-progress/atrium-lift-5f.jpg) |
| 第 42 部电梯：15F 南门太阳广场电梯（1F–16F 消除 15F 盲区） | 第 43 部电梯：INOGATE 大阪 1F–2F 中心穿梭梯 |
| [![15F 南门太阳广场电梯](umeda-progress/south-sun-lift-15f.jpg)](umeda-progress/south-sun-lift-15f.jpg) | [![INOGATE 1F 中心穿梭梯](umeda-progress/inogate-shuttle-1f.jpg)](umeda-progress/inogate-shuttle-1f.jpg) |
| 梅北绿境电梯延伸至 B1 梅北地下口公共厅（B1–3F） | JR 神户线 5・6 番站台：空调玻璃候车室与彩色脚印排队带 |
| [![梅北绿境电梯 B1 梯厅](umeda-progress/green-place-lift-b1.jpg)](umeda-progress/green-place-lift-b1.jpg) | [![5・6 番站台候车室与彩色排队带](umeda-progress/platform-waiting-56.jpg)](umeda-progress/platform-waiting-56.jpg) |
| 11 番站台西侧雷鸟号空调玻璃候车室 | 梅北地下 21 番站台：CURICO 饮品机与全高屏蔽门 |
| [![11 番站台空调候车室](umeda-progress/platform-waiting-11.jpg)](umeda-progress/platform-waiting-11.jpg) | [![梅北 21 番站台 CURICO 饮品机与双面导向](umeda-progress/umekita-pillar-back.jpg)](umeda-progress/umekita-pillar-back.jpg) |
| LUCUA 1100 1F `isetan Seasonal Selection` 双面展馆与巴士穿廊 | 大丸梅田 B1 `ごちそうパラダイス` 门楣与大丸 B1 电梯 |
| [![LUCUA 1100 1F 双面展馆与穿廊](umeda-progress/lucua1100-1f.jpg)](umeda-progress/lucua1100-1f.jpg) | [![大丸梅田 B1 美食街通道与 B1 电梯](umeda-progress/daimaru-b1-hanshin.jpg)](umeda-progress/daimaru-b1-hanshin.jpg) |

</details>

<details>
<summary>2026-12-20 PR #14 精选：北门大厦 3F 室外空中连廊、钟琴广场 2F→3F 开放式楼梯与第 41 部公共电梯</summary>

| 钟琴广场 2F 远望东南开放式步梯与 3F 平台 | 弧形玻璃露台仰望 2F→3F 开放式步梯与大屋顶 |
| --- | --- |
| [![钟琴广场 2F 东南开放式步梯全景](umeda-progress/carillon-stair-view.jpg)](umeda-progress/carillon-stair-view.jpg) | [![钟琴广场 2F→3F 步梯与 LUCUA 东南立面](umeda-progress/carillon-stair-2f.jpg)](umeda-progress/carillon-stair-2f.jpg) |
| 3F 东侧空中连廊：轨道侧防风玻璃护栏与 11 番站台 | 3F 东侧中庭门廊：寄存柜、木格栅洗手间直通南北连络桥 |
| [![北楼 3F 东侧空中连廊轨道侧视野](umeda-progress/sky-corridor-east.jpg)](umeda-progress/sky-corridor-east.jpg) | [![北楼 3F 东侧门廊直通中庭与西连廊](umeda-progress/sky-corridor-east-junction.jpg)](umeda-progress/sky-corridor-east-junction.jpg) |
| 3F 西端室外步梯俯瞰 2F 风向之庭与 INOGATE 大阪 | 第 41 部电梯：北楼西侧公共电梯 3F 梯厅（1F–3F） |
| [![北楼 3F 西端室外步梯下往风向之庭](umeda-progress/west-stair-3f.jpg)](umeda-progress/west-stair-3f.jpg) | [![北楼西侧公共电梯 3F 梯厅](umeda-progress/north-west-lift-3f.jpg)](umeda-progress/north-west-lift-3f.jpg) |

</details>

<details>
<summary>2026-12-20 PR #13 精选：40 部电梯大满贯、实时发车/换乘指引、地图路线预览与 4K 巡检修复</summary>

| 梅北 Green Place 1F 观光电梯（1F–3F） | Grand Green 北馆 JAM BASE 1F 电梯（1F–2F） |
| --- | --- |
| [![梅北 Green Place 1F 电梯](umeda-progress/green-place-lift-1f.jpg)](umeda-progress/green-place-lift-1f.jpg) | [![Grand Green 北馆 JAM BASE 1F 电梯](umeda-progress/jam-base-lift-1f.jpg)](umeda-progress/jam-base-lift-1f.jpg) |
| 阪急百货 B1 Depachika 食品馆电梯（B2–2F） | 阪急百货 1F 配饰馆电梯 |
| [![阪急百货 B1 电梯](umeda-progress/hankyu-dept-lift-b1.jpg)](umeda-progress/hankyu-dept-lift-b1.jpg) | [![阪急百货 1F 电梯](umeda-progress/hankyu-dept-lift-1f.jpg)](umeda-progress/hankyu-dept-lift-1f.jpg) |
| 阪神梅田本店 B1 食品馆电梯（B1–2F） | 阪神梅田本店 1F 食祭露台电梯 |
| [![阪神百货 B1 电梯](umeda-progress/hanshin-dept-lift-b1.jpg)](umeda-progress/hanshin-dept-lift-b1.jpg) | [![阪神百货 1F 电梯](umeda-progress/hanshin-dept-lift-1f.jpg)](umeda-progress/hanshin-dept-lift-1f.jpg) |
| 阪急大阪梅田站 2F 中央检票口电梯（1F–3F） | 阪急大阪梅田站 3F 检票层电梯与三线发车屏 |
| [![阪急大阪梅田站 2F 电梯](umeda-progress/hankyu-terminal-lift-2f.jpg)](umeda-progress/hankyu-terminal-lift-2f.jpg) | [![阪急大阪梅田站 3F 电梯](umeda-progress/hankyu-terminal-lift-3f.jpg)](umeda-progress/hankyu-terminal-lift-3f.jpg) |
| 大丸梅田・南门大楼 1F 电梯（1F–2F） | 大丸梅田・南门大楼 2F 连廊电梯 |
| [![大丸梅田 1F 电梯](umeda-progress/daimaru-lift-1f.jpg)](umeda-progress/daimaru-lift-1f.jpg) | [![大丸梅田 2F 电梯](umeda-progress/daimaru-lift-2f.jpg)](umeda-progress/daimaru-lift-2f.jpg) |
| 东梅田 T20 谷町线紫底柱屏与无缝吊顶 | Whity NOMOKA 居酒屋街（灯笼上移让清店招） |
| [![东梅田 T20 紫底柱屏与吊顶修复](umeda-progress/higashi.jpg)](umeda-progress/higashi.jpg) | [![NOMOKA 居酒屋街清朗招牌](umeda-progress/nomoka.jpg)](umeda-progress/nomoka.jpg) |
| `E` 地点详情：JR 1 番站台 2026-12-15 实时发车表 | `E` 地点详情：地铁梅田 M16 官方站台方向指引 |
| [![JR 1 番站台实时发车表](umeda-progress/live-departures-track1.jpg)](umeda-progress/live-departures-track1.jpg) | [![地铁梅田 M16 方向指引](umeda-progress/interchange-info-m16.jpg)](umeda-progress/interchange-info-m16.jpg) |
| 2D 互动地图：青色虚线步行路线预览与真实步行 ETA | 5F 时空广场金钟与 Twilight Fantasy 2026 金色星帘 |
| [![2D 互动地图青色虚线预览](umeda-progress/map-route-preview.jpg)](umeda-progress/map-route-preview.jpg) | [![5F 时空广场 Twilight Fantasy 2026](umeda-progress/jr-gold.jpg)](umeda-progress/jr-gold.jpg) |

</details>

<details>
<summary>2026-12-20 PR #11 / #12 精选：首批商业电梯与公园/屋顶冬夜灯饰</summary>

| 北楼影院 10F 中央石材电梯厅 | 北楼影院 11F 影院大厅电梯 |
| --- | --- |
| [![北楼影院电梯 10F](umeda-progress/cinema-lift-10f.jpg)](umeda-progress/cinema-lift-10f.jpg) | [![北楼影院电梯 11F](umeda-progress/cinema-lift-11f.jpg)](umeda-progress/cinema-lift-11f.jpg) |
| KITTE 大阪 1F 古铜中庭电梯（B1–3F） | LINKS UMEDA / 友都八喜 2F 中央电梯（B1–2F） |
| [![KITTE 大阪 1F 电梯](umeda-progress/kitte-lift-1f.jpg)](umeda-progress/kitte-lift-1f.jpg) | [![LINKS UMEDA 2F 电梯](umeda-progress/links-lift-2f.jpg)](umeda-progress/links-lift-2f.jpg) |
| 阪急三番街北 B2 UMEDA FOOD HALL 电梯 | 阪急三番街北 1F 铜檐遮雨亭电梯 |
| [![三番街北 B2 电梯](umeda-progress/sanbangai-lift-b2.jpg)](umeda-progress/sanbangai-lift-b2.jpg) | [![三番街北 1F 遮雨亭电梯](umeda-progress/sanbangai-lift-1f.jpg)](umeda-progress/sanbangai-lift-1f.jpg) |
| INOGATE 大阪 2F 色彩通道内凹电梯厅（2F–5F） | バルチカ03 5F 酒馆横丁电梯厅 |
| [![INOGATE 大阪 2F 电梯厅](umeda-progress/inogate-lift-2f.jpg)](umeda-progress/inogate-lift-2f.jpg) | [![バルチカ03 5F 电梯厅](umeda-progress/inogate-lift-5f.jpg)](umeda-progress/inogate-lift-5f.jpg) |
| Grand Green 南馆 B1 Time Out Market 电梯 | Grand Green 南馆 1F 洞石古铜电梯（B1–2F） |
| [![Time Out Market B1 电梯](umeda-progress/ggo-lift-b1.jpg)](umeda-progress/ggo-lift-b1.jpg) | [![Grand Green 南馆 1F 电梯](umeda-progress/ggo-lift-1f.jpg)](umeda-progress/ggo-lift-1f.jpg) |
| Grand Front 大阪南馆 1F 电梯（1F–2F） | Grand Front 大阪南馆 2F 精品长廊电梯 |
| [![Grand Front 南馆 1F 电梯](umeda-progress/gfo-south-lift-1f.jpg)](umeda-progress/gfo-south-lift-1f.jpg) | [![Grand Front 南馆 2F 电梯](umeda-progress/gfo-south-lift-2f.jpg)](umeda-progress/gfo-south-lift-2f.jpg) |
| Grand Front 北馆知识广场 1F 电梯（1F–2F） | Grand Front 北馆知识广场 2F 挑空回廊电梯 |
| [![Grand Front 北馆 1F 电梯](umeda-progress/gfo-north-lift-1f.jpg)](umeda-progress/gfo-north-lift-1f.jpg) | [![Grand Front 北馆 2F 电梯](umeda-progress/gfo-north-lift-2f.jpg)](umeda-progress/gfo-north-lift-2f.jpg) |
| Grand Green Holiday 2026 罗敦心广场大顶棚星灯 | 梅北南草坪镜池漂浮水灯 |
| [![罗敦心广场大顶棚星灯](umeda-progress/grand-green-canopy.jpg)](umeda-progress/grand-green-canopy.jpg) | [![南草坪镜池漂浮水灯](umeda-progress/grand-green-pool.jpg)](umeda-progress/grand-green-pool.jpg) |
| 10F 和之庭冬夜竹灯 `竹あかり` | 15F–17F 太阳广场冬夜树冠星灯 |
| [![10F 和之庭冬夜竹灯](umeda-progress/yawaragi-winter.jpg)](umeda-progress/yawaragi-winter.jpg) | [![15F-17F 太阳广场冬夜灯饰](umeda-progress/sun-plaza-winter.jpg)](umeda-progress/sun-plaza-winter.jpg) |

</details>

<details>
<summary>2026-12-20 前序精选：JR 无障碍枢纽、梅田新街区与冬季灯饰</summary>

| 5F 时空广场金钟与 Twilight Fantasy 2026 金色星帘 | LUCUA 东墙 24 米圣诞灯树与钟琴广场 |
| --- | --- |
| [![5F 时空广场 Twilight Fantasy 2026](umeda-progress/jr-gold.jpg)](umeda-progress/jr-gold.jpg) | [![LUCUA 东墙 24 米圣诞灯树](umeda-progress/lucua-wall-tree.jpg)](umeda-progress/lucua-wall-tree.jpg) |
| 梅田蓝天大厦 25 米星光圣诞树 | 蓝天大厦 Wonder Christmas Marche 木屋集市 |
| [![梅田蓝天大厦 25 米星光圣诞树](umeda-progress/sky-christmas-tree.jpg)](umeda-progress/sky-christmas-tree.jpg) | [![Wonder Christmas Marche 木屋集市](umeda-progress/sky-christmas-marche.jpg)](umeda-progress/sky-christmas-marche.jpg) |
| 梅北广场真冰滑冰场「つるんつるん」 | 绿熊喷泉 TED HYBER 与梅北冬灯 |
| [![梅田滑冰场 つるんつるん](umeda-progress/umeda-ice-rink.jpg)](umeda-progress/umeda-ice-rink.jpg) | [![绿熊喷泉 TED HYBER](umeda-progress/ted-hyber.jpg)](umeda-progress/ted-hyber.jpg) |
| Grand Front 北馆 12.8 米森林圣诞树 | 阪急 1F Lumière 丝带灯饰 |
| [![Grand Front 北馆 12.8 米森林圣诞树](umeda-progress/knowledge-tree-1f.jpg)](umeda-progress/knowledge-tree-1f.jpg) | [![阪急 1F Lumière 丝带灯饰](umeda-progress/hankyu-lumiere-ribbon.jpg)](umeda-progress/hankyu-lumiere-ribbon.jpg) |
| 阪急 1F 雪球主题圣诞橱窗 | 阪急积木博物馆 HANKYU BRICK MUSEUM |
| [![阪急 1F 雪球主题圣诞橱窗](umeda-progress/hankyu-christmas-window.jpg)](umeda-progress/hankyu-christmas-window.jpg) | [![阪急积木博物馆](umeda-progress/brick-museum.jpg)](umeda-progress/brick-museum.jpg) |
| 三番街北馆 B2 UMEDA FOOD HALL | NU 茶屋町 4 米簇绒树 Kuuntele kuusta |
| [![三番街 B2 UMEDA FOOD HALL](umeda-progress/umeda-food-hall.jpg)](umeda-progress/umeda-food-hall.jpg) | [![NU 茶屋町 4 米簇绒树](umeda-progress/nu-christmas-tree.jpg)](umeda-progress/nu-christmas-tree.jpg) |
| DIAMOR Snow Fantasy 2026 飘雪树 | DIAMOR 市场街 Galleria 采光穹顶 |
| [![DIAMOR Snow Fantasy 2026](umeda-progress/diamor-snow-fantasy.jpg)](umeda-progress/diamor-snow-fantasy.jpg) | [![DIAMOR 市场街采光穹顶](umeda-progress/diamor-market.jpg)](umeda-progress/diamor-market.jpg) |
| KITTE 大阪 5.2 米木制机关圣诞树 | HEP FIVE 6.8 米北海道十胜真杉树 |
| [![KITTE 5.2 米木制机关圣诞树](umeda-progress/kitte-christmas-tree.jpg)](umeda-progress/kitte-christmas-tree.jpg) | [![HEP FIVE 6.8 米真杉树](umeda-progress/hep-christmas-tree.jpg)](umeda-progress/hep-christmas-tree.jpg) |
| Hilton Plaza East 沿街奢牌旗舰门头 | 3F 连络桥新增高架站台无障碍电梯 |
| [![Hilton Plaza East 沿街旗舰门头](umeda-progress/hilton-east-hermes.jpg)](umeda-progress/hilton-east-hermes.jpg) | [![3F 连络桥无障碍直梯](umeda-progress/bridge-lift-3f.jpg)](umeda-progress/bridge-lift-3f.jpg) |
| 3F 连络桥双扶梯（5/6 番站台） | 北楼中庭 B1–10F 观光电梯 |
| [![3F 连络桥双扶梯](umeda-progress/bridge-esc-p5.jpg)](umeda-progress/bridge-esc-p5.jpg) | [![北楼中庭观光电梯](umeda-progress/atrium-lift-2f.jpg)](umeda-progress/atrium-lift-2f.jpg) |
| 西口 1F 高架站台直梯大厅 | 梅北 B2 地下站台双扶梯 |
| [![西口 1F 高架站台直梯大厅](umeda-progress/west-lift-1f.jpg)](umeda-progress/west-lift-1f.jpg) | [![梅北 B2 地下站台双扶梯](umeda-progress/umekita-esc-b2.jpg)](umeda-progress/umekita-esc-b2.jpg) |
| 钟琴广场御堂筋侧 B1–2F 电梯 | 11F 风之广场冬季草坪与灯树 |
| [![钟琴广场御堂筋侧电梯](umeda-progress/carillon-lift-2f.jpg)](umeda-progress/carillon-lift-2f.jpg) | [![11F 风之广场冬季实景](umeda-progress/wind-plaza.jpg)](umeda-progress/wind-plaza.jpg) |

</details>

<details>
<summary>前期：西口至梅北检票内换乘、中庭与环状线</summary>

| 1 番站台西端换乘指示 | 从西口沿长梯下到 B2 |
| --- | --- |
| [![1 番站台西端换乘指示](umeda-progress/west-transfer-stairs.jpg)](umeda-progress/west-transfer-stairs.jpg) | [![从西口沿长梯下到 B2](umeda-progress/west-descent.jpg)](umeda-progress/west-descent.jpg) |
| 往梅北地下口和 21 至 24 番 | 反向回西口和 1 至 11 番 |
| [![往梅北地下口和 21 至 24 番](umeda-progress/west-link.jpg)](umeda-progress/west-link.jpg) | [![反向回西口和 1 至 11 番](umeda-progress/west-link-back.jpg)](umeda-progress/west-link-back.jpg) |
| 梅北侧 B2 梯口和候梯点 | 从 B1 大厅下到联络通道 |
| [![梅北侧 B2 梯口和候梯点](umeda-progress/umekita-link-lift.jpg)](umeda-progress/umekita-link-lift.jpg) | [![从 B1 大厅下到联络通道](umeda-progress/umekita-descent.jpg)](umeda-progress/umekita-descent.jpg) |

| 北侧入口与光時計 | 1 番侧的红带站名牌 |
| --- | --- |
| [![北侧入口与光時計](umeda-progress/jr-atrium.jpg)](umeda-progress/jr-atrium.jpg) | [![1 番侧的红带站名牌](umeda-progress/loop-osaka.jpg)](umeda-progress/loop-osaka.jpg) |
| 双联发车屏和绿面钟 | 柱面导视和站台门 |
| [![双联发车屏和绿面钟](umeda-progress/loop-dial.jpg)](umeda-progress/loop-dial.jpg) | [![柱面导视和站台门](umeda-progress/loop-exit-post.jpg)](umeda-progress/loop-exit-post.jpg) |
| 从 3F 看椭圆开口 | 时空广场金钟 |
| [![从 3F 看椭圆开口](umeda-progress/jr-oval.jpg)](umeda-progress/jr-oval.jpg) | [![时空广场金钟](umeda-progress/jr-gold.jpg)](umeda-progress/jr-gold.jpg) |

</details>

<details>
<summary>前期：DIAMOR 圆形广场与西支路</summary>

| 圆形广场的托花铜像与环椅 | 咖啡店与西洋餐具店的转角 |
| --- | --- |
| [![圆形广场的托花铜像与环椅](umeda-progress/diamor-lamp.jpg)](umeda-progress/diamor-lamp.jpg) | [![咖啡店与西洋餐具店的转角](umeda-progress/cocole-godiva.jpg)](umeda-progress/cocole-godiva.jpg) |
| GODIVA 咖啡店的座席和吧台 | CocoLe 的五格展柜与四人餐桌 |
| [![GODIVA 咖啡店的座席和吧台](umeda-progress/godiva-cafe.jpg)](umeda-progress/godiva-cafe.jpg) | [![CocoLe 的五格展柜与四人餐桌](umeda-progress/cocole-table.jpg)](umeda-progress/cocole-table.jpg) |

</details>

<details>
<summary>DIAMOR 北通道、圆形广场与西侧店内细节</summary>

| D-23、D-24 之间的北通道 | D-27 街面雨棚 |
| --- | --- |
| [![D-23、D-24 之间的北通道](umeda-progress/diamor-north.jpg)](umeda-progress/diamor-north.jpg) | [![D-27 街面雨棚](umeda-progress/diamor-27.jpg)](umeda-progress/diamor-27.jpg) |
| NEW ERA 的两个入口 | 面向收银台的陈列岛 |
| [![NEW ERA 的两个入口](umeda-progress/new-era.jpg)](umeda-progress/new-era.jpg) | [![面向收银台的陈列岛](umeda-progress/new-era-desk.jpg)](umeda-progress/new-era-desk.jpg) |
| 六柱环绕的圆形广场 | 地面八朵拼花 |
| [![六柱环绕的圆形广场](umeda-progress/diamor-mosaic.jpg)](umeda-progress/diamor-mosaic.jpg) | [![地面八朵拼花](umeda-progress/diamor-tile.jpg)](umeda-progress/diamor-tile.jpg) |
| 广场一侧的 GODIVA 入口 | 面向通道的开放厨房 |
| [![广场一侧的 GODIVA 入口](umeda-progress/godiva.jpg)](umeda-progress/godiva.jpg) | [![面向通道的开放厨房](umeda-progress/godiva-window.jpg)](umeda-progress/godiva-window.jpg) |
| 甜点柜与展示盘 | CocoLe 杯碟与盘饰 |
| [![甜点柜与展示盘](umeda-progress/godiva-pastry.jpg)](umeda-progress/godiva-pastry.jpg) | [![CocoLe 杯碟与盘饰](umeda-progress/cocole-porcelain.jpg)](umeda-progress/cocole-porcelain.jpg) |
| 斜墙外的 pikuraku PORTER | D-31 附近的公共前厅 |
| [![斜墙外的 pikuraku PORTER](umeda-progress/pikuraku.jpg)](umeda-progress/pikuraku.jpg) | [![D-31 附近的公共前厅](umeda-progress/diamor-services.jpg)](umeda-progress/diamor-services.jpg) |

</details>

<details>
<summary>大阪站、LINKS、HERBIS、丸大楼周边与休闲街</summary>

| 御堂筋南口与 Grand Vision | 御堂筋北口书店与巴士通道 |
| --- | --- |
| [![御堂筋南口与 Grand Vision](umeda-progress/mido-south.jpg)](umeda-progress/mido-south.jpg) | [![御堂筋北口书店与巴士通道](umeda-progress/book-studio.jpg)](umeda-progress/book-studio.jpg) |
| 从咖啡店看 8、9 番交会 | 环状线的排队区与下车通道 |
| [![从咖啡店看 8、9 番交会](umeda-progress/window-trains.jpg)](umeda-progress/window-trains.jpg) | [![环状线的排队区与下车通道](umeda-progress/loop-stickers.jpg)](umeda-progress/loop-stickers.jpg) |
| 3、4 番的双向发车板 | 梅北地下站台 21、22 番 |
| [![3、4 番的双向发车板](umeda-progress/jr-departures.jpg)](umeda-progress/jr-departures.jpg) | [![梅北地下站台 21、22 番](umeda-progress/haruka-departures.jpg)](umeda-progress/haruka-departures.jpg) |
| 御堂筋口检票内便当店 | 闸外 DELI CAFE 面包台与夹层 |
| [![御堂筋口检票内便当店](umeda-progress/mido-bento.jpg)](umeda-progress/mido-bento.jpg) | [![闸外 DELI CAFE 面包台与夹层](umeda-progress/deli-bakery.jpg)](umeda-progress/deli-bakery.jpg) |
| 连络桥口 iicot | 通往 5、6 番站台的三联扶梯 |
| [![连络桥口 iicot](umeda-progress/iicot.jpg)](umeda-progress/iicot.jpg) | [![通往 5、6 番站台的三联扶梯](umeda-progress/mido-triple.jpg)](umeda-progress/mido-triple.jpg) |
| 3、4 番站台电梯 | 中二层的环状线方向标志 |
| [![3、4 番站台电梯](umeda-progress/jr-platform-lift.jpg)](umeda-progress/jr-platform-lift.jpg) | [![中二层的环状线方向标志](umeda-progress/jr-lift-cabin.jpg)](umeda-progress/jr-lift-cabin.jpg) |
| QB HOUSE 候座与理发台 | 通往 1、2 番站台的第二部电梯 |
| [![QB HOUSE 候座与理发台](umeda-progress/qb-house.jpg)](umeda-progress/qb-house.jpg) | [![通往 1、2 番站台的第二部电梯](umeda-progress/jr-loop-lift.jpg)](umeda-progress/jr-loop-lift.jpg) |
| A 连桥尽头的屏幕和双向入口 | LINKS 北侧连廊的服装橱窗与柱屏 |
| [![A 连桥尽头的屏幕和双向入口](umeda-progress/links-a.jpg)](umeda-progress/links-a.jpg) | [![LINKS 北侧连廊的服装橱窗与柱屏](umeda-progress/links-c.jpg)](umeda-progress/links-c.jpg) |
| HERBIS 1 号站与关西机场巴士 | HERBIS 候车厅与售票处 |
| [![HERBIS 1 号站与关西机场巴士](umeda-progress/herbis-coach.jpg)](umeda-progress/herbis-coach.jpg) | [![HERBIS 候车厅与售票处](umeda-progress/herbis-room.jpg)](umeda-progress/herbis-room.jpg) |
| 花园大道 6-71 口 | 电梯 B1 开门面向总站 |
| [![花园大道 6-71 口](umeda-progress/herbis-71.jpg)](umeda-progress/herbis-71.jpg) | [![电梯 B1 开门面向总站](umeda-progress/herbis-lift-open.jpg)](umeda-progress/herbis-lift-open.jpg) |
| 大阪丸大楼 U3 乘车处 | 伊丹机场巴士候车棚 |
| [![大阪丸大楼 U3 乘车处](umeda-progress/marubiru-board.jpg)](umeda-progress/marubiru-board.jpg) | [![伊丹机场巴士候车棚](umeda-progress/marubiru-markings.jpg)](umeda-progress/marubiru-markings.jpg) |
| 北侧自行车架与《花の二人》 | 东侧 D-33 拱棚 |
| [![北侧自行车架与《花の二人》](umeda-progress/marubiru-stone.jpg)](umeda-progress/marubiru-stone.jpg) | [![东侧 D-33 拱棚](umeda-progress/diamor-33.jpg)](umeda-progress/diamor-33.jpg) |
| 休闲街的单侧拱廊 | D-39 与 D-41 共用的入口 |
| [![休闲街的单侧拱廊](umeda-progress/diamor-casual.jpg)](umeda-progress/diamor-casual.jpg) | [![D-39 与 D-41 共用的入口](umeda-progress/diamor-casual-exit.jpg)](umeda-progress/diamor-casual-exit.jpg) |

</details>

<details>
<summary>前期：中央口、樱桥口、LUCUA 和钟琴广场</summary>

| M2 向东：中央口方向 | M2 向西：樱桥口方向 |
| --- | --- |
| [![面包店、便利店与中央出口导视](umeda-progress/m2-central.jpg)](umeda-progress/m2-central.jpg) | [![饭团柜、面店与贝果柜台](umeda-progress/m2-sakurabashi.jpg)](umeda-progress/m2-sakurabashi.jpg) |
| **中央口：闸列、时钟与铺地** | **西口：桥梁纹样灯柱** |
| [![中央口检票设备](umeda-progress/ticket.jpg)](umeda-progress/ticket.jpg) | [![西口候车区](umeda-progress/west-piers.jpg)](umeda-progress/west-piers.jpg) |
| **梅北地下口：分片灯盘** | **LUCUA 1F：面向 JR 通道的店头** |
| [![梅北地下口](umeda-progress/umekita.jpg)](umeda-progress/umekita.jpg) | [![LUCUA 一楼南侧入口](umeda-progress/lucua-1f.jpg)](umeda-progress/lucua-1f.jpg) |
| **2F 钟琴广场** | **东侧茶饮店** |
| [![四面钟与室外广场](umeda-progress/carillon.jpg)](umeda-progress/carillon.jpg) | [![茶饮店吧台](umeda-progress/tea-bar.jpg)](umeda-progress/tea-bar.jpg) |

</details>

<details>
<summary>前期：上层广场、阪急和直达梯画面</summary>

| 北门大厦 11F 风之广场 | 南门大厦 15F 太阳广场 |
| --- | --- |
| ![风之广场红色风标、草坪与庭院](umeda-progress/wind-plaza.jpg) | ![太阳广场灯柱、时钟和东侧台阶](umeda-progress/sun-plaza.jpg) |
| **阪急站楼东南侧与 JR 高架** | **南楼餐厅直达梯轿厢镜面** |
| ![阪急站楼收回的折角和窗外列车](umeda-progress/hankyu-corner.jpg) | ![进入电梯时镜中能看见乘客和门厅](umeda-progress/express-lift.jpg) |

</details>

## 历次交付

按主干合入时间顺序列出全部主要里程碑：

- **2026-12-15** [`1ca7bbc`](https://github.com/TzeHimSung/jr-eki-h5/commit/1ca7bbc56dd5a3216363c2a24c2199277cd87875)：[首版固定 4K、单按走跑与铁路基础](superpowers/plans/2026-12-14-osaka-4k.md)。
- **2026-12-16** [`1de2af4`](https://github.com/TzeHimSung/jr-eki-h5/commit/1de2af4fdef0eced85f5b2fcc6ebcf68336ff777)：[商圈、地下街和上下层公共空间](superpowers/plans/2026-12-15-umeda.md#城市与公共空间)。
- **2026-12-17** [`78c059c`](https://github.com/TzeHimSung/jr-eki-h5/commit/78c059c5c470696a2be1f690148d1c6c99f5fc76)：[镜头、八口、LUCUA、钟琴广场与 M2](superpowers/plans/2026-12-15-umeda.md#镜头和检票口)。
- **2026-12-17** [`8fb5dab`](https://github.com/TzeHimSung/jr-eki-h5/commit/8fb5dab1b673252555be0a633449cfaac1042dbc)（[梅田阶段改动](#梅田阶段改动)）：从御堂筋口、站台及换乘设施推进到 DIAMOR 西侧。
- **2026-12-18** [`7b7fba5`](https://github.com/TzeHimSung/jr-eki-h5/commit/7b7fba5d9f71d70e7631e0e73ce6bc4109682245)（[实拍阶段改动](#实拍阶段改动)）：回到 JR 大阪站，按三张实拍校对中庭和环状线，减少普通行人与更新开销。
- **2026-12-18** [`58172d6`](https://github.com/TzeHimSung/jr-eki-h5/commit/58172d6fe2c599f3bfef6e31a2cc7ef19c511793)：重建西口至梅北检票内联络通道并接通西口/梅北两部换乘电梯（地图增至 202 目的地、10 部可乘电梯）。
- **2026-12-18** [`b569806`](https://github.com/TzeHimSung/jr-eki-h5/commit/b569806f95b169ffc79cbe2f5d5ef072c82338fe)（PR #1 / [`a37d6f0`](https://github.com/TzeHimSung/jr-eki-h5/commit/a37d6f05571b1b4cd805c7bf0d26f30f15bd4dbe)）：可变分辨率（默认 `auto` 封顶 2K + 手动 720p–4K）、精细/流畅效果、3 档人群 LOD、2×2 远景 LOD、32 位反向深度与共面退让。
- **2026-12-18** [`478134b`](https://github.com/TzeHimSung/jr-eki-h5/commit/478134b1c92cea56b6a2917f06d50631c1f53715) – [`92aa91c`](https://github.com/TzeHimSung/jr-eki-h5/commit/92aa91ccf28d1ebbd232cca7749670890a421ec1)：拆分为独立加载/渲染/设备多线程 Worker 管线，加入 PCF 稳定阴影、静态合批视锥剔除、首次行人淡出预热与异步着色器编译。
- **2026-12-19** [`68c2979`](https://github.com/TzeHimSung/jr-eki-h5/commit/68c2979b4ec07389996f6aad8939e3112d5d2fbd)（PR #2 / [`d730f97`](https://github.com/TzeHimSung/jr-eki-h5/commit/d730f97483d56d36a9a3a5acca309f831cd5652e)）：优化主角走跑逆解与路人步态纠偏，加入 `Space` 跳跃、净空检测与落地反馈。
- **2026-12-19** [`7bd420c`](https://github.com/TzeHimSung/jr-eki-h5/commit/7bd420cfdfd3307ecac9b1643ad42b3376d93df2)（PR #3 / [`93f54ad`](https://github.com/TzeHimSung/jr-eki-h5/commit/93f54adb1f67272596075ea1669ba8500a6f252e)）：站台发车屏离屏 Worker 队列、首帧 GPU 同步、快速矩阵遍历与 `--walk` 移动转身压测。
- **2026-12-19** [`e37f041`](https://github.com/TzeHimSung/jr-eki-h5/commit/e37f0417ecec57b3e1938e14f36f8ab4039d53b5)（PR #4 / [`e904817`](https://github.com/TzeHimSung/jr-eki-h5/commit/e9048173bd6b8f2ea6140a5131f5dfa4ec959850)）：铰接列车 GPU 实例化共享位姿池与 2 MiB 分条大贴图流式上传。
- **2026-12-19** [`c72edc6`](https://github.com/TzeHimSung/jr-eki-h5/commit/c72edc67cd3ef0d014874ced88b1b821dd2f3d69)、[`448c7d2`](https://github.com/TzeHimSung/jr-eki-h5/commit/448c7d2388b448e7ddc6e1c4b58b1019ba97ca7e)：双端预测镜头防穿模、Chromium 换帧追踪及退站画布/Worker 完整释放。
- **2026-12-19** [`8e5dbcb`](https://github.com/TzeHimSung/jr-eki-h5/commit/8e5dbcb5c082833edff79d4a5387576fab354610)（PR #5 / [`6d98a7a`](https://github.com/TzeHimSung/jr-eki-h5/commit/6d98a7ad6f286c8d9e3c8351fdcf024d93d5942a)）：统一标识引擎与全站/梅田全域路牌实景规范重建。
- **2026-12-19** [`1dc698a`](https://github.com/TzeHimSung/jr-eki-h5/commit/1dc698a4082c0e9930f806dd46fa42c7d822a352)（PR #6 / [`f78ce62`](https://github.com/TzeHimSung/jr-eki-h5/commit/f78ce6215a1d0bb2a9c42c908f73d0fe058c734f)）：新增 Unix/macOS `start.sh` 启动脚本与跨平台自动开浏览器。
- **2026-12-19** [`c9babbd`](https://github.com/TzeHimSung/jr-eki-h5/commit/c9babbdfc6f6fa21c3e1508b0160ae43aabfc037)（PR #7 / [`7b14c93`](https://github.com/TzeHimSung/jr-eki-h5/commit/7b14c938f96a7114c1f357a0eea4f13aba1219f9)）：JR 大阪站 1,354 班与阪急大阪梅田 798 班 2026-12-15 真实平日时刻表、14 种 JR 实车车型与全站发车屏单一真源联动。
- **2026-12-20** [`92394b7`](https://github.com/TzeHimSung/jr-eki-h5/commit/92394b7)：JR 与公共无障碍电梯扩至 26 部与 3F/梅北双扶梯、3–11 与 21–24 番站台细化、DIAMOR 东侧三街角/采光穹顶/Snow Fantasy、阪急封补/三番街北 B1&B2/积木博物馆/茶屋町、西梅田旗舰与地下街、全域冬季植物与圣诞灯饰、静态共面清零与 GPU 实例化裁剪。
- **2026-12-20** [`e28d4d0`](https://github.com/TzeHimSung/jr-eki-h5/commit/e28d4d0) – [`fade763`](https://github.com/TzeHimSung/jr-eki-h5/commit/fade763)（PR #11–#14）：商业与枢纽无障碍电梯扩至 41 部、`E` 实时发车表与 2D 地图路线预览、SSR 地面反射、北门大厦 3F 全线公共空中连廊与钟琴广场 2F→3F 室外步梯。
- **2026-12-20** [`b09d32c`](https://github.com/TzeHimSung/jr-eki-h5/commit/b09d32c)：全仓四层多站模块化架构重构（`src/core/runtime/`、`src/kit/`、`public/shared/` 与 `public/stations/<id>/` 隔离、东京/新宿空骨架与架构守门测试）。
- **2026-12-20** [`8f26536`](https://github.com/TzeHimSung/jr-eki-h5/commit/8f26536df412f248eabeed551d6fb967b4a4f151)（PR #15）：JR 大阪站站内全域细节补齐（1F/3F 多面商街与设施、43 部电梯 / 112 停层无障碍闭环、8 座站台 7 候车室/2 站台亭/16 贩卖机/3–10 排队带/3·21·24 特急 LED/梅北双面柱牌、LUCUA 1100 1F 双面展馆与大丸 B1/CROST 地下连廊，325 地名 / 351 机位）。
- **2026-12-21** [`17a24e1`](https://github.com/TzeHimSung/jr-eki-h5/commit/17a24e1115c5f5309804f65e478579e56d5fdf2e) – [`bc0c708`](https://github.com/TzeHimSung/jr-eki-h5/commit/bc0c708772c9193ee73e477c064fc1791df2e669)：新建并挂载独立私有实景素材子模块 `references/`（`TzeHimSung/jr-eki-references`，梅田 7 区 21 商业体 650 份图/纸/照），落地 `tools/refs.mjs` 与运行时隔离守门，确立“先查本地、再补搜线上”的开发规范并补齐项目文档说明，将双仓统一切换为 `MITNC-1.0` 许可证。
- **2026-12-23** [`3c312f6`](https://github.com/TzeHimSung/jr-eki-h5/commit/3c312f6)（PR #17）：北门大楼 LUCUA & LUCUA 1100 B1F 商业通道（西馆 4 大主力店 + Grand Front 北连廊；东馆 22 家实名穿行商街）与 B2F 美食层（西翼 LUCUA Food Hall & Kitchen & Market 15 店 + 中东/东翼 LUCUA バルチカ 26 店、4 组 B2↔B1 成对扶梯、中庭/御堂筋双电梯延伸至 B2）深度建设，同步向 `references/` 补归档 24 张 B1F/B2F 室内实景照（全站 333 地名 / 114 候梯点 / 206 梯道 / 361 机位 / 674 份素材）。
- **2026-12-23** [`2bb5d0f`](https://github.com/TzeHimSung/jr-eki-h5/commit/2bb5d0f)（PR #18）：阪急百货梅田本店 9F 祝祭广场（四层挑高 2026 圣诞集市「Tie the Magic」、8 m 镜球树与旋转木马、大阶梯、催场、丸福珈琲店/星巴克茶馆/À le Loïc 与艺廊剧场）及 10F うめだスーク 梅田集市 / HANKYU BEAUTY MAISON 俯瞰回廊深度建设，启用 `9F` 导航层（15→16 层）、延伸阪急百货电梯至 6 停层（`B2–2F/9F/10F`）并新增双组 9F↔10F 扶梯，同步向 `references/` 补归档 3 份 2026 官方地图与 20 张 9F/10F 室内实景照（全站 340 地名 / 16 层 / 116 候梯点 / 209 梯道 / 371 机位 / 697 份素材）。
- **2026-12-24** [`8a3a0d5`](https://github.com/TzeHimSung/jr-eki-h5/commit/8a3a0d5)（PR #19）：JR 大阪站站内精细化 Phase 1——全站 25 组电梯活显 LED 与 6 部 3F 连桥梯封顶、北楼中庭梯扩至 8 停层含 3F 与新南/东井道立面、新增第 44 部南门连络桥 2F↔3F 玻璃贯通梯；3F 连络桥口闸内铝条板吊顶/番线包柱/天蓝 ICOCA 精算与 AED/北侧第二座 `Heart-in`/南北连络桥双面吊牌/中空 `LUCUA 1100 3F` 与办公塔门廊/2026 南门玻璃格墙/藏蓝与鹅黄 3F 扶梯徽章；5F 时空广场 2026 乃村工艺社翻新（6 片草坪/雕塑座椅/雪松长椅/三层木栅银钟/`Bar del Sole` 15 m 南扩露台/直通 `z=62` 大丸 6F 联络口散步道），同步向 `references/` 补归档 1 份 3F 地图与 32 张 2024–2026 实景照（全站 344 地名 / 16 层 / 44 电梯 / 119 候梯点 / 209 梯道 / 386 机位 / 730 份素材）。
- **2026-12-24** [`7da2748`](https://github.com/TzeHimSung/jr-eki-h5/commit/7da2748)（PR #20）：JR 大阪站站内精细化 Phase 2——拆除 5 处旧实心体，实装步入式 1F 中央服务核心（`TiS`/`Travel Service Center OSAKA`/`みどりの窓口` 7 席/红楣 `Crosta 大阪`）、东西/南北可穿行 1F 中央商业厅 / `Entrée Marché`（清零误置 `マネケン`/`エキマルスイーツ`）、1F 中央白肋拱顶与东侧 7 m 通路、中央闸内 `駅スタンプ` 与设施；重构 50 单元可穿行 1F `Eki Marché 大阪`（`エキマルひろば`、`With Green`、双通道 `BIO-RAL`、西南角 `G01 エキドンキ`）与全 8 通道 IC 专用 `Eki Marché 大阪口` 磨砂门廊；翻新 1F 樱桥口闸内大厅（`エキマルスイーツ 大阪店` 归位、6 根发光斜翼 ICOCA 柱、暖亮站务室与发车屏），同步向 `references/` 补归档 1 份 1F 地图与 29 张 2024–2026 实景照（全站 352 地名 / 16 层 / 44 电梯 / 119 候梯点 / 209 梯道 / 399 机位 / 760 份素材）。
- **2026-12-24** [`94c627e`](https://github.com/TzeHimSung/jr-eki-h5/commit/94c627e)（PR #21）：JR 大阪站站内精细化 Phase 3——拆除最后 2 处旧实心体（错置 `umest` 与旧 `crost`），实装 B1 樱桥 CROST 15 店商街 / 壁挂 AED / `#67–#69` 扶梯 / `24.6 m` 大丸 B1 中央南直连通道 / 樱桥地下街 `42.45 m` 展墙与 7 吊旗；将 `EKIMARCHÉ UMEST` 8 店（`101–103` 与 `201–205` 含严格未入闸东南角 `201` 7-Eleven）迁驻 JR 西口并还原荒木飞吕彦 `THE FOUNTAIN BOY`、西口闸内大理石洗手间核 `87–89` / 10 柱导视与四桥筋高架过街；改建 2025 步入式 `麺家 大阪店` 与御堂筋南口 `マネケン`，补齐南口 3 联活显 LED / Big Sheet / `水の時計` 深青铜铭牌 / 历代展廊、3F #7 & B1 #5 2026 脸部识别闸道、2F 中庭洒水柱 / LUCUA 1100 西入口、第 45 部南门全景公共电梯 `U`（`B1/1F/2F`）、直达 `2F↔B1` 扶梯 `#62` 与 1F 北大厅密闭瓷板顶，同步向 `references/` 补归档 24 张 2024–2026 实景照（全站 368 地名 / 16 层 / 45 电梯 / 122 候梯点 / 213 梯道 / 418 机位 / 784 份素材）。
- **2026-12-24** [`9d441f2`](https://github.com/TzeHimSung/jr-eki-h5/commit/9d441f2)（PR #22）：JR 大阪站站内精细化 Phase 4——梅北地下 B1 未来车站全厅圆形声学灯盘与 14 m `JR WEST LABO` 水景互动巨幕 / `SEASONS` / `トイレDX` 感应洗手间 / `COLD+` / `SPACER` + `STATION WORK` / `21・22` 蓝光玻璃门廊、B2 21 番线全高可变 PSD 动态全彩顶带与 65" 竖屏 / `94–97` 全玻璃防烟门廊 / 16 根赤白斜线柱 / 22–23 番液压 `車止め` 车挡；B2 西口↔梅北联络通道 `AB`/`AC` 对向无障碍吊牌与 B1 `umekitaBank` 炭黑门廊；三处 M2 夹层全部 3 座检票内洗手间（Option A 无虚构北横廊）、精确 23 面 `大阪環状線集中シート23` B0 海报、翻新 `A-1 Bakery` 与 `QB HOUSE`、御堂筋 11 番线 M2 卡拉拉大理石与 2026 `敦賀のりかえ 北陸新幹線` 及御堂筋 9 号口白色背光门楣 + 14 面阶梯壁面海报，同步向 `references/` 补归档 1 份 M2F 店位图与 30 张 2023–2026 实景照（全站 375 地名 / 16 层 / 45 电梯 / 122 候梯点 / 213 梯道 / 437 机位 / 815 份素材）。
- **2026-12-24** [`ede565b`](https://github.com/TzeHimSung/jr-eki-h5/commit/ede565b)（PR #23）：JR 大阪站站内精细化 Phase 5（全五阶段最终收官）——启用 3/4 番 2026 昇降式绳门（全站绳门 `3, 4, 5, 8` 番），实装 1/2 番活跃开放式 `セブン-イレブン キヨスク 1番のりば` 并按实景转换 5/6·7/8 番为 `駅員詰所` 与 FR 排烟控制核心（零虚构亭、零站台吸烟室），全站配齐 6 座 `駅員詰所`、18 组 CURICO、34 组长椅、11 座官方壁挂 AED 与面向 `±X` 的 `+ AED` 侧牌、105 处紧急停靠单元、138 处顶部 ITV/出发反应标识/凸面安全镜、全 8 岛 1,499 块 `+Y` 法线横向盲道及 11/21/24 与 22/23 番 `直通快速 8両` 升级地贴；重建 11 番西挡风玻璃幕墙，补齐东西延伸段/6 座站外 FR 排烟立管/雨棚电缆桥架天沟雨水管/3F 连桥声学顶、全 15 股道 30 座实时联动三灯位信号机与道床设施、大屋顶 `x=±88` 山墙抗风桁架/高棚灯与南侧 14 根巨柱雨水管/防撞护笼，同步向 `references/` 补归档 12 张 2020–2026 实景照（全站 374 地名 / 16 层 / 45 电梯 / 122 候梯点 / 213 梯道 / 448 机位 / 827 份素材 / 1,124 项单测全通）。
- **2026-12-25** [`a71ab10`](https://github.com/TzeHimSung/jr-eki-h5/commit/a71ab10)（PR #24）：大阪站城（OSC）Phase 0 基础设施底座——全局 `levels`/`floorNames` 扩展至 **20 层**（`B2`–`19F`，新增 `6F y=22`、`8F y=29.5`、`13F y=51`、`19F y=76`）、新增 `southGateFloor(p)` 南门大楼楼栋本地层标、双列 `#floors.cols-2` 地图切层栏与超 8 停层 `#lift-buttons.cols-2` 电梯面板、新建 4K 共享渲染工具包 `oscSharedArt.ts`、共享 `'station-paving-osc-upper'` 着色器键（保持 118 程序）、Detour `maxNodes: 65535` 跨全站长距离寻路及 3F 南门花岗岩导览柱 2026-12-15 大丸/LUCUA SOUTH 分区更新（全站 374 地名 / 20 层 / 45 电梯 / 122 候梯点 / 213 梯道 / 448 机位 / 197 套件 1,131 项单测全通）。
- **2026-12-25** [`809715d`](https://github.com/TzeHimSung/jr-eki-h5/commit/809715d)（PR #25）：大阪站城（OSC）Phase 1——北门大楼 LUCUA & LUCUA 1100 `1F–6F` 全层室内商业体与垂直交通：中空双翼 `3F–6F` 外壳与 13 处 `3F`/`5F` 实穿出入口（`4F`/`6F` 保留中庭观景窗、无跨翼天桥）、御堂筋侧钟琴梯延至 8 停层 `B2–6F` + 新增 3 座室内翼梯（`lucua1100Umekita` / `lucua1100Atrium` / `lucuaEastAtrium`）、`LUCUA 1100` `1F→6F` 交叉扶梯核与 `2F–4F` 三层挑空 + `isetan Urban Market` / `@cosme OSAKA` / `isetan Closet` / `Pathfinder` / 东侧 `※改装中` 围挡 / `Disney Store` / `chano-ma` / `LUCUA OUTDOOR` / `mont-bell` / `OSHMAN'S` / `ABC-MART GRAND STAGE`、`LUCUA` 东馆东西双组 `2F→6F` 扶梯塔 + `BEAMS` / `TOMORROWLAND` / `RELAQUA` / `DIESEL` / `Afternoon Tea LOVE&TABLE` / `sanrio house` / `PLAZA`，同步向 `references/` 补归档 24 张 `1F–6F` 室内实景照（全站 406 地名 / 20 层 / 48 电梯 / 142 候梯点 / 226 梯道 / 462 机位 / 851 份素材 / 198 套件 1,136 项单测全通）。
- **2026-12-25** [`9289484`](https://github.com/TzeHimSung/jr-eki-h5/commit/9289484)（PR #26）：大阪站城（OSC）Phase 2——北门大楼 LUCUA & LUCUA 1100 `7F–9F` → `10F` 上部室内商业层与 `6.0 m` 挑空 `9F` 旗舰贯通（北门大楼 `B2F–11F` 全面收官）：中空双翼 `7F–9F` 外壳与 `7F` 跨翼连廊双入口直连（`8F`/`9F` 严禁跨桥）、4 座垂直电梯全部延伸至 `10F`（含 12 停层 `B2–10F` 钟琴梯 + `10F` 东馆梯厅）、12 组 `6F→10F` 成对扶梯直通 `10F` LUCUA DINING；`LUCUA 1100` `7F` `bills`/`KEYUCA`、`8F` `isetan Men's Style`/`SANWA COFFEE WORKS`、`6.0 m` `9F` **梅田 蔦屋書店** 椭圆书墙 + `Starbucks` + 霓虹 `SHARE LOUNGE` + `Camera Kitamura Apple ASP` + `LE GARAGE`；`LUCUA` 东馆 `7F` `URBAN RESEARCH`/`WIRED CAFE`、`8F` 2024 **`無印良品 MUJI`** / **`どんぐり共和国`（吉卜力）** + `キキの看板`、`6.0 m` `9F` **梅田ロフト（LUCUA Osaka LOFT）** + `Starbucks` + `baseyard tokyo` + `LUCUA HALL`，同步向 `references/` 补归档 22 张 `7F–9F` 室内实景照（全站 430 地名 / 20 层 / 48 电梯 / 158 候梯点 / 238 梯道 / 477 机位 / 873 份素材 / 199 套件 1,141 项单测全通，`14F` 天空农园维持 18:18 闭园）。
- **2026-12-25** [`c10fd5a`](https://github.com/TzeHimSung/jr-eki-h5/commit/c10fd5a)（PR #28）：大阪站城（OSC）Phase 3——南门大楼大丸梅田店 `B2F–3F` 室内全层、CROST 地下四连口、JR `3F` 南北连络桥双入口与 3 座室内垂直电梯：镂空南门大楼 `B2F–3F` 外壳与南扩翼，开启 JR `3F` 南北连络桥西/东双自动玻璃门入口及 `B1F` CROST 中央南通道 4 处大丸公共直连门廊（`0` 过闸），新增 3 座大丸室内电梯（`daimaruEastLift` `B2–3F`、`daimaruSouthExtLift` `B1–3F` 贯通轿厢 `-Z/+Z/+Z/-Z` 且禁停 `B2F`、`daimaruShuttle34Lift` `2F–3F`）与 9 组 `B2F↔3F` 成对扶梯；实装 2026 年 12 月新开 `B2F ヤマダストアー`、`B1F ごちそうパラダイス` 东西全厅、`1F` `ROLEX` / `OMEGA`（完整保留大阪格兰维亚大酒店 `1F` 西前厅）、`2F` 美妆主廊与西南角景观 `STARBUCKS` 及 `3F` `PRADA` / `GUCCI` / `STAR JEWELRY` / `ROYAL ASSCHER` / `Tax-Free`，同步向 `references/` 补归档 23 份大丸 `B2F–3F` 官方图与实景照（全站 449 地名 / 20 层 / 51 电梯 / 169 候梯点 / 247 梯道 / 491 机位 / 896 份素材 / 200 套件 1,146 项单测全通）。
- **2026-12-25** [`f9c1cfe`](https://github.com/TzeHimSung/jr-eki-h5/commit/f9c1cfe)（PR #29）：大阪站城（OSC）Phase 4——南门大楼大丸梅田店 `6F–8F` 室内全层、`5F` 时空广场 ↔ `6F` `5.90 m` 平层直通玻璃门廊、东南弧形落地玻璃全景展望廊与写实 `4F/5F 改装中` 围挡过道井道（大丸梅田店 `B2F–8F` 100% 收官）：中空 `6F–8F` 外壳与西南咖啡凹室、开启 SE 弧角全景幕墙（齐平 `k===3` 梁缝零遮挡）、打通 5F 时空广场 ↔ 6F `5.90 m` 门廊（`5F→6F` 层标自动切换、公共 `0` 过闸）；延伸 `#7–10`（`B2F–8F`）与 `#31–33`（`B1F–8F`，`6F–8F` 朝 `-Z` 开门）跳停 `4F/5F` 至 `8F` 并实装 9 组 `3F→8F` 成对扶梯（`3F→6F` 全包裹 `4F・5F 改装中` 围挡井道）；实装 `6F` `EXPO 2025` / `TOP TOY` / 女装 / 西南 `HARBS`、`7F` 东北 `アートギャラリーウメダ` / `mofusand` / 手袋童装婴儿室 / 西南 `CACAO SAMPAKA`、`8F` 浅橡木高尔夫男装馆 / 西南圆拱 `コーヒーサロン 蘭館` 与 SE 弧形玻璃御堂筋全景展望廊，同步向 `references/` 补归档 18 张 2025–2026 室内与改装实景照（大阪全站 459 地名 / 20 层 / 51 电梯 / 175 候梯点 / 256 梯道 / 502 机位 / 914 份素材 / 202 套件 1,163 项单测全通）。
- **2026-12-25** [`78c4c98`](https://github.com/TzeHimSung/jr-eki-h5/commit/78c4c98)（PR #30）：选站页升级为互动式日本列岛夜间铁路控制地图（Night Rail Command，保持 Layer 0 零 Three.js/WASM 依赖）。
- **2026-12-25** [`14817e4`](https://github.com/TzeHimSung/jr-eki-h5/commit/14817e4)（PR #31）：大阪站城（OSC）Phase 5——南门大楼 `LUCUA SOUTH` `10F–13F`（`LUCUA キャラクターズワールド`）全层角色世界、`9F 改装中` 围挡过道井道与既有 `14F–16F`（`sunLayout.ts`）垂直对接 100% 收官：镂空 `10F–13F` 外壳与 SE 弧角全景幕墙（齐平 `k=4..8` 窗间板于 `10F–14F` 梁缝零悬空梁），延伸 `#7–10`（`B2F–14F` 13 停层）与 `#31–33`（`B1F–16F` 14 停层、`10F–16F` 朝 `-Z` 开门）跳过 `4F/5F/9F` 并实装 14 组 `8F→14F` 成对扶梯（`8F→10F` 包裹双语 `9F 改装中` 围挡井道、`13F→14F` 东/南双塔无感接入 `14F` 餐饮层）；还原 `10F` `JOJO`/`IGGY`/`namco`/`GUNDAM HEAD LAB`/万代群、`11F` `ちいかわ`/`サンリオ`/`TAMASHII NATIONS`/`EVANGELION`/`ナガノマーケット`、`12F` `JUMP SHOP`/`PUPPET SUNSUN`/`NARUMIYA`/`STAR WARS`/`LEGO`/`ULTRAMAN`/`刀剣乱舞`、`13F` `Nintendo OSAKA`/`Pokémon Center OSAKA`/`ONE PIECE`/`CAPCOM`/`Harry Potter Mahoudokoro`/`POP MART` + 远西 `SQUARE ENIX NEXUS "2026.12.23 OPEN"` 黑曜石预热围挡及 `10F–12F` 官方 `"coming soon"` 围挡，同步向 `references/` 补归档 27 份 `10F–13F` 官方图与实景照（大阪全站 476 地名 / 20 层 / 51 电梯 / 187 候梯点 / 270 梯道 / 518 机位 / 941 份素材 / 204 套件 1,171 项单测全通）。
- **2026-12-25** [`6957a9c`](https://github.com/TzeHimSung/jr-eki-h5/commit/6957a9c)（PR #32）：大阪站城（OSC）Phase 6（最终章，OSC Phase 0–6 全部收官）——大阪格兰维亚大酒店（Hotel Granvia Osaka）`1F` 完整大堂（`CAFE & DINING IGNITE`、`ティーラウンジ` 樱桃木藻井与 `SEIKO` 六城钟、礼宾台与皇家紫纹章包柱）、第 52 部公共电梯 `granviaExpressLift`（`No. A–E` `1F ↔ 19F` 直通梯与实乘 Car `C` 轿厢）及 `19F` 空中大堂（`y=76`、`6.0 m` 挑高、南北无遮挡全景幕墙俯瞰 JR 大屋顶/梅北与御堂筋、水都大阪波纹前台与浪速锡器透光展柜、衣帽间、全景长椅、自助精算机、问询岛台、装饰性 `5+3` 客室梯厅与封闭 `20F` 宴会大阶梯、肋拱天窗 `ラウンジ リバーヘッド` 与全部 6 家标志性餐厅/酒吧：`大阪 浮橋` / `しずく`、`バー サンドバンク`、`フレンチ フルーヴ`、`スカイダイニング アブ`、`鉄板焼 季流`），同步向 `references/` 补归档 22 份格兰维亚 `1F & 19F` 官方图、手册 PDF 与实景照（大阪全站 484 地名 / 20 层 / 52 电梯 / 189 候梯点 / 270 梯道 / 530 机位 / 963 份素材 / 205 套件 1,175 项单测全通）。
- **2026-12-26** [`136f339`](https://github.com/TzeHimSung/jr-eki-h5/commit/136f339)（PR #33）：梅田直连商圈 Phase 0——落地 Layer 1 站无关 `NavZone` 多边形位掩码烘焙与查询过滤（大阪配置 13 处商业死胡同隔离区，将最坏跨梅田 Detour A* 节点由 `48,839` 降至 `40,355 < 45,000`），实装 `kitteFloor(p)` 楼栋本地层标与 `umeda-capacity-guardrails.test.mjs`（`<= 560` 精选地名护栏）。
- **2026-12-26** [`7f1d086`](https://github.com/TzeHimSung/jr-eki-h5/commit/7f1d086)（PR #34）：梅田直连商圈 Phase 1——INOGATE 大阪 `6F` 空中大堂（`UMEKITA SCOPE`、`TSUTAYA BOOKSTORE & STARBUCKS`、`SHARE LOUNGE`、露天 `6F スカイガーデン`、`5F→6F ESCAホール`）、`4fbf020a` 抬升至 `38.2 m` 与 7F–8F 肋纹塔冠、及第 53 部公共电梯 `inogateOfficeShuttleLift`（`EV3–EV6` `1F↔2F↔6F`），同步向 `references/` 补归档 33 份资料（全站 996 份素材 / 207 套件 1,182 项单测 / 15/15 4K 两轮审图全通）。
- **2026-12-26** [`b819f49`](https://github.com/TzeHimSung/jr-eki-h5/commit/b819f49)（PR #35）：梅田直连商圈 Phase 2——KITTE 大阪 `B1 うめよこ`（17 家实名横丁 + 发光灯环 + Daily Mall + 东南下沉庭院）、重建 `2F` 立体折纸朱红檐篷、`4F` 餐饮与 `AxCROSS`、`5F` 精致餐饮、`6F SkyシアターMBS`（40 级弧形白楼梯 + 7F 夹层 + 64 段 LED 环）与 `GiGO Arcade Café` / `STARBUCKS`，延伸 `kitteLift` 至 `B1–6F`（7 停层）并新增第 54 部 `kitteSunkenLift`（`B1–2F` 全景玻璃梯），同步向 `references/` 补归档 37 份资料（全站 499 地名 / 54 电梯 / 198 候梯点 / 555 机位 / 1,033 份素材 / 208 套件 1,191 项单测 / 15/15 4K 两轮审图全通）。
- **2026-12-26** [`b2758d1`](https://github.com/TzeHimSung/jr-eki-h5/commit/b2758d1)（PR #36）：梅田直连商圈 Phase 3——Grand Green 大阪三座 PLATEAU 抬升（`18 / 19.5 / 18.5 m`）、镂空南馆 Park Tower `1F–2F`（华尔道夫大阪 `1F` 入口前厅与 `2F` 办公大堂）、South `3F`（Gate Tower `S1 うめきた温泉 蓮` 公共前厅与露天蓝宝石无边泳池 + Park Tower `UMEKITA GRANDTABLES S2–S7` + `3F` V 桁架天桥）、North `3F JAM BASE`（`Blooming Kitchen` / `Blooming Camp` / `J6` 玻璃展亭与 1,214 m² 露天木栈道观园露台 / `JAM-STUDIO 301–308`）、延伸 `ggoLift`（`B1–3F`）与 `jamBaseLift`（`1F–3F`）并新增第 55 部 `ggoParkTowerLift`（西 1 `B1–3F`）、及梅北绿境 `2F/3F` 精修（保留 `107` 闭店卷帘门），同步向 `references/` 补归档 36 份资料（全站 511 地名 / 20 层 / 55 电梯 / 56 轿厢 / 204 候梯点 / 278 梯道 / 571 机位 / 1,069 份素材 / 209 套件 1,198 项单测 / 20/20 4K 两轮审图全通；PR #37 / [`e894cc8`](https://github.com/TzeHimSung/jr-eki-h5/commit/e894cc8) 同步文档与画廊）。
- **2026-12-26** [`89ac303`](https://github.com/TzeHimSung/jr-eki-h5/commit/89ac303)（PR #38）：Grand Front 大阪 Stage 0 + Phase 0——向 `references/ @ 2e00e5d` 补归档 91 份视觉审验高清资料（`grand-front-osaka` 121 份 / 45.13 MB，全库 1,160 份 / 471.65 MB），抬升 PLATEAU `947f6fc4 → 49.1 m` 与 `99632e72 → 82.0 m`，新增 `0x4000`/`0x8000` `navZones`、`grandFrontFloor(p)` 与 `gfoCoreLayout.ts`，拆除 `grandFront.ts` 假上层与 8 组假扶梯，全面取消 `places <= 560` 等人为数量上限与历史测试死锁。
- **2026-12-26** [`1a5e265`](https://github.com/TzeHimSung/jr-eki-h5/commit/1a5e265)（PR #39）：Grand Front 大阪 Phase 1——南馆 `B1`（无缝接 `Umekita Cellar`、2026-09-24 步入式 `りくろー陸カフェfika` 与 `KEYUCA` 旗舰等）与 `3F–6F`（43 m 白色 Y 型 Wishbone 中庭与 5F 连桥、`JINS`/`NOSE SHOP`/`THE NORTH FACE+`、步入式 `6F 紀伊國屋書店` 与西北暮色展望廊），延伸 `grandFrontSouthLift`（`B1–6F`）并新增 `gfoSouthEastLift`（`B1–6F`）与 `umekitaCellarLift`（`B1–1F`）（211 套件 1,210 单测 / 20/20 4K 两轮审图全通）。
- **2026-12-26** [`fa7b4e2`](https://github.com/TzeHimSung/jr-eki-h5/commit/fa7b4e2)（PR #40）：Grand Front 大阪 Phase 2——南馆 `7F–8F うめきたダイニング`（`RUBIN`/`LA BODEGA`/`白雲台`/`銀平`/`JOE'S SHANGHAI`/`村かみ` 等）封顶 Wishbone 中庭、`9F` 100% 露天 `南館テラスガーデン` / 步入式 `THE COSMOPOLITAN` / Tower A 9F 办公大堂，南馆双核双梯全延至 10 停 `B1–9F`（南馆 `B1–9F` 100% 收官；212 套件 1,216 单测 / 15/15 4K 两轮审图全通）。
- **2026-12-26** [`d53d4a4`](https://github.com/TzeHimSung/jr-eki-h5/commit/d53d4a4)（PR #41）：Grand Front 大阪 Phase 3——与南馆 B1 地下物理隔离 `12.88 m` 的北馆 `B1`（1,074 m² `ナレッジキャピタル イベントラボ`、`世界のビール博物館` 等）与北馆 `3F–5F`（真实可步行知识广场 `2F↔5F` 交叉扶梯、`無印良品 3F–4F + Café&Meal MUJI`、`4F ナレッジシアター`、`5F HDC大阪`/`島村楽器`/朱红饰边），延伸 `grandFrontNorthLift`（`B1–5F`）并新增 `gfoNorthWestLift`（`B1–5F`）（213 套件 1,220 单测 / 19/19 4K 两轮审图全通）。
- **2026-12-26** [`5a29746`](https://github.com/TzeHimSung/jr-eki-h5/commit/5a29746)（PR #42）：Grand Front 大阪 Phase 4——北馆 `6F UMEKITA FLOOR`（三大社交区 + `近畿大学水産研究所` + `お好み焼 清十郎` + 余下 12 摊位）、`7F–8F` 可视非步入中庭幕墙、`9F` 100% 露天 `北館テラスガーデン`（四根圆鼓柱齐平封顶于露台之下）与 Tower B 9F 办公大堂，延伸 `grandFrontNorthLift` 为实景跳停 8 停层 `B1–6F, 9F`、延伸 `gfoNorthWestLift` 至 `B1–6F`（北馆 `B1–9F` 100% 收官；214 套件 1,226 单测 / 15/15 4K 两轮审图全通）。
- **2026-12-26** [`184122a`](https://github.com/TzeHimSung/jr-eki-h5/commit/184122a)（PR #43，[本轮改动](#本轮改动)）：Grand Front 大阪 Phase 5（最终章）——大阪洲际酒店 `1F` 到达大堂（`Water & Light` 弧形玻璃屏墙 + 步入式 `STRESSED`）、`2F` 穿梭梯廊、`20F` 空中大堂（`y = 76`，`floorLabel === '20F'` 区分格兰维亚 `19F`，三环椭圆藻井、四面暮色全景幕墙、非公开 `21F–32F` 客房厅、`3-60` / `NOKA Roast & Grill` / `Pierre` / `adee`）与第 6 组 Grand Front 公共电梯 `interContinentalLift`（`1F, 2F ↔ 20F`）（全站 **596 地名 / 20 层 / 59 电梯 / 60 轿厢 / 240 候梯点 / 291 梯道 / 638 机位 / 5,332 行人 / 1,160 份素材 / 215 套件 1,230 项单测 / 14/14 4K 两轮审图全通**）。

---

## 实拍阶段改动

**2026-12-17 历史检查点（[`7b7fba5`](https://github.com/TzeHimSung/jr-eki-h5/commit/7b7fba5d9f71d70e7631e0e73ce6bc4109682245)）**：[从中庭走到环状线](../README.md#从中庭到大阪环状线)。该次以三张现场照片为依据，完成北侧中庭和环状线的第一轮近景校对。原照片不随项目发布；[画廊](#实机画面)只收录模型实机画面。

| 部位 | 对照实拍的调整 |
| --- | --- |
| [北侧中庭](reference/station.md#中庭广场与光時計) | 重新取景，区分电梯格栅、东西两翼的窗后陈列和竖向遮板、光時計背板、5F 椭圆开口、7F 连桥底面及高处横向吊顶。2F 牌面对应实际出发梯带；3F 反向导视引到两侧而不是正前方护栏。 |
| 时空广场 | 金钟底座增加按模拟时间点亮的金色灯串。中庭双屏使用同一张原创冬季节目图集，不复制现场临时舞台或商业广告。 |
| [大阪环状线](reference/rail.md#环状线一二番站台) | 按正反面区分福岛、天满；重做独立吊杆、暖白站名灯箱、双联发车标、绿面钟、顶棚双筒灯和广播音箱。柱面箭头根据实际梯口推导，门边标贴留在固定箱体。 |
| 客流与镜头 | 通道普通行人由 3,561 人减至 1,545 人，站台队列、员工、会合点和扶梯乘客保留。[行人更新专项](rendering-review.md#行人更新专项)分开报告模拟成本。抬头时减少上行自动仰角，避免在御堂筋夹层突然收近。 |

**仍需校对**：立柱间距、光色、屏幕安装尺寸和远处楼层的室内陈设为近似值；不同机位需继续核对。1、2 番站台不能作为其他番线的通用模板。

## 实拍阶段验证

本阶段以 [76aa7a6](https://github.com/TzeHimSung/jr-eki-h5/commit/76aa7a6b8af735cfaaca82be33e12250ff7b6ec8) 为起点（历史记录，早于西口换乘及 2026-12-18/19 后续迭代）。原有布局未增加目的地、闸机或跨层连接。重新运行 `npm run bake` 后，两份导航网格和派生 JSON 内容无变化。

| 项目 | JR 大阪站实拍校对（历史实测） |
| --- | --- |
| 测试与构建 | 880 项 Node 测试全部通过，失败、跳过和取消均为 0。TypeScript 检查与 Vite 生产构建通过。 |
| 导航与通行 | 199 个起终点、39,402 条有向路线、4,514,224 个行走子步、28 条电梯换层边。全图抽查 197 段坡梯、22,070 个实体边界和 917,697 个可见几何包围体。无失败、断层或几何阻挡。 |
| 镜头 | 将开场仰角纳入各站点和梯段后，6,369 个固定视角和 50,164 个行进视角合计 56,533 个，无受阻、命中或漏跑。额外回放御堂筋夹层竖屏上行，复查低吊牌前的镜头收近。 |
| 连续实走 | Chrome 从选站页进入，用中文、日文、英文依次搜索连络桥口、1 番站台、2 番站台，再经连络桥口返回中庭，退出重进。用键盘持续移动和切换走跑，脚本按路线调转视角，不用传送代替实走。五段各显示到达，进出闸次数依次为 0、1、0、1、0。 |
| 定点复查 | 10 个新增机位与 3 个原机位通过巡检。另在 4:3 机位校对照片，检查站名灯箱和发车标的反面，在 16:9、竖屏和超宽屏检查实际画布像素。 |
| 浏览器 | 该阶段生产包通过 `npm run check`。Chrome 和 Edge 均完成 4K 像素、地图、走跑、肩后视角、三类电梯、失败恢复及 5 次进退场景检查，第 5 次退出后保留场景、活动 Worker 和画布均为 0。见[逐机位结果](rendering-review.md#逐机位结果)。 |

## 梅田阶段基线

**历史检查点：2026-12-17，[`8fb5dab`](https://github.com/TzeHimSung/jr-eki-h5/commit/8fb5dab1b673252555be0a633449cfaac1042dbc)**。相对 [b946fa0](https://github.com/TzeHimSung/jr-eki-h5/commit/b946fa0604fda3a0631baa651f4ec0adec9f8192) 净增 49 个目的地、28 段步梯及扶梯通道、7 部可乘电梯。参照日为 2026-12-15，开场时间为大阪当地 18:18。

**外围商圈建设仍停在 DIAMOR 圆形广场西侧。** 已接通阪神方向、圆形广场、西侧店铺、D-31 和休闲街北端，修正了 D-33 背侧墙角、员工门和把手的碰撞。可按[地下街路线](walkthrough.md#从阪神站逛到圆形广场)复走：从公共前厅向西上 D-31 能到 U3 乘车处，回到南侧岔路可看[快闪店橱窗](umeda-progress/diamor-and.jpg)。

| 范围 | `8fb5dab` 历史检查点状态 |
| --- | --- |
| 目的地 | 198 个地图目的地，另有开场点（后于 `58172d6` 增至 202 个）。公共网与全站网分开，8 处 JR 检票口 |
| 图层 | 15 个导航层：B2、B1、1F、M2、2F、3F、4F、5F、7F、10F、11F、14F、15F、16F、17F。图层不表示各建筑都能逐层到达 |
| 楼梯与扶梯 | 197 段步梯及扶梯通道，其中 102 段为固定楼梯、64 组带中央步梯、25 组为独立双扶梯、6 条为单向侧带 |
| 电梯 | 当时 8 部可乘电梯：JR 站台 6 部、南楼餐厅直达梯、HERBIS 的 6-71 公共电梯（后于 `58172d6` 增至 10 部） |

## 梅田阶段改动

该轮（`8fb5dab`）覆盖大阪站御堂筋口与连络桥口、15 条番线、南北站口、友都八喜与 LINKS、HERBIS 巴士总站、丸大楼工地周边和部分 DIAMOR 通道。具体位置依据见[实景校对记录](osaka-reference.md)（其中列车编组、发车牌与全域路牌已于 2026-12-19 PR #5、PR #7 进一步升级）。

| 区域 | 已完成（`8fb5dab`） | 校对边界 |
| --- | --- | --- |
| 御堂筋口 | 1F 闸内六处柜台，闸外 East Court 七处店面和 8、9 号地铁出入口。DELI CAFE 两层共 145 席，可穿过感应门，从店内楼梯上楼。 | 大厅按运营方分层图与照片布置，座位分配、货架与商品是模拟。 |
| 连络桥口与 11 番 | 三处 Heart-in、iicot、站台便当柜和 22 席的 DELI CAFE Express。从窗前可以俯视 8、9 番线的模拟列车交会。 | 不模拟消费和乘车。 |
| 列车（历史初版） | 当时建 15 组共 128 节车厢，240 台弧形空调、单臂或交叉式受电弓、备用弓、端部天线；修正两条轨道上「はるか」的车号、门位和京都方向（后于 PR #7 扩展为 14 车型 43 编组）。 | 车体、设备尺寸并非实车测绘。 |
| 八座站台 | 露空段、斜玻璃板、拱形膜顶、西端新上屋、并排灯管及 56 根新增支柱。高架用交错接触线，环状线双组；地下的低净空吊具、混凝土墩与低墙沿曲线转弯。 | 覆盖率与结构分界按照片近似。 |
| 发车及候车 | 3 至 10 番双面合并显示，11 番另有指定席指示，22 和 23 番互相提示对面班次。348 个门位配地贴（后于 PR #7 切换至真实平日时刻表）。 | 实体发车牌按实景用日、英两种文字轮换；班次使用模拟时钟，不作乘车依据。 |
| 南北两端 | 南口补 217 英寸 Grand Vision、铁路桥梁、过街信号和到阪急的楼梯。北端把挡住步道的整楼改为悬挑店面，重排书店、寄存柜、钟琴广场梯组与 3A 口。可沿高架下从 10、11 乘车点走到 G、D 下车点。 | 公交站号按 2026 年换位处理。屏幕轮播为自制内容。 |
| 御堂筋口内换乘 | 修正 3 至 10 番的八组共 20 条扶梯，5 至 8 番西排有 24 面墙贴。环状线与 11 番各有独立的中二层，东南端增设 QB HOUSE。 | JR 图上的梯号只供定位，不印在实体指示牌上。运行方向和灯色等按晚高峰模拟。 |
| 电梯 | 六部站台电梯、13 个候梯点；选层、同侧回转、异侧出轿、关门后隔离镜头均可用。换乘路径经过中层寄存柜和店面，导航到电梯须抵达能呼梯的一侧才会结束。 | 停靠关系以站图为准，井道尺寸、材质和行程时间为近似。楼层统一标高，不作无障碍出行保证。 |
| 友都八喜与 LINKS | 友都八喜旧馆和新塔分开表现，A 连桥尽头从入口改为横屏与左右指示。重做 C 连廊两层 39 面柱屏和店面。地下连接 4、5 号口、餐饮横丁和带 11 米屏的挑空。[查看 5 号口](umeda-progress/metro-five.jpg) | 仅还原有参照的部分商场空间；5 号口玻璃井道仅作外观。 |
| HERBIS | 三座巴士站牌、机场巴士售票机、高速巴士窗口、候车室和 1 号站前的关西机场巴士。6-71 口步梯通街面，贯通式电梯还可去办公楼外的露台。移除停运的 UMEGLE 站牌。 | 花园大道、总站街面、露台分别是楼内 B2、B1、1F。地图按连续标高，轿厢和到达提示按楼内称呼。不模拟售票或乘车，办公室内部不开放。 |
| 大阪丸大楼 | 重做灰白围挡、折叠门、履带吊及工地设备；保留希尔顿东侧 U3 乘车处，配伊丹机场巴士、时刻表、护栏、售票人员和候车队列。从 D-31 沿现场侧的人行道寻路约 57 米。 | 施工阶段参照 2026 年末，机位、车辆停靠与作业情况并非当天实时记录。 |
| DIAMOR 休闲街 | 恢复 D-33、D-39，按测绘线修正 D-41 下端。D-33 有四跨连拱雨棚；D-39 和 D-41 两座楼梯相向，在两间店之间共用支廊。休闲街重排 7 个店面和一排 9 根圆柱。 | 按连续坡度模拟梯段，D-33 的推门始终打开。支廊尺寸与店内货品近似。 |
| 阪神至圆形广场 | 补齐 D-23、D-24、D-27 楼梯及街面雨棚，修正北通道灯箱、地砖、绿带和盲道。依次布置三井住友银行 ATM、CHARLES & KEITH、le.coeur blanc 与有两个入口的 NEW ERA。 | 帽店可进，384 顶帽子为场景陈列数，并非门店库存。 |
| 圆形广场 | 按场地图与广告位资料将中心改为六根圆柱，地面保留八朵拼花。补环形木椅、托花铜像、内凹灯带、石材拼边和各向导视。 | 六根柱与八朵花并不一一对应。座椅、灯具尺寸和石纹按照片估计。 |
| GODIVA 咖啡店 | 以 130.86 平方米和 44 席为依据，布置 12 个单人席、16 张双人桌、甜点柜、吧台及开放厨房。移除穿过丸大楼重建地的 83 米地下捷径，D-27 和 D-31 分别从店北、店南的公共通道抵达。 | 桌椅分布、斜墙形状和电源位置为推定。不能通过店内或工地直穿到希尔顿。 |
| 西侧支路 | 可进入 CocoLe，绕行四人餐桌与圆形展台，查看拱柜中的杯碟。斜墙外接寄存柜和带水纹顶棚的服务区，休闲街北端还原 12 月 8 至 27 日的小皮夹快闪橱窗。 | 服务区止于无障碍洗手间与婴儿室等入口，员工门关闭。寄存柜、收银台和快闪店不提供交易。 |

## 梅田阶段验证

| 检查 | `8fb5dab` 历史实测结果 |
| --- | --- |
| `npm run bake`、`npm run build` | 已重建公共区与全站导航网格，分别为 57,516 和 63,834 个三角形。TypeScript 检查与 Vite 生产构建通过。 |
| `npm test` | 863 项测试全部通过，无失败、跳过或取消。 |
| `npm run routes` | 199 个起终点、39,402 条有向路线、4,514,224 个行走子步和 28 条电梯换层边。失败、断层和可见几何阻挡均为 0。 |
| `npm run grid` | 15 层、197 段坡梯、22,070 个实体边界、915,844 个可见几何包围体。三高度检查未发现阻挡。 |
| `npm run sightlines` | 4,777 个固定视角与 37,623 个行进视角，合计 42,400 个。受阻、命中、漏跑均为 0。 |
| `npm run check` | Chrome、Edge 均通过。验证 390 × 844、1920 × 1080、3440 × 1440、3840 × 2160 四种窗口的实际画布像素和界面布局，检查单按 Shift、导航、肩后镜头、三类电梯和加载失败恢复。各进出 5 次，最后均无残留场景、Worker 或画布。 |
| 推荐路线 | 按推荐顺序在新导航网格上重放 31 段路线，逐段校验进出闸次数。从阪神到西侧服务区、快闪店和休闲街的 7 段全程位于公共区 B1。 |
| Chrome 站内实走 | 试乘御堂筋口 20 条直达扶梯和六部站台电梯全部 16 种乘坐方向；从 1F 乘到 M2，步行至下一部电梯，再到环状线站台。另走查商店、站台、高架下、A/B 连桥、连廊和地铁入口，核对列车进出与发车牌语言、时刻变化。 |
| 西梅田实走 | 从 JR 西口至 HERBIS，试乘 6-71 电梯全部 6 种方向，检查手机地图定位及轿厢出入口。往返圆形广场和 U3 乘车处，走查工地两侧的过街点与四个出口，逐段确认三座东侧楼梯上下行、休闲街和 D-39/D-41 支廊的画面与落点。 |
| DIAMOR 实走 | 从阪神一侧进圆形广场，双向走 D-23、D-24 和 D-27。经地下公共通道进出 NEW ERA、GODIVA、CocoLe，绕过柜台、座椅及展桌，再走到西侧前厅、快闪店和 D-31。最后重拍西支路 9 个机位。 |

**范围限制**：自动化验证只覆盖上述采样和模拟路径。步行检查人物能否通过，镜头检查相机到人物肩部之间是否有不透明物。后者包含静态建筑和按位置开合的门，不等于逐像素可见性检查，也不包含行人、列车和所有动态时刻。4K 模式下并非所有机位都能稳定达到 60 FPS，见[逐机位帧率和帧时间](rendering-review.md#逐机位结果)。

<details>
<summary>更早归档：镜头、八处检票口、LUCUA 与 M2（78c059c）</summary>

| 区域 | 已落地 | 校对边界 |
| --- | --- | --- |
| 镜头 | [相机空间索引](../src/core/cameraIndex.ts)和[实体检测](../src/core/cameraClip.ts)在物理碰撞后再检查吊顶、窗框、灯箱、升降绳和门扇。收近时不改视角，离开障碍后平滑恢复。修正了樱桥、御堂筋、西口楼梯和 Time Out Market 的局部净空。 | 保留狭窄位置的近距第一人称模式。无建筑遮挡不等于角色在每帧都可见。 |
| 行人 | 把人群裁剪移到镜头定位之后。挡在相机与主角之间的行人逐渐隐去，邻带仍可见；共用衣料不被改色。LUCUA 双向扶梯的同组 508 帧回放里，人体穿过肩部视线由 85 帧降至 0。 | 这是定点回放，不是全城各时段客流的模拟验收。 |
| 八处 JR 检票口 | 分开进站和出站牌面，补足 IC 与纸票通道、取票机、分线发车屏、站钟、盲道、柱脚、吊顶及铺地图案。西口增加四种桥梁图案灯柱，梅北地下口增加分片灯盘。 | 每口保留八条可玩通道，不等同现场设备台数；检票设备仅有模型动画。 |
| 商业通道 | 按 2026 年位置图校对六处共 93 面屏，另设御堂筋口 42 面。LUCUA 东馆一楼有九家店、十三段展示面，两端扶梯可往返二楼。UNITED ARROWS 两段橱窗间可通往北侧巴士站。 | 屏幕与商品为原创表现，不是实拍广告。新店头不可穿过柜台。 |
| 钟琴广场 | 钟塔移到测绘点，原位置偏离约 41 米。增加斜置木座、13 口钟、四面时钟、风向标、座椅和花箱；打通与阪急、友都八喜及 LUCUA 的连接。茶饮店按 133.22 平方米、34 席重排。 | 门厅电梯仅为外观。室内外座位分配、钟塔高度和铺地细节是近似值。 |
| M2 通道 | 地图可搜「樱桥口与中央口夹层」，新增检票内目的地，按运营方编号排列北侧 1、2、4、5 与南侧 7、6 号柜位；保留目录中没有店名的 3 号位置。两端指向不同检票口。 | 不与御堂筋一侧的两处夹层相通。 |

**`78c059c` 历史验收摘要（非本轮数据）**：`npm run build` 通过；`npm test` 489 项通过；`npm run routes` 150 起终点 / 22,350 路线 / 3,968,255 子步 0 异常；`npm run grid` 15 层 / 169 坡梯 / 836,266 可见包围体 0 阻挡；`npm run sightlines` 36,691 视角 0 遮挡；Chrome & Edge `npm run check` 与 M2 实走均通过。

</details>

<details>
<summary>更早归档：首批开放的基础内容（1ca7bbc – 1de2af4）</summary>

| 范围 | 保留至今的基础能力（最新规格见文首现状总览） |
| --- | --- |
| 控制与语言 | 单按 `Shift` 切换步行与奔跑（后于 PR #2 增补 `Space` 跳跃）；选站页与暂停菜单可切换中英文，地名支持中英日搜索。原版为固定 4K 极致，现已于 PR #1 升级为默认 `auto`（最高 2K）+ 可选 720p/1080p/2K/4K 及精细/流畅效果。 |
| 地理与街道 | 引入大阪市 PLATEAU 2025 建筑外观、内环和道路面，结合 2026-12-13 的关西 OSM 步道、过街点、车道和站台。细化立面、施工围挡、天桥、照明、公交及出租车站。运行所需资源随项目提供。 |
| 大阪站 | 8 处 JR 检票口、8 座站台岛、15 条番线（1–11、21–24）。公共路线与检票内路线分别烘焙。 |
| 北门大厦 | 5F 时空广场绕过椭圆挑空，经 7F 连廊到 10F 和之庭与 37 家餐厅门面，再到 11F 风之广场、服务区、影院大厅。18:18 不开放已闭园的天空农园。 |
| 南门大厦 | 东北侧 11、12 号直达电梯仅停 1F、14F、16F。近门按 `E` 选层，有实体轿厢、镜面、开关门、层显和到站提示。14F、16F 分别设置 11、17 家餐厅；15F 有扭蛋店、失物中心，15–17F 露台有太阳时钟、木平台与种植座台。 |
| 梅田商圈 | 连接梅北公园、Grand Green、Grand Front、Green Place、LINKS、友都八喜、INOGATE、バルチカ03、KITTE、阪急大阪梅田、茶屋町、HEP 及蓝天大厦地面公共区。按测绘轮廓收回阪急站楼东南角，避免侵入 JR 列车空间。 |
| 地下与店内 | 校正 M16、T20、Y11、HS01、JR-H44 换乘入口、Whity、泉之广场、DIAMOR、阪急三番街等。阪急百货 B1、B2 分层设置食品柜台和扶梯。六处重点内景包括 Apple、无印良品、茶饮店、纪伊国屋书店、THE CORNER 和阪神 Snack Park。 |
| 交通与运行 | 增补通勤者、行李、员工、道路车辆、环境声与脚步声。修复扶梯离手后停在出口时的导航丢失；修复暂停时电梯声音未停、到站首帧提示过时，以及退出后旧控件仍引用场景的问题。 |

</details>

**边界**：这是基于公开资料的艺术重建，不是实测导航或实时交通产品。站台可候车，不能登车；影院只开放大厅，摩天轮和观景塔不提供乘坐或登顶。店名、时刻表和业态有资料依据，室内尺寸、商品、陈设、轿厢材质、列车加减速与客流均为模拟近似。
