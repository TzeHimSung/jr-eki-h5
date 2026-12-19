# 大阪站与梅田漫游进度

[文档目录](README.md) · [现状总览](#分区与系统现状) · [接手顺序](#接手顺序) · [本轮改动](#本轮改动) · [本轮验证](#本轮验证) · [复现](#复现) · [实机画面](#实机画面) · [历次交付](#历次交付)

**当前检查点：2026-12-19（主干基线 [`c9babbd`](https://github.com/TzeHimSung/jr-eki-h5/commit/c9babbdfc6f6fa21c3e1508b0160ae43aabfc037) / PR #7 合入后，全面代码盘点同步）。** 实景参照日仍为 **2026-12-15（周二平日ダイヤ）**，开场为大阪当地 **18:18 JST**；当前仅开放**大阪站与梅田商圈**，选站页中的新宿站、东京站保持未开放（`enabled: false`）。近期已完成渲染多线程与性能管线升级、走跑跳跃与步态优化、全域路牌实景规范重建、跨平台启动脚本及 JR/阪急全天真实发车时刻表与 3D 实车联动；下一优先级仍为 **JR 大阪站无障碍直梯补全与其余番线实拍精校**，外围商圈尚停留在 DIAMOR 圆形广场西侧，未新开扩建区。

| 维度 | 当前代码核验基线（`c9babbd`） |
| --- | --- |
| 入口与跨平台启动 | 选站首包 `index-*.js` 为 `12.18 kB`（不预引入 Three.js 或车站资产），支持 Windows ([Start.cmd](../Start.cmd)) 与 macOS/Linux ([start.sh](../start.sh)) 本地离线启动及跨平台自动打开浏览器 ([launch.mjs](../tools/launch.mjs))。 |
| 空间与步行网 | **202 个可搜目的地**（含开场点共 203 寻路端点，中/英/日搜索）、**15 个导航层**（`B2`–`17F`；HERBIS 电梯与 HUD 按楼内 B2/B1/1F 独立显示）、1,192 个步行区（烘焙为 669 组楼板面，全站网 63,857 三角形 / 公共网 57,516 三角形）、**8 处 JR 检票口**、**197 段坡梯通道**（102 步梯 + 64 混编 + 25 双扶梯 + 6 单向侧带，合计 **184 条扶梯带**）、**10 部可乘电梯**（11 台轿厢、23 个候梯点）。 |
| 铁路与真实时刻表 | **8 座站台岛、15 条番线**（高架 1–11、梅北地下 21–24；4 条半高屏蔽门 + 2 条升降绳 + 1 条全高屏蔽门 + 8 条无屏蔽门含 24 番京都端施工导槽）；**1,354 班** JR 大阪站 + **798 班**阪急大阪梅田 3 线完整 24 小时平日时刻；**14 种** JR 西日本主力车型、**43 组**番线编组变体（首帧预建 15 组、其余按需惰性构建）与 GPU 实例化共享位姿池。 |
| 全域标识与媒体 | [统一标识引擎](../src/stations/osaka/signage/index.ts)（27 套运营商配色主题、9 条 JR 线色、22 枚运营商标徽、20 类 JIS 矢量象形、5 类实体灯箱/吊牌/立牌）；全站 123 面 JR 竖屏媒体、2 面 175 吋 O-Vision、217 吋 Grand Vision、水之时计（268 喷嘴）、6 座模拟站钟与 15 番线异步发车 LED 屏。 |
| 客流、动作与控制 | 全图 **2,481 名行人**（1,545 通道步行 + 365 候车/会合 + 203 员工 + 368 扶梯乘客），3 档 GPU 简化网格 + 8×9 剪影图集 LOD；主角按实际位移驱动走跑与脚步声，支持单按 `Shift` 切换走跑、`Space` 原地及移动起跳与落地反馈、修正路人步态内八；中英双语切换。 |
| 渲染与多线程管线 | 运行时默认 `auto` 分辨率（按物理像素含 DPR 封顶 **2560 × 1440 / 2K**），选站页与暂停菜单可持久化切换 `auto` / `720p` / `1080p` / `2K` / `4K`、画面效果（精细 `full` / 流畅 `fast`）与人群可见距离（55 / 100 / 150 m）；**4+1 多线程 Worker 架构**（主线程逻辑 + `loading` + `render` + `device` + `boards`）、反向 32 位浮点深度与共面退让、2×2 远景合并 LOD（460/420 m）、PCF 稳定阴影、静态合批视锥剔除、异步着色器编译、首帧 GPU 同步、2 MiB 分条大贴图流与 4 探针预测镜头防穿模。 |
| 测试与巡检覆盖 | **163 个** `*.test.mjs` 套件共 **972 项**单元/契约用例、**6 个**浏览器与电梯/镜头集成脚本（27 视点 + 14 机位 4K 测速 + 5 次进退零残留检查）、**212 个** [survey.mjs](../tools/survey.mjs) 机位，以及 `bake`、`routes`、`grid`、`sightlines`、`turn`、`coplanar`、`view` 等 17 个工具脚本。 |

## 本轮改动

**2026-12-19 真实发车时刻表与进站实车全面对齐已完成并验收（PR #7，[`c9babbd`](https://github.com/TzeHimSung/jr-eki-h5/commit/c9babbdfc6f6fa21c3e1508b0160ae43aabfc037)）。** 全部替换原有固定周期假发车数据，以模拟基准日 **2026-12-15（周二平日ダイヤ，18:18 JST 起）** 核对并录入 JR 大阪站全 15 番线（JR 西日本 2026 年 3 月 14 日修订时刻表，共 1,354 班次）及阪急大阪梅田站全 3 线路（阪急 2025 年 2 月 22 日平日修订时刻表，共 798 班次）完整 24 小时真实时刻表，实现站台发车屏、检票口大屏、乘车口屏、换乘屏与 3D 进离站实车的单一真源联动。

| 模块 | 真实时刻表与实车联动成果 |
| --- | --- |
| [统一真实时刻表](../src/stations/osaka/timetable.ts)与[调度引擎](../src/stations/osaka/rail.ts) | 收录 JR 大阪站 1–11、21–24 番全天 1,354 班次及阪急大阪梅田 1–9 号线 798 班次真实平日时刻，全番线零同分冲突、平滑跨午夜循环（含 `00:00`/`00:10` 末班与 `00:33` 寝台特急サンライズ瀬戸・出雲）。`trainState()` 区分 `nextTrip`（次发屏显）与 `activeTrip`（当前物理占用轨道的 3D 实车），避免离站中途切车。 |
| [3D 多车型编组](../src/stations/osaka/carriages.ts)、[车顶受电弓](../src/stations/osaka/railRoofs.ts)与[GPU 位姿池](../src/stations/osaka/railMotion.ts) | 新增覆盖 14 种 JR 西日本实车的涂装、车头、门序与受电弓/柴油动车配置（含 323 系、225-5000 系、221 系 6/8 节、321 系、225/223-2000 系、223-6000 系、287 系こうのとり / くろしお、289 系、683 系、281 系、无弓柴油动车 HOT7000 系 / キハ 189 系、285 系）及每番线动态方向幕；首帧仅建 15 组初始实车、其余车种按到站惰性构建，共享预热贴图与 GPU 位姿池。 |
| 全站发车屏联动 | 升级[站台发车队列](../src/stations/osaka/platformDepartures.ts)、[LED 绘制](../src/stations/osaka/platformPainter.ts)、[11 番乘车口屏](../src/stations/osaka/platformMarkers.ts)、[检票口 5 联大屏](../src/stations/osaka/jrWaymarks.ts)及[阪急发车屏](../src/stations/osaka/hankyuTerminal.ts)，逐车次展示真实车名号数（如 18:18 21 番くろしお 23 号、18:24 11 番こうのとり 22 号、18:42 サンダーバード 43 号）、准确乘车位置（`○1～8`、`△1～8`、`△1～12`、`↑3～10`、`白△1～8`/`3～8`）、仅上行湖西线（8–11 番）显示「湖西経由」及阪急官方种别色（準特急红 / 急行·通勤急行橙 / 快速蓝 / 準急绿 / 普通深灰）。 |

<details>
<summary>2026-12-18 至 2026-12-19 同期合入的架构、标识、动作与启动交付（PR #1 – PR #6）</summary>

| 阶段 / PR | 核心提交 | 实装内容与涉及模块 |
| --- | --- | --- |
| **PR #6 跨平台启动** | [`f78ce62`](https://github.com/TzeHimSung/jr-eki-h5/commit/f78ce6215a1d0bb2a9c42c908f73d0fe058c734f) / [`1dc698a`](https://github.com/TzeHimSung/jr-eki-h5/commit/1dc698a4082c0e9930f806dd46fa42c7d822a352) | 新增 POSIX Shell 启动脚本 [start.sh](../start.sh)（兼容 macOS/Linux，按需构建 `dist/`）；[launch.mjs](../tools/launch.mjs) 自动打开浏览器适配 `explorer.exe` / `open` / `xdg-open`。 |
| **PR #5 全域标识实景规范重建** | [`6d98a7a`](https://github.com/TzeHimSung/jr-eki-h5/commit/6d98a7ad6f286c8d9e3c8351fdcf024d93d5942a) / [`8e5dbcb`](https://github.com/TzeHimSung/jr-eki-h5/commit/8e5dbcb5c082833edff79d4a5387576fab354610) | 建立[统一标识引擎](../src/stations/osaka/signage/index.ts)（27 套运营商配色、JIS 矢量箭头/象形/标徽、按物理宽高比缓存贴图、5 类双面实体载体），全仓清零旧版 `art.ts` `hanging()`/`board()` 与 `#111e2a` 遗留色；重做 JR 全 15 番线站名灯箱、八口门楣与通道、OSC、五座换乘铁道站、地下街及周边商业体标识，修复背面镜像、浮空/单面背板、`新快速` 蓝字与 UV 拉伸；新增 [signage-engine.test.mjs](../tests/signage-engine.test.mjs) 与 [signage-audit.test.mjs](../tests/signage-audit.test.mjs)。 |
| **镜头预测与退场回收** | [`c72edc6`](https://github.com/TzeHimSung/jr-eki-h5/commit/c72edc67cd3ef0d014874ced88b1b821dd2f3d69)、[`448c7d2`](https://github.com/TzeHimSung/jr-eki-h5/commit/448c7d2388b448e7ddc6e1c4b58b1019ba97ca7e) | [boom.ts](../src/core/boom.ts) 在物理与可见几何双端加入最多 4 探针的肩部遮挡预测，平滑转身回缩；[frameTrace.mjs](../tools/frameTrace.mjs) 与 [turn.mjs](../tools/turn.mjs) 新增 `--trace` Chromium 换帧剖析；[canvas.ts](../src/core/canvas.ts) 优先 `willReadFrequently` 并在退站时释放所拥有的画布存储，[device.ts](../src/stations/osaka/device.ts) 等待所有中止回调后再回执关闭。 |
| **PR #4 列车 GPU 实例化与流式贴图** | [`e904817`](https://github.com/TzeHimSung/jr-eki-h5/commit/e9048173bd6b8f2ea6140a5131f5dfa4ec959850) / [`e37f041`](https://github.com/TzeHimSung/jr-eki-h5/commit/e37f0417ecec57b3e1938e14f36f8ab4039d53b5) | [railMotion.ts](../src/stations/osaka/railMotion.ts) 将铰接列车合批为 GPU 实例化（彩色/反射/阴影共享同一 `DataTexture` 位姿池并按车厢动态包围盒剔除）；[textureStream.ts](../src/stations/osaka/textureStream.ts) 对 ≥500,000 px 大画布贴图在空闲帧按 2 MiB 分条流式上传（48 MiB 预测预算，离场 32 m 回收，急转回退整张上传）。 |
| **PR #3 发车屏异步与帧稳定** | [`93f54ad`](https://github.com/TzeHimSung/jr-eki-h5/commit/93f54adb1f67272596075ea1669ba8500a6f252e) / [`7bd420c`](https://github.com/TzeHimSung/jr-eki-h5/commit/7bd420cfdfd3307ecac9b1643ad42b3376d93df2) | 拆出 [boards.worker.ts](../src/stations/osaka/boards.worker.ts)、[boardQueue.ts](../src/stations/osaka/boardQueue.ts) 与 [platformPainter.ts](../src/stations/osaka/platformPainter.ts)，站台发车屏离屏绘制、按距离优先且每帧限上传 1 面（带本地降级回退）；新增 [firstFrame.ts](../src/core/firstFrame.ts) 首帧 GPU 围栏同步与 [stationMatrices.ts](../src/core/stationMatrices.ts) 快速矩阵更新；扩展 [turn.mjs](../tools/turn.mjs) `--walk` 行走转身压测。 |
| **PR #2 主角走跑跳跃与路人步态** | [`d730f97`](https://github.com/TzeHimSung/jr-eki-h5/commit/d730f97483d56d36a9a3a5acca309f831cd5652e) / [`68c2979`](https://github.com/TzeHimSung/jr-eki-h5/commit/68c2979b4ec07389996f6aad8939e3112d5d2fbd) | 新增 [locomotion.ts](../src/core/locomotion.ts)（主角双骨骼逆解、独立双踝与实际位移同步步幅/脚步声）、[jump.ts](../src/core/jump.ts)（`Space` 原地与移动起跳、头顶净空检测、着地压缩与落地音效）、[playerPose.ts](../src/core/playerPose.ts)；改进 [human.ts](../src/core/human.ts) 路人步态、平稳换脚并修正内八；补齐 [jump.test.mjs](../tests/jump.test.mjs)、[locomotion.test.mjs](../tests/locomotion.test.mjs) 与 [pedestrian-gait.test.mjs](../tests/pedestrian-gait.test.mjs)。 |
| **多线程管线、阴影与着色器预热** | [`478134b`](https://github.com/TzeHimSung/jr-eki-h5/commit/478134b1c92cea56b6a2917f06d50631c1f53715)–[`92aa91c`](https://github.com/TzeHimSung/jr-eki-h5/commit/92aa91ccf28d1ebbd232cca7749670890a421ec1) | 拆分为主线程逻辑 + [loading.worker.ts](../src/stations/osaka/loading.worker.ts) + [render.worker.ts](../src/stations/osaka/render.worker.ts) + [device.worker.ts](../src/stations/osaka/device.worker.ts)（带独立帧快照队列 [frameQueue.ts](../src/core/frameQueue.ts)、[renderFrames.ts](../src/core/renderFrames.ts) 与主线程回退）；新增 [shadows.ts](../src/core/shadows.ts) 光源网格 PCF 过滤、[batchBounds.ts](../src/core/batchBounds.ts) 静态合批包围盒剔除、[shaderQueue.ts](../src/core/shaderQueue.ts) 异步着色器编译与首次行人淡出预热。 |
| **PR #1 渲染画质、LOD 与深度精度** | [`a37d6f0`](https://github.com/TzeHimSung/jr-eki-h5/commit/a37d6f05571b1b4cd805c7bf0d26f30f15bd4dbe) / [`b569806`](https://github.com/TzeHimSung/jr-eki-h5/commit/b569806f95b169ffc79cbe2f5d5ef072c82338fe) | 新增 [resolution.ts](../src/core/resolution.ts)（默认 `auto` 最高 2K，可选 720p/1080p/2K/4K、精细/流畅效果、55/100/150 m 人群距离并持久化）、[crowdLod.ts](../src/core/crowdLod.ts)（3 档人群简化与 8×9 GPU 剪影图集）、[skylineLod.ts](../src/stations/osaka/skylineLod.ts)（2×2 远景合并 460/420 m 迟滞）、[depth.ts](../src/core/depth.ts)（32 位浮点反向深度与反射近平面裁剪）、[faces.ts](../src/core/faces.ts)（共面盒体去重与内退）及静态共面审计工具 [coplanar.mjs](../tools/coplanar.mjs)。 |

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

[实景依据与近似边界](reference/station.md#西口至梅北的检票内换乘) · [布局与候梯点](../src/stations/osaka/westTransferLayout.ts) · [通道模型](../src/stations/osaka/westTransfer.ts) · [双向牌面](../src/stations/osaka/westTransferSigns.ts) · [选路](../src/core/route.ts)

| 项目 | `58172d6` 西口换乘实测（历史记录） |
| --- | --- |
| 测试与构建 | `npm test` 894 项全部通过，失败、跳过、取消均为 0。TypeScript 检查和 Vite 生产构建通过。 |
| 烘焙与寻路 | 全站网 63,857 个三角形，公共网 57,516 个。重烘焙后只有全站网和 B2 楼板轮廓变化，公共网内容未变。含开场点共 203 个起终点、41,006 条有向路线、4,560,038 个行走子步、32 条电梯换层边，无失败、断层或几何阻挡。 |
| 换乘抽查 | 高架 1 至 11 番与地下 21 至 24 番之间双向共 88 条路线都经过 B2 通道，不出闸、不调用电梯。另用寻路器从通道内重算到站台的 432 条路线和到大厅侧电梯的 336 条路线，均未越过票区，后者均选中正确的电梯。 |
| 通行与镜头 | 197 段梯道、22,083 个实体边界、918,277 个可见几何包围体，无阻挡。6,497 个固定视角与 50,164 个行进视角合计 56,661 个，无受阻、命中或漏跑。 |
| 定点与实走 | 新增 10 个机位连同 `transfer` 复查 6 张入画廊；Chrome 从选站页实走“乘两梯往返 1/2/21/24 番”及“不乘电梯直走 1→24 番再出梅北口”两趟连续行程，均无传送、进出闸次数准确。 |
| 浏览器 | Chrome 与 Edge 双端通过 `npm run check`，5 次进退后保留场景、活动 Worker 与画布数均为 0。见[西口通道双向跑动与帧时间](rendering-review.md#西口通道实走)。 |

</details>

## 本轮验证

以下为当前主干基线 `c9babbd`（PR #7 真实时刻表与实车联动合入后）的完整验收实测，其中全量单元测试已于本次全面盘点时在主干再次复跑确认：

| 项目 | 当前主干 `c9babbd` 实测结果 |
| --- | --- |
| 单元测试与契约审计 | `npm test` **972 / 972 项全部通过**（覆盖全部 163 个 `*.test.mjs` 文件，失败、跳过、取消均为 0），含 [timetable.test.mjs](../tests/timetable.test.mjs)、[rail-roofs.test.mjs](../tests/rail-roofs.test.mjs)、[signage-audit.test.mjs](../tests/signage-audit.test.mjs)、[signage-engine.test.mjs](../tests/signage-engine.test.mjs)、[jump.test.mjs](../tests/jump.test.mjs)、[locomotion.test.mjs](../tests/locomotion.test.mjs)、[pedestrian-gait.test.mjs](../tests/pedestrian-gait.test.mjs)、[frame-pipeline.test.mjs](../tests/frame-pipeline.test.mjs)、[board-queue.test.mjs](../tests/board-queue.test.mjs)、[train-instances.test.mjs](../tests/train-instances.test.mjs)、[texture-stream.test.mjs](../tests/texture-stream.test.mjs)、[camera-prediction.test.mjs](../tests/camera-prediction.test.mjs)、[resolution.test.mjs](../tests/resolution.test.mjs)、[crowd-lod.test.mjs](../tests/crowd-lod.test.mjs)、[skyline-lod.test.mjs](../tests/skyline-lod.test.mjs) 与 [depth.test.mjs](../tests/depth.test.mjs)。 |
| 构建与首包 | `npm run build`（`tsc --noEmit && vite build`）通过；选站首包 `index-*.js` 保持 `12.18 kB`（未引入 Three.js 或车站资源），`boards.worker-*.js` 为 `57.38 kB`。 |
| 寻路、行走与视线 | `npm run routes`（203 起终点、41,006 路线、4,560,038 子步、32 电梯边，0 失败 / 0 断层 / 0 阻挡）、`npm run grid`（15 标高层、197 梯段、889,003 可见包围体，0 阻挡）与 `npm run sightlines`（56,661 视线，0 受阻 / 0 命中 / 0 漏跑）全部通过。 |
| 浏览器双端回归 | 最新生产构建通过 `npm run check`（Chrome 与 Edge）：先验证默认 `auto`（1920 × 1080）、`fast`/`full` 画面效果、55/150 m 人群距离及 720p/1080p/2K/4K 切换与持久化，再于手动 `2160p`（4K `3840 × 2160`）完成 27 视点、4 种窗口比例约 829 万像素预算、14 机位 3.6 s 转头测速（设备线程提交统计 56.6–56.9 FPS，p95 18.4–18.7 ms，发车屏工作线程 0 丢弃）、肩视角、四套电梯（南楼直达 / JR 站台 / 西口梅北 / HERBIS）、失败重试及 5 次进退零残留（`workers: 0 / retained: 0 / canvases: 0`）。 |
| 4K 实机审图 | 通过 `npm run survey`（常规模式切至 `2160p` 4K）与近景核查：PR #5 阶段分 5 轮核验 40 个全域路牌关键机位；PR #7 阶段逐张复核 1–11 番高架站台、11 番指定席乘车口屏、梅北 21–24 番、中央口 5 联大屏及阪急大阪梅田 3 线发车屏与进站实车，并实机捕获且修复了下行列车误标 `via Kosei` 的问题。 |

## 分区与系统现状

按源码逐模块审计结果汇总各区域与子系统的当前状态（均以 2026-12-15 18:18 实景为基准）：

| 分区 / 子系统 | 已实装范围与核验规模 | 当前边界与已知缺口 |
| --- | --- | --- |
| **JR 大阪站主体与八口** | 8 处检票口（各 8 通道动态闸翼 + 售票/取票机 + 123 面竖屏媒体）、2F/3F 中庭与光時計/双 O-Vision、5F 时空广场（金银钟+12 月灯饰）、7F/10F/11F 北门公共层（37 家餐厅、和之庭、风之广场、影院大厅）、14F–17F 南门餐饮与太阳广场（28 家营业+3 围挡+扭蛋/失物中心+直达梯 11/12）、御堂筋东/西通道（East Court 7 店 + 双层 145 席 DELI CAFE + Grand Vision + 水之时计）、3 处独立 M2 夹层（樱桥—中央 6 店、环状线 QB HOUSE、11 番换乘）、御堂筋 6 部站台梯（K–P）与西口—梅北 B2 联络通道及 2 部换乘梯（AB/AC）。 | 1) 高架站台至西口/樱桥/中央/连络桥仅设步梯（无直梯/扶梯）；<br>2) 梅北 B1 至 21–24 番站台仅设 4 段步梯（`AC` 梯止于 B1，不达地下站台）；<br>3) 中庭 3 联观光梯、钟琴御堂筋侧 4 梯、南门本地梯与影院梯仅作外观；<br>4) 14F 天空农园 18:18 按实景闭园，影院 12 厅止于检票口；5F 时空广场花坛与 11F 风之广场草坪仍为夏绿。 |
| **铁路、时刻表与站台** | 8 座站台岛、15 条番线、实测曲线与上屋/双链形架线/地下刚性导电轨；[timetable.ts](../src/stations/osaka/timetable.ts) 1,354 班 JR + 798 班阪急真实平日时刻；14 种 JR 实车车型 / 43 组番线编组变体、GPU 实例化位姿池、每番线动态方向幕与异步 `boards.worker` 发车屏；348 门位候车地贴与 11 番指定席乘车口屏。 | 停站时长（32 s）与加减速曲线为统一模拟；24 番屏蔽门按 2026 年秋施工状态仅做京都端导槽；3–11 与 21–24 番的柱距、玻璃分界与照明仍待逐站台实拍精校。 |
| **北梅田（LUCUA / 梅北 / 蓝天大厦）** | LUCUA 东馆 1F（9 店 13 橱窗 + 2 组扶梯）、钟琴广场 2F（钟塔 13 口钟 + 星巴克茶饮内景 22+12 席）、Grand Front 南/北馆 1F–2F（41 店 + Apple 梅田 & 无印良品内景 + 梅北广场 SHIP 外观/跌水阶梯 + B1 15 店）、Grand Green 南/北馆 1F–2F & B1（67 店 + Time Out Market 46 桌 784 席 + S11/S23 未开业围挡）、梅北公园（灵感之道、3 片 SANAA 屋顶、瀑布后通道、342 棵冬季实测树、3 座玻璃馆外观）、南北住宅塔楼（北栋 46F 建成 / 南栋在建双塔吊）、Green Place 1F–3F（21 店 + 交通广场 6 大巴位）、梅田蓝天大厦地面中庭与中自然之森水池步道。 | 梅北广场 60×35 m 椭圆主场地为空场；Green Place 107 闭店铺未单独建卷帘门；蓝天大厦展望台/双塔大堂及 Grand Green 南馆 `parkTower` 不可入；**蓝天大厦·中自然之森（20 棵树与岩岸灌木）仍用旧版夏绿 `greenery()`**。 |
| **东与南梅田（LINKS / 阪急 / 阪神 / HEP）** | 友都八喜/LINKS B1–2F（47 租户 + 62 张 3D 电子展桌 + 好吃横丁 16 餐饮 + C 通道 39 面柱屏 + 11 m 巨幕等媒体 + A/B 连桥 + Respire 塔楼外观）；阪急大阪梅田 1F–3F（3 处检票口真实时刻屏 + BIGMAN + 电动步道 + 三番街南/北 1F 与南 B1 + Petit Champ + Whity 北街共 97 店 + 纪伊国屋 39 书架内景 + NU 茶屋町 1F 9 店）、阪急百货 1F–2F（45 专柜 + 16 中岛）与 B1（94 食品柜）/ B2（58 生鲜柜）、芝田原新阪急酒店拆除工地；阪神百货 1F–2F（45 店 + 14 中岛）与 B1（14 岛柜 + 阪神小吃公园 14 档口内景 + 双塔南栋外观）；HEP FIVE（52 舱摩天轮 + 1F 中庭可入）/ HEP NAVIO 1F 中庭。 | **阪急站楼仍有 5 处无视觉网格的隐形碰撞块**（1F 南馆西侧 `18×44 m`、2F 中央东侧 `11×70 m`、2F 中央中岛 `8×47 m`、2F 茶屋町口两侧）及 **1 处仅西面贴店的 1F 北馆中央岛**；三番街北 B1（Kiddy Land 等）与 B2 美食厅未建；茶屋町仅覆盖 NU 1F；东侧街边 2 座花坛岛（`district.ts`）仍为旧版夏绿。 |
| **西梅田、地下街与五座换乘站** | KITTE 大阪 B1–3F（25 具名店 + 1F THE CORNER 内景 + 旧邮局立面块与邮储 ATM）；INOGATE 1F–2F（844 片西口彩窗、WARP 12 屏与动效装置、201 猿田彦珈琲、风向之庭连桥）与バルチカ03 3F–5F（45 营业 + 2 围挡，含可步入 304 BLUE YARD 与 514 双环吧台）；HERBIS 巴士总站（3 站位、停靠 KIX 巴士、候车厅）与 6-71 公共贯通梯；丸大楼拆除施工围挡（3 履带吊、U3 伊丹巴士站与《花の二人》）；DIAMOR 7 处出入口、北通道（NEW ERA 384 顶帽 + SMBC ATM）、圆形广场（6 柱 8 花 + 铜像环椅）、西支路（GODIVA 44 席、CocoLe、西服务厅）及休闲街（6 店 + `DIAMOR and.` 快闪）；Whity 东街（26 店）、泉之广场（WATER TREE 光影树）、NOMOKA（10 店）；5 座换乘铁道站闸外（M16 / T20 / Y11 / HS01 含 B2 混合果汁 / JR-H44，共 18 组闸列 138 通道、32 根 64 面屏柱）。 | DIAMOR 圆形广场东侧 3 街角未建（Venchi / Pierre Hermé 仍在市场街 `shoppingLanes.ts`，Kokumin 缺失）；Market / Variety / Fashionable Street 仍为通用壳体，南侧采光廊未重建，Snow Fantasy 仅有 2D 柱贴；INOGATE 1F 北侧仍有 52.5 m 深灰实墙（`serviceRing`）与 `cores1[1..3]` 深色实块；Hilton、HERBIS 其余入口、Garden Avenue、站前 1–4 大楼 B1（16 家通用盒）及 KITTE 3F（4 处占位牌）仍为通用/占位形态。 |
| **核心引擎、标识与验证工具** | 统一标识引擎（0 旧牌遗留）、4+1 Worker 多线程帧管线、GPU 列车与 3 档人群 LOD、2×2 远景 LOD、32 位反向深度与共面退让、分条大贴图流、预测镜头防穿模、主角逆解走跑与跳跃、本地合成环境声与日语语音播报、双语 UI；163 单元套件（972 用例）、6 浏览器套件、212 `survey` 机位与 `turn` / `coplanar` / `frameTrace` 工具链。 | `docs/rendering-review.md` 仍停留在 2026-12-18 西口换乘/旧固定 4K 口径，尚未补充多线程/实例化/可变分辨率后的最新全机位基线；`docs/development.md` 尚未收录 `start.sh`、`coplanar.mjs` 与 `survey --baseline` 的默认分辨率差异。 |

## 接手顺序

**下次仍先做 JR 大阪站。** 大厅之间的两部换乘电梯（西口 `AB`、梅北 `AC`）和御堂筋侧 6 部站台电梯（`K–P`）已经可用，但高架站台至西口/樱桥/中央/连络桥的直梯、以及梅北 B1 大厅至地下 21–24 番站台的直梯和扶梯均未补齐（[layout.ts](../src/stations/osaka/layout.ts#L434-L442) 仍为普通步梯），尚不能把西端换乘当作端到端无障碍路线。下次先沿西端与梅北站图核对各站台梯口位置、开门侧和净空，再逐岛复查 3–11 与 21–24 番在照明、柱距、上屋分界与 24 番屏蔽门上的实景差异。

下面是从[梅田阶段计划](superpowers/plans/2026-12-15-umeda.md)延续并按 2026-12-19 代码审计更新的未完成事项（**待办是背景，不是开工授权**）：

### 外围商圈后续

- [ ] **圆形广场东侧三个街角。** 用 10 月测绘点、11 月店铺图和有日期的实景核对 Venchi、Pierre Hermé、Kokumin 的楼层、朝向和门面。现状审计确认：`PIERRE HERMÉ PARIS`（[shoppingLanes.ts](../src/stations/osaka/shoppingLanes.ts#L122)）与 `Venchi`（[shoppingLanes.ts](../src/stations/osaka/shoppingLanes.ts#L134)）仍位于通用市场街，`Kokumin` 在 DIAMOR 内缺失。补建时避免在市场街重复出现，并保留[六根立柱与八朵拼花](reference/west.md#圆形广场)、D-27 北侧通道和 D-31 南侧绕行。
- [ ] **地下街与季节活动。** 对照四条街入口，复核 Market（15 店）、Variety（8 店）、Fashionable Street（12 店）及去北新地、站前大楼的公共路线。北通道的错误玻璃顶已移除（[diamorNorth.ts](../src/stations/osaka/diamorNorth.ts)），但南侧 Fashionable Street 仍为通用 `diamorAisle()` 拱肋壳体、采光廊尚未按实景重建；2026 年 Snow Fantasy 目前仅作为圆形广场 4 根立柱上的 2D 贴纸（[diamorPlaza.ts](../src/stations/osaka/diamorPlaza.ts#L200-L203)），需核实场地与时段后再决定是否增设自制 3D 活动装置。

### 周边及专项验收

- [ ] **西侧步道。** 核对巴士站周边、Hilton Plaza 东/西馆（现为通用 `streetDoors()` + B1 素通道）、HERBIS 其余入口（现仅 ENT 北侧总站与 6-71 精细化）、原大阪中央邮局地块外周、Garden Avenue（现 0 店面）、站前第 1–4 大楼地下街（现每栋 4 家通用 `showroom()`）及 KITTE 3F（4 处 `KITTE OSAKA 3F` 占位牌）。代码审计确认 [inogateLayout.ts](../src/stations/osaka/inogateLayout.ts#L62-L77) 与 [inogate.ts](../src/stations/osaka/inogate.ts#L179-L217) 中 INOGATE 一楼北端约 52.5 m 深灰实墙（`serviceRing`）及 `cores1[1..3]` 深炭灰实心体仍未按实景外立面细化。
- [ ] **阪急与茶屋町。** 沿修正后的站楼南侧走查车站、百货通道、BIGMAN 和茶屋町。代码审计发现 [eastLayout.ts](../src/stations/osaka/eastLayout.ts#L232-L246) 存在 **5 处有碰撞体却无任何视觉网格的隐形块**（1F 南馆西侧 `18×44 m`、2F 中央大厅东侧 `11×70 m`、2F 中央中岛 `8×47 m`、2F 茶屋町口西/东两侧）及 **1 处东面与端头裸露的 1F 北馆中央岛**；另三番街北馆 B1（Kiddy Land 等）与 B2（UMEDA FOOD HALL）未建模、茶屋町仅覆盖 NU 1F 通道。空旷处先核实图纸或照片再补齐，不凭空添店。
- [ ] **冬季植被。** 梅北公园（[parkFlora.ts](../src/stations/osaka/parkFlora.ts) 342 棵实测冬树与冬草）、共享花箱（[planter.ts](../src/stations/osaka/planter.ts)）、南门 15–17F 太阳广场（[sunPatio.ts](../src/stations/osaka/sunPatio.ts)）与 10F 和之庭主体已完成冬季化；**剩余 4 处夏绿残留待切换**：梅田蓝天大厦·中自然之森瀑布庭园（[skyBuilding.ts](../src/stations/osaka/skyBuilding.ts#L488-L539) 20 棵树与岩岸灌木仍用旧 `greenery()`）、11F 风之广场夏绿草坪 `turf()` 与玫瑰钟藤叶（[roofGardens.ts](../src/stations/osaka/roofGardens.ts#L271-L296)）、东侧街边 2 座花坛岛（[district.ts](../src/stations/osaka/district.ts#L116-L139)）及 5F 时空广场座椅花坛（[station.ts](../src/stations/osaka/station.ts#L537-L561)），改造时保留步道、瀑布与塔楼开口。
- [ ] **客流。** 已落地 2,481 人规模、3 档 GPU 人群 LOD、55/100/150 m 距离档、路人步态纠偏与首次肩部淡出预热；仍需专项实走晚高峰队列、电梯及扶梯口，复查让行、店内座席占位与各分辨率下的近距可见性。
- [ ] **地图与语言。** 复核 15 层地图、202 个地点（含新增西端换乘与站台）的中英文标签、横竖屏布局、离线零外网请求和实际画布；重点检查楼梯或寄存柜旁是否优先显示邻店名。
- [ ] **性能与渲染基线刷新。** 多线程 Worker 管线、列车 GPU 实例化、分条贴图流、人群/远景 LOD、异步着色器编译、预测镜头及可变分辨率均已落地；仍需使用 [turn.mjs](../tools/turn.mjs)（`--walk` / `--trace` / `--stall`）与 `npm run check` 系统复测冷启动、热启动、长时跨区帧时间尖峰与显存峰值，评估被完全遮挡楼层的安全裁剪（保留连廊、梯段与列车可见部分），并将最新实测更新入[渲染评审](rendering-review.md)。
- [ ] **整体验收与文档口径同步。** 结合现有 212 个 [survey.mjs](../tools/survey.mjs) 机位完成至少 40 个固定机位和双向移动总检，复核选站背景图；按[验证矩阵](development.md#验证矩阵)完成全量回归，并同步更新[渲染评审](rendering-review.md)（设备线程计时口径与最新分辨率/阴影规则）、[开发指南](development.md)（补充 `start.sh`、`coplanar.mjs` 与 `survey --baseline` 默认分辨率差异）及[玩家首页](../README.md)（补充 macOS/Linux 启动说明）。
- [ ] **远期新站（未立项）。** [registry.ts](../src/stations/registry.ts) 中预留的新宿站、东京站目前为 `enabled: false` 占位，待大阪站与梅田收口后再行立项。

## 复现

使用 [Node.js 24 和生产构建](development.md#本地启动)。完整检查按[验证矩阵](development.md#验证矩阵)执行。先运行 `npm run build`。`survey.mjs` 现内置 **212 个机位**，常规模式会自动在选站页选择 `2160p` 4K（`--baseline` 保持默认 `auto`），每次调用都会改写 `.cache/survey/checkpoints.json`。

```sh
npm run survey -- west-transfer-stairs west-link west-link-back west-link-lift umekita-link umekita-link-lift umekita-descent west-descent west-link-1f west-link-aisle transfer
npm run survey -- jr-light jr-glass jr-oval jr-gold
npm run survey -- loop-osaka loop-temma loop-dial loop-dial-east loop-dial-back loop-exit-post
npm run survey -- diamor-north new-era diamor-lamp diamor-tile godiva-cafe
npm run survey -- cocole-godiva cocole cocole-table cocole-porcelain pikuraku diamor-services diamor-venice diamor-kiosk diamor-and
```

如需复测多线程转身帧率、换帧追踪或静态共面候选，可在 `npm run build` 后运行（详见[开发与验证](development.md#逻辑渲染和加载)）：

```sh
node tools/turn.mjs --walk
node tools/turn.mjs --trace
node --experimental-strip-types tools/coplanar.mjs --details
```

## 实机画面

下图为各阶段的浏览器实机截图（在 `2160p` 4K 预算下渲染并按巡检窗口尺寸保存，均非现场照片；部分前期截图标牌与发车时刻已于 2026-12-19 PR #5、PR #7 重建，最新画面可通过上方 `npm run survey` 复现）。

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
- **2026-12-19** [`c9babbd`](https://github.com/TzeHimSung/jr-eki-h5/commit/c9babbdfc6f6fa21c3e1508b0160ae43aabfc037)（PR #7 / [`7b14c93`](https://github.com/TzeHimSung/jr-eki-h5/commit/7b14c938f96a7114c1f357a0eea4f13aba1219f9)）：[本轮改动](#本轮改动)——JR 大阪站 1,354 班与阪急大阪梅田 798 班 2026-12-15 真实平日时刻表、14 种 JR 实车车型与全站发车屏单一真源联动。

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
