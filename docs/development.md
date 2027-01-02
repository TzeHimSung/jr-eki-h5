# 开发与验证

[文档目录](README.md) · [协作约定](../AGENTS.md) · [玩家操作](../README.md#操作) · [实景校对](osaka-reference.md) · [上次验收](umeda-progress.md#本轮验证)

已有模型、贴图、楼板和导航网格随仓库提供。普通开发、构建与运行只需要 Node.js 和 npm，不需要 Blender、Python、原始地理数据或实景素材子模块；若需开展新区域建模或实景精修，请按[实景素材子模块](#实景素材子模块)拉取并优先查阅本地资料库。所有命令在仓库根目录执行，脚本定义以 [package.json](../package.json) 为准。

## 本地启动

使用 Node.js 24（已用 24.14.0 验证）。首次安装或锁文件变化后运行 `npm ci`。测试脚本直接加载 TypeScript，不要用旧版 Node 替代。

| 目的 | 命令 | 读取内容 |
| --- | --- | --- |
| 边改边看 | `npm run dev` | 当前源码，打开 Vite 输出的网址 |
| 生产构建 | `npm run build` | 先 `tsc --noEmit`，再由 Vite 输出 `dist/`。不烘焙、不跑测试 |
| 检查生产包 | `npm run preview` | 已有 `dist/`，不会自动重建 |
| 本机离线运行 | `node tools/launch.mjs` | 仅需 Node、启动脚本和完整的 `dist/`。默认监听 127.0.0.1:4188，占用时自动换端口 |

[Start.cmd](../Start.cmd)（Windows）与 [start.sh](../start.sh)（macOS / Linux）仅在缺少 `dist/index.html` 时尝试安装缺失依赖并构建，随后启动本地离线服务并自动打开浏览器。拉取更新后若画面不变，先重建，再重新启动。部署时保留 [Vite 的相对路径](../vite.config.mjs) 和整个输出目录，通过 HTTP 提供服务。两份 `.nav` 是应用自己解压的 gzip 数据；不要让服务器把文件本身的压缩标成 HTTP 内容编码，导致浏览器提前解压。

## 代码入口

| 改什么 | 从哪里开始 | 检查什么 |
| --- | --- | --- |
| 选站、进入和返回 | [选站菜单](../src/menu/index.ts) → [main.ts](../src/main.ts) → [registry.ts](../src/stations/registry.ts) → [车站契约](../src/core/station.ts) → [大阪站入口](../src/stations/osaka/index.ts) → [game.ts](../src/core/game.ts) | 地图和列表共用站点预览。未开放站用 `enabled: false` 且不提供 `load`，仅能预览。开放站确认后按需导入，实现 `enter(visit)`。失败和返回都走 `abort`，用[生命周期工具](../src/core/lifecycle.ts)管理加载与释放 |
| 全国图与城市导览 | [交互](../src/menu/japanMap.ts)、[镜头](../src/menu/mapCamera.ts)、[分块加载](../src/menu/atlas.ts)、[底图生成](../tools/menu-maps.py) | [城市中心](../tools/menu-cities.json)和站点坐标分开维护。按[底图署名与复现命令](../public/CREDITS.txt)从本地日本快照生成 `public/shared/maps/atlas/*.bin` 与 `src/menu/cityGuides.ts`。图层共用北向投影，首屏、区域与近景按需加载；各块为 gzip JSON，部署时按原文件提供，勿设置 `Content-Encoding: gzip`。选站不加载站内场景或在线地图 |
| 店铺、广场、通道 | [floorplan.ts](../src/kit/floorplan.ts)、`src/stations/<id>/districts/` 与 `station/` 布局 → [layout.ts](../src/stations/osaka/layout.ts) 与 [world.ts](../src/stations/osaka/world.ts) | 为通道保留开口、净空和正确票区。复用 `src/kit/` 建站工具与已有局部坐标系。区域模型引用相同的布局数据，地点合入 `world.places` |
| 脚下与寻路 | [共享类型](../src/core/world.ts)、[Rapier 控制器](../src/core/controller.ts)、[Recast 导航](../src/core/route.ts)、[地图](../src/core/map.ts) | `walkY` 无法站立时返回 `undefined`，0 是有效街面。两端都在公共区时用公共网格；有一端在检票内才用全站网格。Detour `NavMeshQuery` 采用 uint16 上限 `maxNodes: 65535`（`65536` 会触发 `DT_INVALID_PARAM`） |
| 店内到达与座位 | [地点边界](../src/core/world.ts)、[座位与镜头](../src/core/seating.ts)、[桌椅布局](../src/stations/osaka/station/diningLayout.ts) | 顾客区排除柜后和子目的地；验证站位、落座、转身、起身、返回和逐座引导。自动门内的座位须约束坐姿镜头 | 对无明确范围的普通地点，除半径外还要用相同步行净空核验最后一段，不能隔着墙、柜背或检票边界报到。地图选中卡保留当前主图层名，楼内称呼不同则另列。
| 自动门与玻璃 | [入口装配](../src/stations/osaka/station/stationEntrances.ts)、[门扇](../src/stations/osaka/station/publicDoor.ts)、[大阪玻璃](../src/stations/osaka/station/glazing.ts) | 先查实景开口，再查正反射线及上亮、侧片、门袋。只有标记为 `userData.glazing` 的清玻璃参与斜视光带处理，反射不是另一遍场景渲染。纹理贴花和磨砂隔断保留自身材质。检查合批、双面绘制及离站回收 |
| 站务屏与互动展项 | [共享展项会话](../src/core/exhibit.ts)、[设备屏](../src/stations/osaka/station/serviceScreens.ts)、[LABO 交互](../src/stations/osaka/station/laboExhibit.ts) | 由单站提供可选展项与触发区，按访问绑定生命周期。完整选择和取景随帧发送，不单发可能被合并丢弃的指令。入场不改脚下坐标；退出恢复导航、走跑和原视角。按键、合影、转场和触屏见 [E2E](../tests/e2e/jr-lift.mjs) |
| 换层 | [梯段与扶梯车道](../src/core/world.ts)、[电梯](../src/core/lift.ts)、[全站电梯索引](../src/stations/osaka/lifts/index.ts)、[HERBIS 楼层映射](../src/stations/osaka/lifts/herbisLiftLayout.ts)、[南门大楼层标 `southGateFloor`](../src/stations/osaka/world.ts) | 扶梯按允许方向上带；电梯是独立乘坐过程。地图图层用 `floorIndex`（`>16` 层自动启用 `#floors.cols-2` 双列布局），楼内提示用 `floorLabel`（`herbisFloor ?? southGateFloor ?? floorNames`），电梯按钮看实际停层（`>8` 停层自动启用 `#lift-buttons.cols-2` + `#lift-choice.wide`），不能按高度拼接文案 |
| 渲染与视角 | [后处理](../src/core/film.ts)、[环境](../src/stations/osaka/station/environment.ts)、[OSC 共享渲染工具包](../src/stations/osaka/districts/oscSharedArt.ts)、[镜头索引](../src/core/cameraIndex.ts)、[镜头检测](../src/core/cameraClip.ts)、[行人遮挡](../src/core/crowdView.ts) | 把角色碰撞、建筑遮挡和人群遮挡分开查。注意高低楼板、悬牌、玻璃、滑门及扶梯上的镜头恢复；OSC 新增上层共用 `'station-paving-osc-upper'` 着色器缓存键，商业区看板与围挡统一经 `OscSignAtlas` / `oscFloorVisibility` / `oscRetailPbr` / `addOscHoarding` 管理并在 `resetArt()` 中彻底回收 |
| 铁路与导视 | [跨站时刻与运动](../src/kit/rail/motion.ts)、[跨站导视画布](../src/kit/signage/index.ts)、[大阪轨道几何](../src/stations/osaka/rail/railProfiles.ts)、[时序与编组](../src/stations/osaka/rail/rail.ts)、[列车](../src/stations/osaka/rail/trains.ts)、[发车板](../src/stations/osaka/rail/platformDepartures.ts) | 用同一组曲线、停靠点、车门和模拟时钟核对车身、屏蔽设施、候车线、发车显示及声音 |
| 地名与界面 | [清单](../src/stations/osaka/manifest.ts)、[地点词条](../src/stations/osaka/places.ts)、区域 `pin`、[词典入口](../src/i18n/index.ts)、[简中](../src/i18n/zh-CN.ts)、[英文](../src/i18n/en.ts) | UI 用 `t()` 或 `data-i18n`，两份词典键和参数一致。场景内用 `onLocaleChange` 订阅并传入 `visit.signal`。语言偏好键为 `jr-eki.locale`；切换不重置行程 |

### 多站目录规范

代码严格按四层单向依赖组织，由 [architecture.test.mjs](../tests/core/architecture.test.mjs) 与 [station-contract.test.mjs](../tests/core/station-contract.test.mjs) 持续守门：

- **`src/core/` 与 `src/core/runtime/`**：跨站核心引擎与 4+1 多线程运行时，不依赖 `src/kit/` 或任何具体车站。
- **`src/kit/`**：跨站建站工具箱（`floorplan.ts`、`edges.ts`、`city/`、`rail/`、`signage/`、`traffic/`、`workers/`），仅依赖 `src/core/`。
- **`src/stations/<id>/`**：单站标准蓝图（含 `manifest.ts`、`index.ts`、`layout.ts`、`places.ts`、`world.ts`、`scene.ts`、`runtime.ts`、`tools.ts`、`workers/device.worker.ts` 及 `station/`、`districts/`、`lifts/`、`rail/`、`city/`、`signage/`、`generated/`），各站互不交叉引用。`tokyo/` 与 `shinjuku/` 已提供通过类型检查的空骨架与说明文档。
- **`public/shared/` 与 `public/stations/<id>/`**：公共角色/街具/灌木 GLB 与 PBR KTX2 贴图放入 `public/shared/`；各站导航网格、街区轮廓、外观图集与背景图隔离在 `public/stations/<id>/`。
- **`references/`（独立私有 Git Submodule：`TzeHimSung/jr-eki-references`）**：按站点与商业综合体分门别类存放离线参考地图（`maps/`）、设计图纸（`drawings/`）与实景图（`photos/`），与 `src/`、`public/`、`dist/` 物理隔离。详见下文[实景素材子模块](#实景素材子模块)。
- **`tools/`**：所有校验与烘焙脚本通过 [stations.mjs](../tools/stations.mjs) 解析 `--station <id>`（默认 `osaka`），新站接入无需复制 CLI 脚本。

## 实景素材子模块

项目的离线实景参考资料统一存放在独立私有仓库 `TzeHimSung/jr-eki-references`，通过 Git Submodule 挂载到仓库根目录的 `references/`（当前已收录大阪梅田 7 大分区 / 21 个商业综合体与换乘单元共 1,533 份官方楼层图、建筑规范/设计图纸与实景照片 / 597.66 MB，其他站点分库存放）。

### 为什么拆分独立私有子模块

1. **主仓瘦身与运行时隔离**：数百 MB 的高分辨率图纸、PDF 与实景照片留在独立仓库，不拖慢主仓克隆、构建与测试；普通玩家与纯引擎/交互开发者无需拉取即可正常执行 `npm run dev`、`npm run build` 与 `npm test`。
2. **版权与合规边界**：商业体楼层图、建筑图纸和实景照片仅限离线建模观察，严禁纳入公开主仓源码、`public/` 或 `dist/`；[architecture.test.mjs](../tests/core/architecture.test.mjs) 会持续守门，禁止 `src/` 直接或间接引用 `references/`。

### 为什么新区域开发必须优先使用它

1. **统一实景基准，避免口径冲突**：各单元均以 `manifest.json`（含来源 URL、日期、尺寸/页数与 SHA-256）和 `README.md` 固化了 `2026-12-15` 前后的可靠底图，防止多人或多轮会话各自搜图导致楼层称呼、开口坐标、通道净宽和租户年代互相冲突。
2. **对抗外链失效与官网改版**：日本商场与交通运营方官网经常改版、下架往期楼层图或触发访问限制，离线归档能确保核心楼层图、断面/平面规范 PDF 和多角度实拍长期可复核。
3. **先知缺口，避免盲目重复搜图**：每个商业体的 `README.md` 都明确记录了已收集范围与待补缺口。开发时**必须先查阅本地 `references/`**，确认哪些楼层或立面已有高清依据、哪里真正缺图，再针对缺口去网上补充最新资料。
4. **沉淀团队增量资产**：后续上网补搜到的高价值官方图、图纸或带日期实拍应同步归档回 `references/`，让下一次精修与评审直接受益。

### 拉取、校验与提交顺序

- **首次拉取或更新**（需具备 `TzeHimSung/jr-eki-references` 协作者权限）：

```sh
git submodule update --init references
```

- **离线审计与刷新索引**（支持 `--station <id>`，默认 `osaka`）：

```sh
node tools/refs.mjs audit --station osaka
node tools/refs.mjs index --station osaka
```

- **归档新资料后的推送顺序**：修改或新增素材后，**先在 `references/` 目录内提交并推送到远端**，再回到主仓提交更新后的 `references` 子模块指针并推送，避免其他协作者拉取到远端不存在的悬空提交。

## 逻辑、渲染和加载

选站后，各站通过 [createCityStationRuntime](../src/kit/workers/runtime.ts) 复用 [核心运行时](../src/core/runtime/runtime.ts)（大阪站见 [runtime.ts](../src/stations/osaka/runtime.ts)）为本次进站创建 Worker 和消息通道。各线程的分工如下。

| 线程 | 工作 | 交接数据 |
| --- | --- | --- |
| [主线程](../src/core/game.ts) | 输入、模拟时钟、碰撞、角色与车辆逻辑、寻路、地图和声音 | 提交玩家、镜头、乘梯状态、指路箭头和附近行人的同一时刻快照 |
| [加载 Worker](../src/kit/workers/loading.worker.ts) | 并行读取本地资源，解压导航网格，解析城市数据并解码立面图集 | 导航和路网交给主线程，建筑轮廓交给渲染线程，模型、材质与位图交给设备线程。交付后退出 |
| [渲染 Worker](../src/kit/workers/render.worker.ts) | [城市几何](../src/kit/city/bake.ts)三角化、法线和合并远景，逐帧计算[角色骨骼姿态和实例矩阵](../src/core/frameData.ts) | 静态顶点缓冲区一次转移。动态姿态、实例与车辆数据每帧按值复制 |
| [设备 Worker](../src/core/runtime/device.ts) | 持有 OffscreenCanvas、Three.js 场景与 WebGL 上下文，调用站点 `DeviceHooks` 构建场景并更新动画，按实际可见几何收回镜头，裁剪并提交绘制 | 向渲染线程确认提交，向主线程返回帧号和统计。缺少画布转移能力时在页面执行同一设备代码 |

运行时另在顶层创建[信息屏 Worker](../src/stations/osaka/workers/boards.worker.ts)，通过 `MessageChannel` 直连设备线程，按模拟时刻绘制车次文字和点阵图案（退站时随 `render` / `loading` 一并由主线程终止，避免嵌套 Worker 关闭竞态）。入站初始画面和离线工具复用[同一套绘制逻辑](../src/stations/osaka/rail/platformPainter.ts)。行走期间，[更新队列](../src/core/runtime/boardQueue.ts) 优先处理附近站台，同一屏幕只保留最新请求，最多有一张位图在途。设备每帧最多提交一张队列中的屏幕更新，其余屏幕暂时沿用上次的图像。位图转移所有权，替换、过期和退出时关闭。无法创建 Worker 或绘制失效时，设备按相同的每帧上限本地绘制。

[御堂筋南口大屏](../src/stations/osaka/districts/east/grandVision.ts) 复用该队列，优先级低于站台发车屏。每次淡出的最后 2 秒，后台用[同一套原画](../src/stations/osaka/districts/east/grandVisionPainter.ts) 绘制下一张 1920 × 1080 海报，设备提前上传到备用纹理。按 180 秒节目表到点切换，随后释放上一张的 GPU 纹理。首次两次切换分别在模拟钟第 17 秒和第 36 秒。跳时、错过预载或位图未就绪时，立即在前台绘制正确画面，迟到的回复只允许写入备用纹理。离线调用仍只用一张画布。

主线程与渲染线程、渲染线程与设备线程各自使用一个[帧队列](../src/core/frameQueue.ts)。渲染线程准备好第 N 帧就向主线程发出 `prepared`，此时设备可以还在绘制第 N−1 帧。设备完成当前模式的最后一次图形提交后，直接向渲染线程发出 `submitted`。[渲染线程](../src/core/renderFrames.ts) 随即提交最新的完整快照。每段最多有一帧在处理，待处理状态只保留最新的一份。重复或过期的回执不能释放当前帧，像素读回请求随最新帧保留。

主线程只打包视距范围内的候选行人，每人 7 个浮点数。`postMessage` 只移交本帧有效范围的副本，主线程继续持有原缓冲区。渲染线程生成姿态和实例矩阵，每个记录 54 个浮点数，第一个记录属于玩家。渲染与设备线程之间最多轮换两块姿态缓冲区，设备提交后通过匹配帧号的回执归还所有权。等待期间渲染线程用另一块缓冲区更新最新帧。迟到或重复的回执不会替换可用缓冲区。主角的双踝和跳跃需要完整姿态，因此另随同一帧传递[离地高度、骨盆位置和 13 根骨骼的旋转](../src/core/playerPose.ts)，由设备直接应用。两段均随帧复制车辆、相机、指路箭头、乘梯和显示状态。静态城市网格只在初始化时转移，加载与释放消息独立于帧合并。暂停时仍能刷新设置。退出或加载失败时清理本次访问的线程、音频、图形资源和事件监听。

运行 `npm run build` 后执行 `node tools/turn.mjs`，用 Chrome 无头模式在 2560 × 1440 精细档下从进站点连续转两圈，每圈 180 次逻辑更新，每次转 2°。除各阶段耗时和提交间隔外，脚本还输出以下指标。

- `prepared` 和 `submitted` 分别是准备帧数和提交帧数。`preparedDuringDraw` 统计设备正在处理较早帧时，渲染线程完成的新帧数。
- `inputBytes` 和 `frameBytes` 仅统计行人或姿态数组及车辆数组的字节数。
- `inputToAckMs` 从采样转向输入计到主线程收到对应帧的设备提交回执。此值包含线程间消息延迟，未测显示器呈现时间。

执行 `node tools/turn.mjs --stall` 可在常规计时结束后让测试窗口的设备线程停顿 160 毫秒，检查渲染线程能否继续准备新帧、设备恢复后能否跳过积压的中间帧。

运行 `node tools/turn.mjs --walk` 复测边走边转。脚本从选站页进入大阪站，搜索连络桥口，沿实际导航路径从 2F 中庭走到 3F。镜头平均每秒扫过约 110°，用八方向移动键补偿视角。输出提交间隔和设备耗时的 P50、P95、P99、最大值、超过 50 和 100 毫秒的次数及发车屏统计。用相同浏览器重复测试，记录突发帧出现的位置和时间。应将提交间隔与设备自身处理时间分开看，前者还包含等待下一帧输入的时间。行走测试另记相邻提交之间的最大镜距回缩量、发生时间、超过 1 米的次数和跳过的帧号数。回缩时帧间隔可能正常，需分开排查镜头碰撞和绘制停顿。

运行 `node tools/turn.mjs --trace` 走同一路线并开启 Chromium 追踪。加上 `--fsr4k`（`node tools/turn.mjs --trace --fsr4k`）会固定 4K 精细档、150 米人群距离和 WebGPU FSR 1 质量档，并核对输出尺寸、反射探针和间接光。可用环境变量 `BROWSER=msedge` 切换到 Edge。仅测试脚本开启追踪，正式游玩没有这部分开销。[换帧统计](../tools/frameTrace.mjs) 从合成记录关联画布帧与缓冲区交换完成事件，排除重复画面和仅更新 HUD 的帧。输出新画面交换间隔的分位数、重复次数、超过 50 毫秒的时间点，以及是否同时观察到 D3D 纹理导入。对时间戳有序的新画面，另报浏览器收到画布到参与合成（`receiveToAggregateMs`）、参与合成到交换完成（`aggregateToSwapMs`）两段耗时。追踪模式还会逐条列出超过 50 毫秒的提交和换帧，两者都按步行开始后的结束时刻定位。这两段浏览器计时属于同一张画面，可能和前一张画面的处理重叠，不能直接从相邻交换间隔中扣除。在提供 DXGI 事件的 Windows 后端，`dxgiPresentMs` 单列完整的 Present 调用耗时，`slowPresents` 记录超过 50 毫秒的调用。它们也可能来自界面重绘，不与单个游戏帧强行配对。交换完成时间只能近似反映画面更新，无法测出显示器的呈现时刻。纹理导入事件取决于图形后端，时间重合也不能单独证明因果。请在相同分辨率和浏览器下多次对比。

用 `?test=1` 进入后，可从 `walk.threads.stats` 查看最近一帧的统计。需要检查真实绘图尺寸、镜头和像素时用 `await walk.inspect()`。它会触发测试帧和同步读回，计时期间请勿调用。

### 异步 Shader 编译与缓存

[设备线程](../src/core/runtime/device.ts) 为本次进站的 WebGL 上下文建立[编译队列](../src/core/shaderQueue.ts)。后处理确定后立即提交屏幕材质。站体、街区和城市网格每完成一批，队列收集新增绘制对象和换过材质的对象。相同材质和几何的带颜色实例合并提交，骨骼蒙皮、普通网格和不同顶点布局仍分别处理。建筑材质沿用实际光源、PCF 和线性 HDR 目标，FXAA 按最终画布编译。

支持 `KHR_parallel_shader_compile` 时，队列通过 [Three.js 的 compileAsync](https://threejs.org/docs/pages/WebGLRenderer#compileAsync) 提交各批任务，建模和加载继续进行。在预热视角首次用到这些程序之前统一等待，退出或上下文丢失时停止等待。缺少扩展时走同一批次的同步编译。预热时还会查询已链接程序的 uniform 和顶点属性，避免首次转向时等待驱动。正式游玩期间没有逐帧轮询。程序由 Three.js 在当前上下文内缓存，退出车站时随渲染器释放。浏览器和驱动能否复用跨会话缓存取决于运行环境。

`node tools/turn.mjs` 和测试会话的 `(await walk.inspect()).shaders` 提供以下指标。

- `parallel` 表示是否启用并行编译，`batches` 表示提交批数。每批可包含多种程序。
- `programs` 统计提交各批期间渲染器记录的程序数增量，`resident` 为检查时渲染器持有的程序总数。两者不能用于推算驱动缓存命中率。
- `submitMs` 是提交批次时设备线程的累计耗时，`waitMs` 是预热阶段尚需等待的时间。两者均以毫秒计，不能相加当作 GPU 编译总耗时。同步回退时 `waitMs` 为零，首次绘制仍可能等待驱动。

进站时，设备只在第一次全分辨率绘制后插入一次 [WebGL 同步对象](../src/core/firstFrame.ts)。每隔几毫秒以零超时检查完成状态，等待期间仍可取消加载。完成后才通知主线程开放操作，防止预热命令积压到玩家转身时。后续帧继续独立提交。测试接口 `(await walk.inspect()).firstFrameWaitMs` 记录这次等待，`boards` 记录信息屏工作线程状态、上传数和丢弃数。

[场景矩阵更新](../src/core/stationMatrices.ts) 在完整建索引后启用。隐藏组重新显示时使用当前帧变换，局部变换为单位矩阵的实例叶节点直接复制父节点的世界矩阵。局部变换、子节点或矩阵管理方式发生改变时恢复 Three.js 原始更新。

### 近景人物与广场对话

[人物模型](../src/core/people.ts) 在解码后按六套冬装的图集分区拟合[衣料与轮廓](../src/core/wardrobe.ts)和[面部形变](../src/core/expression.ts)。各模板的下颌、脸颊和鼻梁在加载时定型，保留眼窝和唇线位置。主角与近景行人共享各自模板的几何，每个实例独立设置眨眼、微笑、张口、抬眉、收唇和眼神偏移。中远景简化网格保留衣料索引，实例的步态行号同时编码面料款式。远处仍用轮廓图集。

主角由模拟线程中的[转向状态机](../src/core/steering.ts)驱动。起步、行走、跑步、制动、转弯和掉头从相机坐标下的移动输入判断，碰墙后用实际滑动方向，原地转镜头不带动身体。接近 180° 时保持已选的转向侧，改按其他方向可以中断。跳跃、乘梯和落座仍由各自动作控制。[步态与腿部 IK](../src/core/locomotion.ts) 根据扣除传送带后的水平位移和实际偏航补偿支撑脚，换脚后对齐走跑相位。渲染端沿用 56 个浮点数的姿态快照。复测时分别检查站立反向起步、跑步直接反向、90° 拐弯和掉头中途松键。

[渲染线程](../src/core/frameData.ts) 在基础步态之上叠加[双骨骼手臂 IK](../src/core/interactionPose.ts)。道具与逆解使用同一掌心位置。行人按同层相对速度预判交会，在可通行的路面上侧让或减速。排队、扶梯与员工站位保持各自约束。玩家斜碰墙面时沿接触面尝试滑行，仍要通过行走区域、实体和扶梯方向检查。

大阪站的[广场对话](../src/stations/osaka/station/plazaTalk.ts)限定在五处现有会合点。按通过净空检查的实际人数分配发言顺序，按同伴位置和身高计算视线。手势、口型和中英字幕都使用[同一模拟时钟](../src/core/conversation.ts)，不依赖某一帧被画出。台词为虚构环境对白，无配音。进站从 2F 中庭广场向两座扶梯之间的屏幕走近，检查交替手势、倾听点头和字幕。原地停留一轮后字幕收起，离开再靠近时重新触发。按 H 隐藏界面时人物照常活动。

原生 WebGPU 和时域超分会用[运动矢量](../src/core/runtime/velocity.wgsl)重投影前一帧。近景人物按身份记录相邻两次实际提交的表情权重，顶点先按面部形变增量移动，再参与蒙皮。切换模型或离开画面后重新建立历史，排队时被合并的中间姿态不参与计算。运行 `node tests/e2e/morph-velocity.mjs` 可读回真实 WebGPU 运动矢量，检查同一网格的两个实例能否在骨架静止时分别记录不同方向的表情变化。FSR 1 是空间超分，不需要这份历史。

### 首次行人淡出

进站时，[设备线程](../src/core/runtime/device.ts) 在已有的预热视角中挑选一名带实例化配件的近景行人，通过[行人材质池](../src/core/people.ts) 将覆盖率设为 50%，实际绘制一次衣物和配件的淡出效果。下一次 `present()` 先还原原始材质，再处理真实遮挡。仅调用 `renderer.compile()` 时，某些驱动仍会在首次绘制时等待。距离限制可能遮住的自定义特效和大型裁切贴图则在同一 HDR 目标上预编译。

复测时，从新浏览器会话进入大阪站，搜索连络桥口，从 2F 中庭沿导航步行到 3F，记录相邻设备提交的 `interval`、设备耗时 `deviceMs` 和准备耗时 `prepMs`。只转动镜头可能遇不到穿过视线的行人。若再现长帧，检查该帧的程序数量是否增加，区分蒙皮衣物与实例化配件的首次使用。用[行人遮挡回归](../tests/stations/osaka/shoulder-traffic.test.mjs) 核对材质还原和复用。

## 地面反射、实时阴影和剔除

精细档的[地面反射](../src/core/floorReflection.ts)复用主画面的 HDR 和深度。石材在 RGBA16F 的 alpha 通道用负值标出反射强度，强度取决于铺装、粗糙度和视角。保持此通道为浮点格式，后续合成再恢复不透明输出。只对当前楼层的抛光地面做屏幕空间追踪，宽高各减半。射线越界或被遮挡时保留石材的环境光照，转动镜头时画面外的物体可能不出现在地面上。[电梯镜子](../src/stations/osaka/lifts/southLiftArt.ts)仍使用镜像相机。流畅档跳过地面反射。

[后处理](../src/core/film.ts)按反射强度选择模糊层级，使用深度和相机重投影稳定画面。换层、切换画质、改变绘制尺寸或镜头跳变时丢弃历史。用 `?test=1` 的 `(await walk.inspect()).reflection` 检查反射尺寸与从下向上四分之一高度处的命中像素数。未启用时返回 `null`。像素读回只用于测试。

地面光照图沿用 1536 米对应 2048 像素的密度，按每层铺装边界裁切并保留 16 像素的过滤余量。为给 HDR、反射和阴影留出显存，[纹理流送](../src/core/runtime/textureStream.ts)对至少 65536 像素的静态画布贴图采用 896 MiB 软预算，含估算的 mip 开销。超出预算时，仅当共用贴图的所有网格或其父级都已隐藏至少两秒，才分批释放 GPU 副本。保留源画布供再次上传。单纯转出视野不会触发回收。进站时显式预载的大型透明裁切贴图计入预算并保留，避免靠近站台时重复上传。测试模式下可检查 `(await walk.inspect()).streaming` 的 `residentBytes` 和 `retired`，前者只统计这组已驻留贴图。

释放 GPU 副本和退站销毁是两件事。退站清空画布像素；无 OffscreenCanvas 时，下一次进站仍复用主线程装入的模块。只在模块初始化时使用 [moduleCanvas](../src/core/art.ts)，由设备启动按原画法恢复已释放的源；普通按次创建的屏幕不要登记。机场巴士与列车车顶的惰性缓存另在首次组装时检查共用像素源。不能只监听材质销毁事件，实例化列车使用的是克隆材质。

默认[场景照明](../src/stations/osaka/station/environment.ts)中只有主方向光实时投影。地面另外使用画布绘制的局部明暗和灯光，角色脚下有接触阴影。精细档在主画面不超过 400 万像素时用 2048² 阴影图，超过时用 4096²。流畅档用 1024²。

[PCF 过滤](../src/core/shadows.ts) 在光源的纹素网格内取样。精细档将 3×3 加权核拆成四次硬件双线性比较，流畅档使用一次。保留 Three.js 的深度方向、偏移和阴影强度处理。升级 Three.js 时，检查 `shadowmap_pars_fragment` 是否仍匹配，并运行 [阴影回归](../tests/core/shadow-filter.test.mjs)。过滤代码只在场景编译和绘制期间替换，无法匹配时沿用引擎默认实现。

[静态实例剔除](../src/core/batchBounds.ts) 先检查包围球，再用包围盒排除实际落在视锥外的批次。主镜头、电梯镜子和阴影相机各自判定，保留画面外能投影到画面内的物体。父节点移动后重新计算世界包围盒，实例数据变化后回到原来的视锥检查。

2026-12-18 在 GTX 1650 SUPER、无头 Chrome、精细档中交替开关合批 Pre-Z 进行对照。对原位置的大型不透明盒体额外预写深度，2K 中庭的平均 GPU 计时从 25.26 毫秒变为 25.19 毫秒，4K 大厅从 32.07 毫秒变为 32.42 毫秒。两处收益不一致，因此保留原有深度测试，未启用额外预写。

## 大阪站静态阴影与间接光

在大阪站预览卡勾选「烘焙 GI 与静态阴影」，或在入口网址加 `?lighting=baked` 预选。默认和其他车站不请求此资源。用 `?test=1&lighting=baked` 进站后，`(await walk.inspect()).lighting` 应报告 `shadow` 为 0，`baked` 中有区块数、图集字节数和材质数。回到选站页取消勾选再进站，确认实时投影恢复。

改动静态遮挡物、楼板、实例底色或[灯光配置](../src/stations/osaka/station/lightingZones.ts)后，用 Node.js 24 在项目根目录生成 [lighting.gi](../public/stations/osaka/lighting.gi)。运行 `npm run bake` 时，配置了光照的车站会在几何与导航生成后自动启动独立的 Node 进程，读取最新楼板并重烘光照。只改材质或灯光可以单独运行 `npm run bake:gi`，该命令不会改动导航文件。大阪站图集压缩后约 10.7 MiB，解压后三张纹理合计约 80.9 MiB。

```sh
npm run bake:gi -- --station osaka
node --experimental-strip-types --test tests/core/baked-light.test.mjs
node tests/e2e/baked-light.mjs
npm run build
npm run survey -- --baked atrium bridge bridge-esc-3f platform-8-rope
npm run survey -- atrium bridge bridge-esc-3f platform-8-rope
```

- [离线入口](../tools/bakeLight.mjs)读取站点工具适配器中的 `lightBake` 和检查镜头净空时使用的离线场景。[几何提取](../tools/lib/lightGeometry.mjs)展开不透明静态实例的世界变换，跳过蒙皮、移动祖先、动态矩阵、门扇、车厢、轿厢和小于采样尺度的细节。新增运动部件时标明 `userData.dynamicMotion` 或在站点适配器补充运动判定，以免残留投影。
- [烘焙器](../tools/lib/lightBake.mjs)按实际楼板三角形分配 16 m 方格。区块高度从楼面到上一层下沿，最高 4 m。把投影体沿固定主光方向光栅化到 R8 高度图。每米在核心区、邻近街区和外围分别采 10、4、2 个纹素。主光方向固定，室外也用室内方向。上层开口、高处结构和远景不保证与实时投影一致。
- 对静态表面按线性底色、金属度、面法线、主光可见度、分区环境光和补光估计出射辐亮度。以 0.25 m 或 0.5 m 体素沿射线寻找首个命中面，积分一次漫反射。每米布置两层探针，离地 0.32 m 按余弦半球采样，1.65 m 按球面采样。每探针 24 至 64 条射线，最远 5 m。探针未解析每张材质贴图，细墙、层间大开口和狭小空间可能出现漏光。随玩家移动的点灯和动态展示屏不参与反弹计算。
- [运行时](../src/core/bakedLight.ts)在第一次着色器预热前加载并校验 gzip 文件。部署时原样分发 `.gi`，不要将内部压缩标记为 HTTP `Content-Encoding`。文件缺失、损坏或纹理上限不足时保留实时投影。在接收阴影的不透明标准材质中，按世界坐标查询高度并过滤四个深度比较结果，单独加入漫反射间接光。原有接触阴影、环境光遮蔽、反射和 SSGI 开关仍有效。退出时恢复原有材质回调并释放三张贴图。
- [WebGL 像素测试](../tests/e2e/baked-light.mjs)只在离线场景放一面红墙，检查投影、红色反弹、楼层隔离和退出恢复。4K 巡检输出分别在 `.cache/survey-baked/` 和 `.cache/survey/`。对比时保持分辨率、人群距离、相机与后处理一致。

## 实时 WebGPU 场景

选站页选择「WebGPU · 原生场景 + 烘焙 GI（实验）」。大阪站加载同一份 `lighting.gi`，改动烘焙输入后执行 `npm run bake`。旧的 `native` 和 `fsr` 路径保持独立。需要支持 BC 压缩纹理、非零间接实例偏移和足够存储缓冲区的 WebGPU 设备。仍通过 WebGL 2 初始化 Three 资源、检测 KTX2 支持并提供备用渲染。设备不可用时直接用 WebGL 2。若显示画布已由 WebGPU 接管而图集或场景初始化失败，使用 WebGL 2 绘制并由 WebGPU 呈现。运行中设备丢失沿用原有退出与重试流程。

[实时渲染器](../src/core/runtime/gpuScene.ts) 读取已更新的相机、层、场景层级与动画。共享几何和静态实例驻留在 GPU，列车复用车厢姿态表，人物复用骨架、表情和步态数据。最远层行人根据位置与朝向重建低模，保留原有距离设置。主视锥筛选之后，符合条件的不透明实例批次由 [可见性通道](../src/core/runtime/gpuVisibility.ts) 先绘制大实心盒，逐级取反向深度最小值，按包围盒筛选并稳定压缩索引，再调用 `drawIndexedIndirect`。精细档对预绘的四个深度样本全部取最小值，流畅档使用单样本。在独立深度上重新绘制完整颜色，透明批次按渲染顺序和距离排序。静态标牌通过可见性和版本号按需上传，超过软预算时回收冷纹理。切换视角和新区域仍可能产生上传停顿。

此路径没有逐帧拷贝 WebGL 场景图像。原生场景使用烘焙 GI、静态阴影、环境贴图与局部灯光。玻璃、部分定制材质和反射为近似实现，暂未移植平面反射、SSGI 和动态探针。调试时 `walk.inspect()` 返回实际 WebGPU 中间行读数，`pipeline.webgpu.handoffs` 应为零。三角形统计含深度预绘与着色，间接实例数量使用最近完成的异步回读。提交间隔包含设备排队与 CPU 工作，不能当作显示器帧率或纯 GPU 用时。

```sh
npm run build
npm run webgpu:scene
npm run webgpu:scene -- --gl
npm run webgpu:scene -- --edge --4k --smoke --reenter
npm run survey -- --station osaka --scene atrium bridge bridge-esc-3f platform-8-rope
```

前两轮漫游均通过选站、搜索和导航实走，记录在 `.cache/native/`。短测验证切换分辨率、退站和光照文件损坏。以下独立回放仅测静态子集。

## WebGPU 静态不透明场景回放

[采集脚本](../tools/webgpu/capture.mjs)单独构建诊断版，从选站页勾选烘焙光照，进入中庭广场、搜索连络桥口、按导航行走并退站。每隔约 1.5 秒采样，核对提交面数与调用数。[打包脚本](../tools/webgpu/pack.mjs)解码游戏使用的同一份光照图集，记录 SHA-256 并保存回放输入。改动布局后先运行 `npm run bake`，只改灯光时运行 `npm run bake:gi`，然后重新采集。使用仓库自带图集可以直接执行以下命令。

```sh
npm run webgpu:prepare -- --station osaka
npm run webgpu:replay -- --station osaka --smoke
npm run webgpu:replay -- --station osaka --shots
npm run webgpu:replay -- --station osaka --edge --4k
```

使用 Node.js 24 与硬件加速的 Chrome。回放需要支持反向深度采集、WebGPU、`timestamp-query`、`indirect-first-instance` 和 BC7 纹理。当前工具适配大阪的灯光、四套 2K BC7 材质和 16:9 画幅。`--smoke` 只测首个机位，`--shots` 另存部分 PNG，`--edge` 需要本机 Edge，`--4k` 用同一组机位重新光栅化至 3840 × 2160。原始输入与汇总 CSV、JSON 位于 `.cache/webgpu/<站点>/`，约需 3 GiB 空间。重新采集会覆盖旧输入。

[回放器](../tools/webgpu/bench.js)在每个机位先检查像素，再预热两轮、交错计时八轮。先取每机位中位数，再对机位等权平均。GPU 时间从首个通道开始到色调映射结束，包含通道间隙。

- `direct` 保留游戏原有批次裁剪，对所有可回放实例上色。
- `frustum` 在 GPU 上对每个实例的世界包围盒做视锥测试，按原批次稳定压缩存活实例，再间接绘制。
- `hiz` 预绘至少两边不小于 1.5 米的实心盒体正面。反向深度连续取三次 4×4 最小值，只在整个投影包围盒被挡住时剔除。正式着色前清空深度，预绘物仍上色，统计包含预绘成本。
- `unlitgi` 在直接绘制的基础上关闭烘焙间接光、环境遮挡和静态阴影，用于检查光照是否生效。

两种裁剪模式若改变深度、线性 HDR 或输出 sRGB 字节，命令会失败。对照限于同一 WebGPU 路径。透明件、已识别的动态件与特殊材质未纳入，部分合批对象只保留瞬时快照。地坪、环境反射和标牌有简化。回放不计游戏更新、资源上传、CPU 提交、比对及呈现，无法直接换算为整站帧率。游戏仍用 WebGL2 渲染场景。

## 导航烘焙

改动楼板、步道、开口、实体边界、检票线、换层连接或城市几何输入后，先执行 `npm run bake`（指定其他站点可传 `-- --station <id>`）。仅改颜色、说明或视角通常不需要。以 [bake.mjs](../tools/bake.mjs) 与 [大阪工具适配器](../src/stations/osaka/tools.ts) 的读写为准：

1. 输入为站区布局、几何和轨道等源码，以及 `public/stations/<id>/` 下的 `far.json`、`city.json`、`walkways.json`、`street.json`。这些地理数据本身由下文的离线工具生成。
2. 派生几何写到 `src/stations/<id>/generated/` 下的 `postBases.json`、`envelopes.json`、`midoCeiling.json`、`floors.json`、`soffits.json`、`subgrade.json`。
3. 寻路网格写到 `public/stations/<id>/station.nav`（全站）和 `public/stations/<id>/public.nav`（公共区）。两张网都要检查；JR 闸内电梯不能接入公共网，电梯两端不能跨票区。
4. 用 `git diff --stat` 核对派生文件；若没有预期的变化，先核查布局注册和输入，不手修导出数据。按下表验证、重建 `dist/`。交付时将源文件和此次实际改变的烘焙产物一并提交。

同层短阶用实际脚下高度，但仍归入原地图层。新增多个入口的商铺时，先检查 `customerRooms` 的寻路成本，避免引导普通乘客穿过店内。只在不承载过境路线的顾客区划分 `navZones`；从店内发起的路线也要保留站台、电梯和其它建筑的可达性。用[容量回归](../tests/stations/osaka/umeda-capacity-guardrails.test.mjs)与[跨区长路线](../tests/stations/osaka/gfo-phase4-north-dining-terrace.test.mjs)核对 45,000 节点预算。

### WebGPU 输出与 AMD FSR 3.1 Upscaler

设备线程在拿到显示画布上下文前探测 WebGPU。可选模式有 `gl`（WebGL 2）、`native`（WebGPU · 原生）、`scene`（原生场景实验）与 `fsr`（WebGPU · AMD FSR 3.1）；旧本地存档中的 `quality` 自动迁移至 `fsr`，旧 FSR 1 `ultra` 档位迁移至 `quality`。

**WebGPU · 原生（`native`）。** WebGL 2 保持原有 4× MSAA（精细档）或 FXAA（流畅档）与 ACES Filmic + sRGB 输出，经不透明预乘 `copyExternalImageToTexture` 由 WebGPU 单遍直出，无投影抖动、运动矢量或时域历史开销。

**WebGPU · AMD FSR 3.1（`fsr`）。** [fsr3/pipeline.ts](../src/core/runtime/fsr3/pipeline.ts) 移植了 AMD FidelityFX FSR 3.1 Upscaler（MIT 协议）的完整 8-Pass WGSL 计算与呈现管线。[renderPlan](../src/core/renderPlan.ts) 提供官方 5 档缩放：`native`（Native AA 1.0×）、`quality`（1.5×，默认）、`balanced`（1.7×）、`performance`（2.0×）与 `ultraPerformance`（3.0×），按精细/流畅分别持久化至 `jr-eki.fsr.full` / `jr-eki.fsr.fast`，默认 RCAS 锐化系数保持 `2 ** -0.6`（约 66%）。

**线性 HDR 3-Tile 桥接与 Reactive Mask。** FSR 3.1 模式下 WebGL 2 关闭 4× MSAA 与 FXAA（由 FSR 3.1 Halton(2,3) 抖动时域重建接管抗锯齿），在 [film.ts](../src/core/film.ts) 中输出 ACES 色调映射之前的线性 HDR（含 SSGI、SSR 反射、GTAO 与 Bloom），并与 [reactivePass.ts](../src/core/reactivePass.ts) 分桶生成的双 Mask（仅增加 2 个常驻程序，覆盖玻璃、水幕、瀑布、发车屏、大屏与触控屏，跳过 `vertexMotion` 网格）以及 32 位反向深度一并编码为全不透明（`A = 255`）3-Tile 布局（横屏 `w × 3h`、竖屏 `3w × h`，超 `maxTextureSize` 时回退分拆 3 次拷贝）：Tile 0 为 `RGB9E5` 高 8 位尾数，Tile 1 为 `RGB9E5` 5 位指数+3 位低尾数 + 8 位 Reactive + 8 位 Transparency/Composition，Tile 2 为 `bfloat24` 反向浮点深度。

**纹理偏移与全分辨率运动矢量。** [整张标牌](../src/core/fsrInput.ts) 对独立印刷标牌应用 FSR 3.1 推荐偏移 `log2(内部宽 / 输出宽) - 1`（Native AA 保持 `0`）。[动态物体](../src/core/objectMotion.ts)（支持按需扩容至 32,768 槽位及周期传送带 `conveyor()`）驱动[全分辨率 `depth32float` 运动矢量通道](../src/core/runtime/velocity.ts)，覆盖主角与人群骨骼/表情、扶梯连续梯级、列车车厢及独立开关门扇、路面车辆、HEP FIVE 摩天轮、梅北冰场滑冰者、观光电梯、时钟指针与风向标。

**8-Pass WGSL 管线与显存联动。** Pass 0（[unpackAndVelocity.wgsl](../src/core/runtime/fsr3/unpackAndVelocity.wgsl)）解包 3-Tile 线性 HDR、24 位深度与双 Mask 并按相对深度容差融合前景动态矢量；Pass 1（[prepareInputs.wgsl](../src/core/runtime/fsr3/prepareInputs.wgsl)）执行深度感知 3×3 膨胀与 `atomicMax` 前帧最近深度散射；Pass 2–3（[pyramids.wgsl](../src/core/runtime/fsr3/pyramids.wgsl)）用确定性多遍组内规约构建亮度/着色变化金字塔与自动曝光；Pass 4–6（[reactivityAndInstability.wgsl](../src/core/runtime/fsr3/reactivityAndInstability.wgsl)）完成着色突变、反遮挡、细结构锁定与 4 帧亮度振荡检测；Pass 7（[accumulate.wgsl](../src/core/runtime/fsr3/accumulate.wgsl)）在感知 YCoCg 域执行 12-tap Lanczos-2 重建与 5-tap Catmull-Rom 历史累积；Pass 8（[rcasPresent.wgsl](../src/core/runtime/fsr3/rcasPresent.wgsl)）单遍直接从输出历史缓冲执行感知域 RCAS 与与 Three.js 逐系数一致的 ACES Filmic + sRGB OETF 写入画布，无需分带中间图。大输出尺寸保留 2 帧在途队列背压，并按 FSR 3.1 显存占用动态调整[纹理流送](../src/core/runtime/textureStream.ts)软预算（下限 `512 MiB`）。见 [CREDITS](../public/CREDITS.txt)。网页端不向 XeSS、DLSS 提供原生图形设备。

[间接光](../src/core/indirect.ts) 在 FSR 1 精细档开启 SSGI 时，独立保留半分辨率的上一帧间接光及接收面深度。先用相机重投影，再用深度、位移和亮度变化限制历史权重。每个像素仍按 10 个方向估算间接光。方向权重为零或采样点距离达到 2 米时，跳过没有贡献的中点深度和颜色读取。切换楼层、视角、分辨率或关闭 SSGI 后连续性重置。两道环境光遮蔽过滤只需单通道 R16F。调试接口 `pipeline.ssgi.reused` 表示允许尝试重投影的帧数，逐像素是否沿用还要通过着色器的检查。`pipeline.webgpu.scratchBytes` 只计 FSR 分块中间图。

[局部反射探针](../src/core/localProbe.ts) 在同层移动时保留已完成的环境图，新图的六个方向分帧拍摄，全部完成再交换位置与纹理。换层或离开局部投影范围会立即停用旧图。探针拍摄与大图集的预上传让开彼此的帧。SSR 命中时仍然优先使用屏幕反射。

[主视角合批](../src/core/viewBatches.ts) 只处理同材质、同网格和接收阴影状态相同的小型不透明静态实例。原对象仍由 Three 逐个判断可见性。场景末尾的实例组在主视角投影阶段收集通过的对象，阴影、反射和轿厢视图保留独立判断。单位变换直接复制矩阵，其余静态实例缓存世界矩阵乘积。当父级或自身的世界变换、实例属性对象或版本变化时重算。修改实例矩阵后须设置 `instanceMatrix.needsUpdate`。共享玻璃使用固定的背面、正面材质依次绘制，同一批次的两次绘制保持相邻。更新 Three 后应核对场景遍历、透明物体排序、材质回调和阴影提交顺序。WebGPU 运动矢量按几何体分组，用实例属性定位关节数据。两条路径均没有要求浏览器启用特定 ANGLE 后端或 bindless 扩展。

[动态物体](../src/core/objectMotion.ts) 以设备提交为时钟，跟踪独立角色、车厢和车辆，保留上一次提交的世界矩阵。重复绘制、离开后重现、切换几何细节和位置突变不沿用无效姿态。[运动矢量通道](../src/core/runtime/velocity.ts) 使用去掉抖动的两帧投影，以内部宽高各一半绘制位移和两帧深度。近中景角色使用蒙皮网格，远景人群使用朝向镜头的平面，汽车使用车身，列车以逐节车厢的外包盒近似。背包、闸机、滑门按实例跟踪。反射、透明表面和独立的车门细节仍可能出现短暂残影。

[镜头碰撞](../src/core/cameraClip.ts) 在本帧门和升降构件更新后调用 `beginPose()`，让预测和收臂共用本次变换，独立查询仍会刷新。静态批次的距离判断复用世界坐标包围球，父级变化或局部开始动画时同步更新。

[静态标牌](../src/core/printedTexture.ts) 只延迟绘制不带副作用的图案。布局、UV、随机数消耗和动态屏更新应独立于取图时机。读 `image` 会触发绘制，只检查尺寸或释放画布时使用 `source.data`。整张独立标牌按最近实例的投影大小分级，图集保留原始分辨率。连续步行时每帧最多替换一张已驻留标牌，分辨率变化或大幅位移时立即重算。在 WebGPU 的 FSR 1 路径中，普通步行的标牌替换推迟至本帧提交后，与图集预加载错开。遇到显示屏上传、反射探针采集或绘制超预算时最多让出一帧。调试计数 `streaming.signFrames` 记录提交后处理已驻留标牌替换的帧数。首次进入显示范围的远处标牌，也在 FSR 1 提交后按空闲帧分摊。只有标牌与父组均可见、清晰度为最远档、单张不超过 128 KiB 且尚未绘字时，才允许预加载。每个空闲帧最多一张，与进站预加载共用 20 MiB 额度，使用量见 `streaming.preparedBytes`，步行期间提前加载的张数见 `streaming.signPreloads`。没有额度时继续按需绘制。隐藏楼层只有在可预测的激活区内才会预上传图集。3F 南口的多行楼层目录标记为 `prepaint`，进站时按已选清晰度绘字。即使在常规预绘范围之外，也只在原有小标牌预算允许时才提前上传。南口过渡墙和站台上车位置标识复用显示开关的空间条件。预测将进入时，大图继续分条上传，直接挂在待激活组下的小图也可排队。所有预测共用 48 MiB 额度，每个空闲帧最多提交一条。若正常绘制先用到纹理、版本变化或玩家转向，后续排队项会重新核对。静态商铺图集用 `printedAtlas` 逐个面板预绘制，每个空闲帧以 1.6 毫秒为软预算，耗时检查在面板之间进行。画完后再开始分块上传。突然可见时，读 `image` 会同步画完剩余面板，所有共享源的副本使用同一份进度。

在最新构建上运行 `node tests/e2e/presentation.mjs --require-webgpu`（验证 WebGPU AMD FSR 3.1 全 5 档、全分辨率运动矢量、Reactive 通道、竖屏水平 3-Tile、主线程降级与退站零残留）、`node tests/e2e/presentation.mjs --require-webgpu --native`（验证 WebGPU 原生直通）及 `node tests/e2e/presentation.mjs --no-webgpu`（验证 WebGL 2 回退）。

运行 `node tests/e2e/fsr3-pack.mjs --timings` 可在真实浏览器中端到端验证 WebGL 2 → WebGPU 全不透明 3-Tile `RGB9E5` + `bfloat24` 深度 + 双 Mask 精度（`vertical` / `horizontal` / `split`）、ACES Filmic + sRGB 逐像素一致性，以及 4K 全部 5 档 FSR 3.1 8-Pass GPU 耗时与显存占用。

#### FSR 实走复测

在最新生产构建上执行以下命令。指定 `--bench` 后走原有连络桥口路线，设置手动 4K、人群 150 m。结果写到 `.cache/fsr/<名称>.json`，每轮使用不同名称。指定 `--dist` 可测相同源代码版本留存的基线构建。默认 `node tools/turn.mjs` 的 2K 转头用例仍然独立。

```sh
node tools/turn.mjs --bench=fsr3-full-quality --mode=fsr --effects=full --preset=quality --unpaced
node tools/turn.mjs --bench=fsr3-fast-quality --mode=fsr --effects=fast --preset=quality --unpaced
node tools/turn.mjs --bench=fsr3-native-aa --mode=fsr --effects=full --preset=native --unpaced
node tools/turn.mjs --bench=fsr3-trace --mode=fsr --effects=full --preset=quality --trace
```

- `--mode` 默认 `fsr`，也可选 `gl`、`native`。`--preset` 只用于 FSR 3.1，依次为 `native`（Native AA 1.0×）、`quality`（1.5×）、`balanced`（1.7×）、`performance`（2.0×）和 `ultraPerformance`（3.0×）。比较同档时不要改变人群距离、后处理或浏览器版本。
- `--unpaced` 仅用于诊断提交吞吐。在独立测试页面用 4 毫秒定时器按墙钟驱动输入，保留原有渲染线程、帧合并和 GPU 队列保护。它不会更改系统刷新率，也不能验证屏幕显示了多少帧。1% Low 为最慢 1% 间隔平均值的倒数（换算为帧/秒）。
- 验证呈现需去掉 `--unpaced`，使用 `--headed` 前台运行，并核对实际物理输出、浏览器视口、DPR、适配器和刷新率。将去重的画布帧与系统呈现记录逐帧对应；仅有 `--trace` 的交换完成时间或 HUD 读数不能认定 120 FPS 上屏。

## 验证矩阵

先复现再修改。按变更选行，跨项取并集。这里的命令是验证手段，不是每次修改都要重跑全部检查。

| 范围 | 检查 | 通过标准 |
| --- | --- | --- |
| 文档 | 核对路径、标题锚点、图片、命令和来源；`git diff --check`，暂存后 `git diff --cached --check` | 链接按文件所在目录解析，大小写正确。区分当前要求和历史数据 |
| 局部逻辑 | 先运行涉及的 `*.test.mjs`，再 `npm run build` | 修复前能暴露问题，修复后目标与相邻行为都通过 |
| 共享契约、跨模块修改 | `npm run test:core`、`npm test`、`npm run build` | 核心、架构边界、站点契约与全量 Node 测试及类型检查通过。报告未运行、跳过或失败的项目 |
| 导航与通行 | [`npm run routes`](../tools/routes.mjs)、[`npm run grid`](../tools/clearance.mjs) | 有向路线无失败、断层、异常过闸或几何阻挡，路线以外的地面、坡梯和实体边缘也无阻挡 |
| 模型、开口与镜头 | [`npm run sightlines`](../tools/sightlines.mjs)、[`coplanar.mjs`](../tools/coplanar.mjs)、相关美术测试、指定机位与双向实走 | `blocked`、`hits`、`missed` 均为 0；静态共面审计 `largeDifferent` 不新增可见闪烁（当前基线 `52`）；实机不穿模、不夹镜头，两个方向都能看清标识 |
| 玩家交互、渲染、加载与退出 | 最新构建上执行 [`npm run check`](../tests/e2e/browser.mjs)，再从选站页试走受影响路径 | 检查像素、HUD、控制、换乘、语言和失败恢复；退出后可再次进站，无残留场景、活动 Worker 或画布 |

示例：调整 DIAMOR 西侧门框，先用对应的逻辑和几何测试复现，改完布局按下列顺序验证。只排查界面翻译时，可以从 `tests/stations/osaka/i18n.test.mjs` 开始，不必重新烘焙。

```sh
npm run bake
node --experimental-strip-types --test tests/stations/osaka/diamor-west.test.mjs tests/stations/osaka/diamor-west-art.test.mjs
npm test
npm run routes
npm run grid
npm run sightlines
npm run build
npm run check
npm run survey -- cocole-table diamor-services diamor-and
```

**如何定位失败：**

- `routes` 对开场点和全部目的地做有向两两检查。两端票区相同应过闸 0 次，不同应为 1 次。检查高度突变时先区分合法电梯换层和缺失的楼板。导航能到不等于真实控制器能从任意角度通过。
- `grid` 在可步行面按 0.5 米间距采样，并查坡梯与边缘。在离地 0.56、1.07 和 1.59 米检测可见几何，能发现偏离路线的门把手、灯杆等突起。包围体抽样不能代替实走。
- `npm run sightlines -- --json` 输出详细报告。除常用视角外，巡检还会带着车站的开场俯仰角经过各目的地和梯段，覆盖玩家从进站起没有碰过鼠标的情形。按 `id`、`yaw`、`pitch` 复现，再按 `owner` 和 `bounds` 定位遮挡物。相机到肩部的视线与人的通行体积是两件事；还要在列车和行人移动时观察。

## 浏览器和机位

`check` 和 `survey` 都会启动自己的 Vite 预览，**均不执行构建**。使用 `playwright-core` 与本机浏览器，不自动安装 Chrome 或 Edge。需要支持 WebGL2 和 `EXT_color_buffer_float` 的图形环境。

- `npm run check` 默认跑 `chrome,msedge`，截图在 `.cache/screens/`。只装了 Chrome 时可在未预设该变量的 PowerShell 会话中临时执行 `$env:BROWSERS = 'chrome'`，测试后用 `Remove-Item Env:BROWSERS` 取消。单浏览器结果不算双端通过。
- [survey.mjs](../tools/survey.mjs)（机位数见[当前进度](umeda-progress.md)，按站点取自 `src/stations/<id>/surveySpots.ts`）只用 Chrome。常规模式会在选站页自动切到 `2160p` 4K（3840 × 2160），而 `--baseline` 保留默认 `auto` 分辨率并跳过 4K 尺寸与对比度阈值。改动前对旧构建运行 `npm run survey -- --baseline diamor-lamp godiva-cafe`（或常规 4K 对比），重建后运行 `npm run survey -- diamor-lamp godiva-cafe`，对比 `.cache/survey-before/` 和 `.cache/survey/` 下的 JPEG 及 `checkpoints.json`。不带机位名会跑全部；指定多个名称时要核对实际输出名单。
- 静态共面审计：`node --experimental-strip-types tools/coplanar.mjs`（加 `--details` 打印明细）检查世界轴对齐的不透明实例化盒体与矩形面交叠（当前零可见闪烁基线 `largeDifferent: 52`），新增或调整建筑、展柜、招牌、灯箱后建议复核。
- 巡检窗口为 1600 × 900，不能从 JPEG 尺寸推断渲染尺寸。常规巡检要求画布为 3840 × 2160、截图绿色通道标准差不低于 6；`--baseline` 跳过这两项阈值。两种模式都在截图前确认设备帧，记录中线采色、WebGL 错误码和镜头是否过期；退站时报告实际失败机位。它们都不判断招牌内容、实景还原或路线可走性。
- [巡检镜头](../tools/lib/inspectionCamera.mjs)每次从最近的跟随位置设置跟随距离，不累积前一张的缩放量。`d` 是期望距离，玩家控制器将其限制为 2–9 m，遇到墙面等还会回缩。比对玻璃、护栏等细节时，以 `checkpoints.json` 的实际机位 `cam` 为准。
- [view.mjs](../tools/view.mjs) 用于临时看图，例：`node tools/view.mjs 390 844 first map`。默认读取 `dist/`，设置 `GAME_URL` 可指向本地开发服务。调试接口 `window.walk` 只在开发或带 `?test=1` 时提供。验收性能时使用生产构建，记录机位、画布、浏览器和显卡，见[实测口径](rendering-review.md#复测方法)。

## 资源再生成

**按需执行，不是安装步骤。** 这些工具可能下载较大的原始数据或覆盖已跟踪资产。先核对版本、授权与缓存，再只运行目标命令。示例用 `uv` 隔离 Python 依赖；材质、角色打包还依赖 `npm ci` 安装的工具。

| 资源 | 命令 | 结果 |
| --- | --- | --- |
| PLATEAU 轮廓 | `uv run --python 3.12 --with requests tools/city.py` | `public/stations/osaka/far.json` |
| PLATEAU 细节 | `uv run --python 3.12 --with requests tools/city.py --detail` | `public/stations/osaka/city.json` 及 `public/stations/osaka/city/` 的外观图集，含建筑内环、UV 和道路数据 |
| 关西 OSM | `uv run --python 3.12 --with osmium --with shapely --with requests tools/osm.py` | `public/stations/osaka/walkways.json`、`public/stations/osaka/street.json`；修改提取逻辑时加 `--extract` 重新解析缓存的 PBF |
| 车辆和街具 | `uv run --python 3.11 --with bpy==4.5.8 --with numpy==1.26.4 tools/fixtures.py` | `public/shared/models/fixtures.glb` |
| 角色 | `uv run --python 3.11 --with bpy==4.5.8 --with numpy==1.26.4 --with requests tools/people.py`，再执行 `node tools/pack.mjs` | MakeHuman 原始网格经 Blender 贴合服装后先导出到 `.cache/`，再压缩为 `public/shared/models/` 下六个角色 GLB |
| 材质 | `uv run --python 3.12 --with numpy --with Pillow --with requests tools/surfaces.py` | `public/shared/surfaces/` 下的 KTX2 贴图 |
| 灌木 | `node tools/foliage.mjs` | 调用 curl 获取并校验 [Shrub 03](https://polyhaven.com/a/shrub_03)，输出 `public/shared/models/shrubs.glb` |

更改城市或步行输入后回到[导航烘焙](#导航烘焙)。更新数据或素材时保留来源、日期、加工方式和分发条件，核对随包发布的 [CREDITS.txt](../public/CREDITS.txt)。不要提交 `.cache/`、`dist/`、`node_modules/` 或原始下载包。
