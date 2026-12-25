# JR 车站漫游

在浏览器里以第三人称步行探索 **JR 大阪站与梅田商圈**。大阪时间 18:18，你站在 2F 中庭广场，面向光之钟。绕过中央挑空可以上到时空广场，进闸可以看列车停靠，转身沿连桥则能走到 Grand Front 大阪。

[快速开始](#快速开始) · [操作](#操作) · [推荐路线](#推荐路线) · [开发与验证](#开发与验证) · [全部文档](docs/README.md)

[![从 JR 大阪站 2F 中庭仰看光之钟、两侧大屏和连桥](docs/umeda-progress/jr-atrium.jpg)](docs/umeda-progress/jr-atrium.jpg)

目前只开放大阪站，新宿站和东京站尚不可进入。大阪与梅田覆盖 **430 个目的地、20 个导航层（`B2`–`19F`，地图支持双列紧凑切层与南门大楼/HERBIS 楼栋本地层标，超 8 停层电梯自适应双列面板）、8 处 JR 检票口**（南口与 Eki Marché 大阪口为全 IC 卡专用，3F 连络桥口 #7 与 B1 梅北地下口 #5 实装 2026 脸部识别专用通道），另有 238 段步梯及扶梯通道（276 条扶梯带）和 **48 部可乘电梯**（49 台轿厢、158 个候梯点，含 26 部商业与枢纽公共电梯、22 部 JR 闸内无障碍电梯），在 **JR 大阪站全站五阶段（Phase 1–5）室内与站台空间全线收官**及 **大阪站城（OSC）Phase 0–1** 之上，现已完成 **OSC Phase 2：北门大楼 LUCUA & LUCUA 1100 `7F–9F` → `10F` 全层收官，北门大楼 `B2F–11F` 公共与商业空间实现 100% 贯通**（`14F` 天空农园 18:18 按实景闭园）：东西双翼 `7F–9F` 全面镂空并打通 `7F` 跨翼连廊与 `10F` 东端御堂筋侧钟琴梯厅门廊（`8F`/`9F` 严格保持中庭观景玻璃窗、无跨翼天桥）；全部 **4 部 LUCUA 垂直电梯全面延伸至 `10F`**（御堂筋侧钟琴梯 `B2–10F` 十二停层、`LUCUA 1100` 梅北侧 `2F–10F` / 中庭侧 `1F–10F` 与 `LUCUA` 东馆中庭侧 `2F–10F`）并新增 **12 组 `6F→10F` 成对扶梯**直入 `10F LUCUA DINING`；实装 `LUCUA 1100` `7F`（`bills Osaka`、`journal standard Furniture`、`KEYUCA`、`中川政七商店`、`iittala`）、`8F`（`isetan Men's Style` 炭黑格栅门廊与黑纹大理石、`SANWA COFFEE WORKS`、`THE NORTH FACE MAN`、`RED WING`）及 `9F` **6.0 米挑高旗舰层 `梅田 蔦屋書店`**（155 m 椭圆胡桃木书墙、胡桃木棋盘格顶、中央圆环铜吧台 `Starbucks Coffee`、冰蓝霓虹与明装风管 `SHARE LOUNGE`、`Camera Kitamura Apple ASP` 画廊与 `LE GARAGE`），以及 `LUCUA` 东馆 `7F`（`URBAN RESEARCH Store` 苔藓灯柱、`WIRED CAFE` 蜘蛛吊灯景观座、`FREAK'S STORE MEN'S`）、`8F`（2024 焕新暖白/石灰选品店风格 `無印良品 (MUJI)`、`ジブリがいっぱい どんぐり共和国` 森林拱门/巨型龙猫/魔女琪琪面包屋、`MOOMIN SHOP`、`3COINS+plus`、`Francfranc`）及 `9F` **6.0 米挑高文化杂货层**（亮黄门头 `LUCUA Osaka LOFT`、红柚木门框 315 m² `LUCUA HALL`、混凝土与橙色牛奶箱展台 `baseyard tokyo` 及 `Starbucks 9F`），延续既有 `1F–6F` 双馆室内商街（`@cosme OSAKA`、`Disney Store`、`LUCUA OUTDOOR`、`BEAMS`、`RELAQUA`、`DIESEL`、`Afternoon Tea LOVE&TABLE`、`sanrio house`、`PLAZA`）、高架 1–11 番与梅北 21–24 番全站台安全门/运维/活显信号机与大屋顶、梅北地下 B1/B2 未来车站、三处检票内 M2 夹层与御堂筋 9 号口、B1 樱桥 CROST / 大丸 B1 直连通道、西口 `EKIMARCHÉ UMEST` 与 `THE FOUNTAIN BOY`、1F 中央核心 / `Entrée Marché` / 50 店 `Eki Marché 大阪` / 樱桥闸内、3F 连络桥口与北门空中连廊、5F 时空广场 2026 翻新、北门 B1F/B2F 美食商街、阪急百货 9F 祝祭广场与 10F うめだスーク，以及 2026 年 12 月 15 日晚间的梅田圣诞灯饰与全天真实平日列车时刻。[查看各区域进度与实机画廊](docs/umeda-progress.md)

## 快速开始

推荐 Node.js 24 和独立显卡。请使用支持 WebGL2 浮点颜色缓冲区的桌面版 Chrome 或 Edge。

在选站页或按 `Esc` 打开漫游设置，可切换**渲染分辨率**。默认「自动」跟随窗口的实际像素，横屏最高 2560 × 1440。也可手动选择 720p、1080p、2K（1440p）或 4K（2160p）。手动档位按 16:9 标注，其他比例保持相近的像素总数，菜单会显示实际尺寸。设置保存在当前浏览器中。

**画面效果**默认为「精细」。两档都使用 FXAA 处理细线，在镜头移动时根据深度和上一帧的相机位置稳定边缘。「精细」还开启 4 倍多重采样抗锯齿和实时地面倒影。如果想保留 2K 分辨率并提高帧率，可按 `Esc` 切换到「流畅」，关闭这两项并降低环境光遮蔽与阴影贴图的分辨率。

**人群可见距离**可在漫游设置中选择 55、100 或 150 米，默认 150 米。近处行人使用完整骨骼和配饰。约 15 米、40 米外依次切换到两档简化网格，共用 GPU 动画纹理。约 80 米外使用从角色模型生成的多角度动画贴图。楼层、镜头和建筑遮挡也会影响实际看到的人数。

远处楼群按相邻的 2 × 2 个街区网格合并。整组加载完成且各网格中心都在 460 米以外时，可以切换到合并模型。接近至 420 米内会恢复分块展示，碰撞和寻路仍使用原数据。

为减少重叠面片造成的闪烁，楼梯和扶梯的标线由材质直接绘制，中庭橱窗与楼体分别建模，避免重复绘制同一侧窗面。生成实例时，同一批次中相同的盒体会去重，局部坐标轴对齐的实体面发生重叠时会向内退让。支持 `EXT_clip_control` 的浏览器使用 32 位浮点反向深度，其他浏览器沿用常规深度。

运行 `node --experimental-strip-types tools/coplanar.mjs --details` 可检查大阪站静态场景中同向的共面候选。检查对象是与世界坐标轴对齐的不透明实例盒体和矩形面，按 0.1 毫米量化平面位置，忽略小于 1 平方厘米的交叠。结果包括不可见的内部面，未覆盖所有旋转构件、曲面和动态物体。

**在 Windows / macOS / Linux 上一键运行**：安装 Node.js 24 后，Windows 双击 [Start.cmd](Start.cmd)，macOS / Linux 在终端运行 `./start.sh`（[start.sh](start.sh)）。首次从源码启动会安装依赖、构建并自动打开浏览器。保持终端开启，按 `Ctrl+C` 停止。脚本会复用已有的 `dist/`；拉取新版本后，先运行 `npm ci` 和 `npm run build`，再重新启动。

**从源码运行**：在仓库根目录执行以下命令，然后打开终端显示的本地网址。不要双击 HTML 文件。

```sh
npm ci
npm run dev
```

**第一次进站**：点击「大阪站」，或用 `Tab` 选中后按 `Enter`。按 `M` 打开地图，搜索「连络桥口」，选中后点击「开始导航」。用 `W` `A` `S` `D` 沿黄色箭头走，靠近闸机时会自动开闸。按一次 `Shift` 即可切换到奔跑，不用一直按住。

## 操作

| 键位 | 用途 |
| --- | --- |
| `W` `A` `S` `D` | 相对镜头移动。踏上运行中的扶梯后可以松开移动键 |
| 左或右 `Shift` | 单按切换步行与奔跑，再按一次切回。每次进站默认步行 |
| 空格键 `Space` | 单按跳跃，可原地起跳，也可在步行或奔跑时起跳。落地后可再次起跳 |
| 鼠标 | 单击锁定鼠标，或按住左键拖动视角。滚轮调整跟随距离 |
| `Tab` / `M` | 打开或关闭地图。也可点击小地图进入，滚轮/`+`/`-` 缩放、拖动平移、`0` 居中、`PageUp`/`PageDown`（或 `[`/`]`）切换楼层 |
| `E` | 查看地点说明（JR 站台/检票口与阪急站内置实时发车时刻，地铁/阪神/JR 东西线内置官方站台方向指引）；靠近可乘坐的电梯后选择楼层（支持 `↑`/`↓`、`Home`/`End` 与 `1`–`9` 快捷直选） |
| `H` | 隐藏或恢复漫游界面，方便截图 |
| `Esc` | 关闭当前面板或打开暂停设置。部分浏览器会先解除鼠标锁定 |

**导航**：地图实线表示当前楼层，虚线表示其他楼层，选中目的地后即以青色虚线预览完整步行路线并显示实际步行距离、耗时与乘梯次数（双击画布地标或列表项可直接开始导航）；金色 / 蓝色 `⇅` 徽标分别标出公共与闸内可乘电梯。地图支持按「全部 / 车站 / 商业 / 广场 / 电梯」分类筛选，中、英、日地名均可搜索（按 `/` 聚焦搜索框、`Enter` 选定首个结果），例如「21 番站台」「Platform 21」「21番のりば」。两个公共地点之间的导航不会借道检票区。

**视角**：进站时能同时看到光之钟和上层连桥。上扶梯时，镜头会根据当前仰角调整，避免重复抬头。经过低吊顶、悬挂牌或门框时，镜头会自动拉近，离开后平滑恢复。距离很近时会切到第一人称。第三人称下，挡在镜头和主角之间的行人会淡出。

**设置**：右上角可切换环境声（纯本地 WebAudio 合成，区分石材/木栈道/地毯脚步声及站台、滑冰场、美食厅、钟琴与冬树等局部空间声场）和全屏，暂停菜单可显示帧率和渲染尺寸。「回到北广场」与「回到时空广场」会清除导航，但不改变走跑模式。「返回车站选择」会退出场景并关闭声音。

**语言**：默认简体中文。选站页和暂停菜单都能切换英文，漫游中切换会保留位置、视角及路线。浏览器会记住语言偏好；禁用本地存储时仅对当前页面生效。日文招牌与广播不随界面语言改变。

## 推荐路线

### 从中庭到大阪环状线

中央北口 · 中庭广场 → 连络桥口 → 1 番站台 → 2 番站台。

在 2F 中庭看光之钟和两侧大屏，沿外侧上行扶梯去 3F。进连络桥口后按站台指示下楼。走到连桥下方，站名灯箱的红带在 1 番侧指向福岛，绕到 2 番侧则指向天满。两组发车屏夹着绿色站钟，班次和指针跟随模拟时间。

| 环状线站名牌 | 发车屏与绿面钟 |
| --- | --- |
| [![大阪站名牌与福岛方向箭头](docs/umeda-progress/loop-osaka.jpg)](docs/umeda-progress/loop-osaka.jpg) | [![2 番外环和 1 番内环的发车屏](docs/umeda-progress/loop-dial.jpg)](docs/umeda-progress/loop-dial.jpg) |

### 从环状线换乘到梅北

1 番站台 → 1F 西口大厅 → B2 西口站内联络通道 → B1 梅北大厅 → 21 番站台。

往站台西端走，看白底的「のりかえ 21–24」。黄色牌标的是出口，换乘时不用过闸。**联络通道和地下站台虽然都在 B2，却不在同一片空间**。先从通道上到 B1，再按番线下楼。

想坐电梯，先导航到「西口换乘电梯」（1F），在门前改选「梅北换乘电梯」（B1）。按 `E` 选 B2，出轿直走到另一部电梯，再按 `E` 选 B1。[查看双向走法与候梯点](docs/walkthrough.md#从高架站台换乘到地下)

| B2 往梅北，白底换乘牌 | 回到西口，黑底高架番线牌 |
| --- | --- |
| [![沿发光方柱前往 21 至 24 番](docs/umeda-progress/west-link.jpg)](docs/umeda-progress/west-link.jpg) | [![西口方向的番线分组和 1F 标记](docs/umeda-progress/west-link-back.jpg)](docs/umeda-progress/west-link-back.jpg) |

### 地下街与周边

从「阪神大阪梅田站」出发，沿 B1 走过 NEW ERA，到「DIAMOR 大阪」找环椅中央的托花铜像。转向西侧，咖啡店和餐具店都可以进去。

| 圆形广场的铜像与拼花 | CocoLe 的瓷器和餐桌 |
| --- | --- |
| [![圆形广场的铜像、环形木椅与石材拼花](docs/umeda-progress/diamor-mosaic.jpg)](docs/umeda-progress/diamor-mosaic.jpg) | [![CocoLe 沿斜墙的五格拱柜与四人餐桌](docs/umeda-progress/cocole-table.jpg)](docs/umeda-progress/cocole-table.jpg) |

| 想体验什么 | 路线与实机图 |
| --- | --- |
| 不过闸逛地下街 | [阪神、圆形广场和 CocoLe](docs/walkthrough.md#从阪神站逛到圆形广场) |
| 在站内逛店、看列车 | [樱桥口至中央口夹层](docs/walkthrough.md#从樱桥口到中央口) · [高架站台至梅北地下站台](docs/walkthrough.md#从高架站台换乘到地下) |
| 在中二层换乘电梯 | [御堂筋口至环状线](docs/walkthrough.md#从御堂筋口到环状线) |
| 找机场巴士站 | [西口至 HERBIS](docs/walkthrough.md#西口至机场巴士总站) · [丸大楼工地与 U3](docs/walkthrough.md#绕大阪丸大楼走一圈) |
| 逛商场与屋顶花园 | [LUCUA 至钟琴广场](docs/walkthrough.md#从商场走到钟琴广场) · [继续逛梅田](docs/walkthrough.md#继续逛梅田) |

## 实景与模拟

场景以 **2026 年 12 月 15 日前后**的常设景观为参照，覆盖大阪站约 500 米核心区及通向周边地标的步行路线。通道宽度、楼层高度、柜位与商品陈列有近似处理。车次、客流、声音和广告屏均为模拟，不接入实时信息。实际出行请以现场指示为准。

大阪站可从中央口、御堂筋口、南口、樱桥口、西口、Eki Marche 大阪口、连络桥口和梅北地下口进出。JR 站台可以候车，不能登车或进入轨道。阪急、阪神与地铁只开放公共换乘区域。并非每间店都能进入；影院只开放大厅，摩天轮和观景塔不提供乘坐或登顶。

## 开发与验证

- [开发指南](docs/development.md)：生产构建、离线运行、四层多站目录规范（已预留东京站、新宿站骨架）、导航烘焙、回归命令和资源再生成。修改前请读 [AGENTS.md](AGENTS.md)。
- [实景素材子模块（`references/`）](docs/development.md#实景素材子模块)：独立私有子模块仓库 `TzeHimSung/jr-eki-references`，按站点与商业综合体归档官方楼层图、建筑图纸与多角度实景照片（当前已收录梅田 7 大分区 / 21 商业体共 873 份资料 / 371.32 MB）。普通游玩、构建与运行测试**不需要**拉取；**参与场景建模或实景开发时必须先通过 `git submodule update --init references` 拉取并优先查阅**，以统一 `2026-12-15` 实景口径、避免外链失效和重复搜图。
- [阶段验收](docs/umeda-progress.md#本轮验证)与[渲染实测](docs/rendering-review.md)：区分角色通行、镜头遮挡、浏览器实走和帧时间。原版 4K 的测试数据仅供对照。
- [行人更新对照](docs/rendering-review.md#行人更新专项)：减少普通通道人流，保留站台队列、工作人员和扶梯乘客。远处行人继续行走，但不再每帧重复检测已验证过的路段中心线。
- [实景校对](docs/osaka-reference.md)：按站台、检票口、商业街和换乘点查位置依据、建模取舍与模拟边界。

## 资料和署名

远景使用 [大阪市 PLATEAU 2025 城市模型](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 的建筑轮廓、建筑面和道路，局部步道来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。角色以 [MakeHuman 的 CC0 系统素材](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 为基础。详见[素材与许可](public/CREDITS.txt)。

空间关系参考 [JR 西日本大阪站构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)、[大阪站广场资料](https://osakastationcity.com/green/)、[大阪市多层步行路线](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)、[阪急](https://www.hankyu-dept.co.jp/honten/map/index.html)、[阪神](https://www.hanshin-dept.jp/hshonten/map/index.html)、[Grand Front Osaka](https://www.grandfront-osaka.jp/about/access/) 和 [Grand Green Osaka](https://umekita.com/floor/) 的公开说明。上述楼层图、建筑图纸与实拍照片统一归档在独立私有子模块 [`references/`](docs/development.md#实景素材子模块) 中，仅供离线建模观察，不随主仓源码、生产包或游戏画面分发。

## 许可证

本仓库原创代码与文档采用 [`MITNC-1.0`](LICENSE)（[the-shop/mitnc](https://github.com/the-shop/mitnc)）许可发布；第三方依赖及外部开放素材仍沿用各自原始许可与署名，详见 [public/CREDITS.txt](public/CREDITS.txt)。
