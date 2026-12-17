# JR 车站漫游

在浏览器里以第三人称步行探索 **JR 大阪站与梅田商圈**。大阪时间 18:18，你站在 2F 中庭广场，面向光之钟。绕过中央挑空可以上到时空广场，进闸可以看列车停靠，转身沿连桥则能走到 Grand Front 大阪。

当前开放大阪站，新宿站和东京站仍在开发。大阪站地图有 **198 个目的地、15 个导航层、8 处 JR 检票口、197 段楼梯及扶梯通道**。可乘坐御堂筋口内六部站台电梯、南楼餐厅直达电梯和 HERBIS 的 6-71 公共电梯。

[快速开始](#快速开始) · [操作](#操作) · [推荐路线](#推荐路线) · [DIAMOR 地下街](#从阪神站逛到圆形广场) · [进度与待办](docs/umeda-progress.md) · [实景资料](docs/osaka-reference.md) · [开发与验证](#开发与验证)

[![JR 大阪站中央口：站钟、分线发车屏、检票通道与拼花地面](docs/umeda-progress/ticket.jpg)](docs/umeda-progress/ticket.jpg)

## 快速开始

推荐 Node.js 24 和独立显卡。请使用支持 WebGL2 浮点颜色缓冲区的桌面版 Chrome 或 Edge。**仅提供 4K 极致画质**：16:9 窗口按 3840 × 2160 绘制，其他比例保持约 829 万像素。缩小窗口只会缩放显示，帧率下降时不会自动降低分辨率。

**Windows**：安装 Node.js 后双击 [Start.cmd](Start.cmd)。首次从源码启动时，脚本会安装所需依赖、构建并打开浏览器。网址也会显示在终端里，按 `Ctrl+C` 或关闭终端即可停止服务。

**从源码开发**：在项目根目录运行以下命令，打开 Vite 输出的网址。

```sh
npm ci
npm run dev
```

**更新后仍看到旧画面？** `Start.cmd` 会复用已有的 `dist/`。拉取新版本后，先运行 `npm ci` 和 `npm run build`，再重新启动。构建完成后可用 `node tools/launch.mjs` 离线运行，也可把整个 `dist/` 部署到静态 HTTP 服务。不要直接双击 HTML 文件。

**第一次进站**：点击「大阪站」，或用 `Tab` 选中后按 `Enter`。按 `M` 打开地图，搜索「樱桥口与中央口夹层」，选中后点击「开始导航」。用 `W` `A` `S` `D` 沿黄色箭头走，靠近闸机时会自动开闸。按一次 `Shift` 即可切换到奔跑，不用一直按住。

## 操作

| 键位 | 用途 |
| --- | --- |
| `W` `A` `S` `D` | 相对镜头移动。踏上运行中的扶梯后可以松开移动键 |
| 左或右 `Shift` | 单按切换步行与奔跑，再按一次切回。每次进站默认步行 |
| 鼠标 | 单击锁定鼠标，或按住左键拖动视角。滚轮调整跟随距离 |
| `Tab` / `M` | 打开或关闭地图。也可点击小地图进入，滚轮缩放、拖动平移、右侧切换楼层 |
| `E` | 查看地点说明；靠近可乘坐的电梯后选择楼层 |
| `H` | 隐藏或恢复漫游界面，方便截图 |
| `Esc` | 关闭当前面板或打开暂停设置。部分浏览器会先解除鼠标锁定 |

**导航**：地图实线表示当前楼层，虚线表示其他楼层。中、英、日地名均可搜索，例如「21 番站台」「Platform 21」「21番のりば」。两个公共地点之间的导航不会借道检票区。

**视角**：经过低吊顶、悬挂牌或门框时，镜头会自动拉近，离开后平滑恢复。距离很近时会切到第一人称。第三人称下，挡在镜头和主角之间的行人会淡出。

**设置**：右上角可切换环境声和全屏，暂停菜单可显示帧率和渲染尺寸。「回到北广场」与「回到时空广场」会清除导航，但不改变走跑模式。「返回车站选择」会退出场景并关闭声音。

**语言**：默认简体中文。选站页和暂停菜单都能切换英文，漫游中切换会保留位置、视角及路线。浏览器会记住语言偏好；禁用本地存储时仅对当前页面生效。日文招牌与广播不随界面语言改变。

## 推荐路线

按顺序将每一站设为导航目的地。下图均为浏览器实机截图，点击可查看大图。

### 从阪神站逛到圆形广场

阪神大阪梅田站 → NEW ERA 大阪梅田南店 → DIAMOR 大阪 → GODIVA 咖啡店 → CocoLe 西洋餐具 → DIAMOR 西侧服务区。

这段路全在 B1，不用过闸。沿 [D-24、D-23 之间的通道](docs/umeda-progress/diamor-north.jpg)向南，经过 [NEW ERA 的两处入口](docs/umeda-progress/new-era.jpg)，就到了有六根圆柱、八朵地面拼花的圆形广场。绕过铜像旁的环形木椅，向西可以看见咖啡店的[开放厨房](docs/umeda-progress/godiva-window.jpg)和隔壁的餐具店。两家店都能进去。

从餐具店出来，沿寄存柜走到公共前厅，附近的 D-31 通往伊丹机场巴士站。想继续逛地下街，可改搜「DIAMOR and. 快闪店」，从小皮夹橱窗旁转入休闲街。

| 圆形广场的铜像与拼花 | CocoLe 的瓷器和餐桌 |
| --- | --- |
| [![圆形广场的铜像、环形木椅与石材拼花](docs/umeda-progress/diamor-mosaic.jpg)](docs/umeda-progress/diamor-mosaic.jpg) | [![CocoLe 沿斜墙的五格拱柜与四人餐桌](docs/umeda-progress/cocole-table.jpg)](docs/umeda-progress/cocole-table.jpg) |

### 从樱桥口到中央口

樱桥口（1F） → 樱桥口与中央口夹层（M2） → JR 大阪站中央口（1F）。

想从西向东逛完这段通道，先导航到「樱桥口」，进闸后上楼。北侧依次是面包店、便利店、荞麦面店和饭团店，南侧有甜薯点心和贝果柜台。沿「中央出口」指示走到另一端，再下到中央口。

| 向东看中央口方向 | 向西看樱桥口方向 |
| --- | --- |
| [![M2 的面包柜、便利店和中央出口导视](docs/umeda-progress/m2-central.jpg)](docs/umeda-progress/m2-central.jpg) | [![M2 两侧的贝果、饭团和面店](docs/umeda-progress/m2-sakurabashi.jpg)](docs/umeda-progress/m2-sakurabashi.jpg) |

### 从御堂筋口到环状线

先到 1F 御堂筋口，闸外是有上下两层的 [DELI CAFE](docs/umeda-progress/deli-bakery.jpg)。进站后可看[便当柜台](docs/umeda-progress/mido-bento.jpg)和通往 3 至 10 番站台的[两排扶梯](docs/umeda-progress/mido-triple.jpg)。环状线和 11 番站台各自经过独立的中二层。

试走双电梯路线：进闸后先导航到「3・4 番站台电梯」（1F），抵达后改选「1・2 番站台·电梯口」（2F）。按 `E` 选 `M2`，出轿厢后向右，顺着通道经过 QB HOUSE 和寄存柜。到第二部电梯前再按 `E` 选 `2F`。这段不能坐一部电梯直达。

| 中二层的 QB HOUSE | 换乘至环状线 |
| --- | --- |
| [![面向 1、2 番站台东侧楼梯的店面](docs/umeda-progress/qb-house.jpg)](docs/umeda-progress/qb-house.jpg) | [![中二层的环状线站台电梯](docs/umeda-progress/jr-loop-lift.jpg)](docs/umeda-progress/jr-loop-lift.jpg) |

### 从 JR 西口去 HERBIS 巴士总站

从西口出闸，经 KITTE 方向的地下通道前往「HERBIS 花园大道电梯」。到 [6-71 口](docs/umeda-progress/herbis-71.jpg) 后，按 `E` 选 `B1`，从另一侧出轿，沿站台经过 3、2 号站，就能看到[候车厅](docs/umeda-progress/herbis-room.jpg)和 [1 号机场巴士站](docs/umeda-progress/herbis-coach.jpg)。

这里的楼层牌按 HERBIS 的标法：花园大道是 B2，街面是 B1，办公入口外的露台是 1F。大地图按连续标高显示，分别在 B1、1F、2F 图层。

### 绕大阪丸大楼走一圈

从 B1「DIAMOR 大阪」出发，绕到咖啡店南侧，沿机场巴士指示找到「DIAMOR D-31 出口」。上到街面后沿工地外的人行道走到 [U3 伊丹机场巴士站](docs/umeda-progress/marubiru-board.jpg)。原来的圆塔已经拆除，围挡内是施工现场。

沿原路回到 D-31，经过[石雕与自行车架](docs/umeda-progress/marubiru-stone.jpg)，在街角右转。从 [D-33 的拱棚](docs/umeda-progress/diamor-33.jpg)下楼，沿[休闲街](docs/umeda-progress/diamor-casual.jpg)的橱窗走到 D-39、D-41 共用的入口。两座楼梯都能回到街面。

### 从高架站台换乘到地下

2F 中庭广场 → 3F 连络桥口 → 1 番站台 → 西口站内联络通道 → 21 番站台 → 梅北地下口 → 梅北广场。

高架 2F 有 1 至 11 番，地下 B2 有 21 至 24 番。3 至 10 番的发车牌用箭头标明列车停在哪一侧。到 22、23 番等大阪东线时，留意发车牌上的站台号：两边都会显示对侧的班次。可在[连络桥口咖啡店窗前](docs/umeda-progress/window-trains.jpg)看 8、9 番列车交会。换乘时注意西口候车区的四种桥梁纹样灯柱，以及梅北地下口上方的分片圆形灯盘。

| 西口检票内候车区 | 梅北地下口 |
| --- | --- |
| [![西口深色石柱与发光格栅](docs/umeda-progress/west-piers.jpg)](docs/umeda-progress/west-piers.jpg) | [![梅北地下口的灯盘和检票设备](docs/umeda-progress/umekita.jpg)](docs/umeda-progress/umekita.jpg) |

### 从 LUCUA 走到钟琴广场

LUCUA 东馆 1F → LUCUA（2F） → 钟琴广场 → 星巴克 茶饮与咖啡。

从甜点柜旁进入一楼店铺街，这里有 9 家店、13 段展示面。UNITED ARROWS 的两段橱窗之间通往北侧巴士站。搭任一端的扶梯到 2F，沿店内通道向东走到钟琴广场。四面钟下悬着 13 口钟，旁边的[茶饮店](docs/umeda-progress/tea-bar.jpg)可以走进去。

| LUCUA 东馆 1F | 钟琴广场 2F |
| --- | --- |
| [![一楼甜点橱窗与 LUCUA 入口](docs/umeda-progress/lucua-1f.jpg)](docs/umeda-progress/lucua-1f.jpg) | [![钟塔木座、花箱和通往友都八喜的连桥](docs/umeda-progress/carillon.jpg)](docs/umeda-progress/carillon.jpg) |

### 继续逛梅田

- **楼上**：从 5F 时空广场绕过挑空，经 7F 连廊、10F 和之庭上到 11F 风之广场与影院大厅。南楼东北直达电梯停靠 1F、14F、16F，换乘扶梯可到 15F 太阳广场。
- **北侧**：从北广场到 Grand Front 南馆的 Apple 梅田，经连桥到北馆的无印良品和知识广场。继续前往 Grand Green 大阪、梅北公园和梅田蓝天大厦的地面庭院。
- **东侧**：从钟琴广场向北过[友都八喜 A 连桥](docs/umeda-progress/links-a.jpg)。屏幕正对桥头，向左去西入口，向右去东入口。可到 [LINKS 北侧连廊](docs/umeda-progress/links-c.jpg)，或经[梅田站 5 号口](docs/umeda-progress/metro-five.jpg)进地下街。向东的连桥通往阪急大阪梅田站、BIGMAN 与纪伊国屋书店，再去 HEP FIVE、HEP NAVIO 或茶屋町。
- **南侧和西侧**：经南门连廊、大丸梅田店下到 B1，逛阪神百货和 DIAMOR。西口通往 KITTE 大阪，也可沿地下的 Garden Avenue 到 HERBIS，或从梅北地下口检票区外去 Time Out Market。

## 实景与模拟

场景以 **2026 年 12 月 15 日前后**的常设景观为参照，覆盖大阪站约 500 米核心区及通向周边地标的步行路线。通道宽度、楼层高度、柜位与商品陈列有近似处理。车次、客流、声音和广告屏均为模拟，不接入实时信息。实际出行请以现场指示为准。

大阪站可从中央口、御堂筋口、南口、樱桥口、西口、Eki Marche 大阪口、连络桥口和梅北地下口进出。JR 站台可以候车，不能登车或进入轨道。阪急、阪神与地铁只开放公共换乘区域。并非每间店都能进入；影院只开放大厅，摩天轮和观景塔不提供乘坐或登顶。

## 开发与验证

[2026-12-17 验收记录](docs/umeda-progress.md#本轮验证)：863 项测试和 Chrome、Edge 的 4K 回归均通过。以 198 个目的地和开场点为起终点，39,402 条有向路线全部可达；42,400 个镜头采样未发现静态遮挡。采样不覆盖所有动态场景。旧版对照见[渲染与画质评审](docs/rendering-review.md)。

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 地点、翻译、通行、交互与模型几何等自动化测试 |
| `npm run routes` | 逐对检查导航路线、检票次数、楼层连续性和通行净空 |
| `npm run grid` | 检查导航线以外的可步行区域、坡梯及实体边界 |
| `npm run sightlines` | 从固定地点和双向梯段检查镜头到人物肩部的视线；加 `-- --json` 输出命中位置和物体信息 |
| `npm run build` | TypeScript 类型检查和 Vite 生产构建 |
| `npm run check` | 用本机 Chrome 和 Edge 检查生产构建，包括 4K 渲染、走跑切换、导航、资源释放和加载失败恢复。截图在 `.cache/screens/` |
| `npm run survey -- diamor-lamp godiva-cafe cocole-table diamor-and` | 用 Chrome 拍摄指定机位，输出截图和测量数据到 `.cache/survey/` |

修改布局或步行数据后，先运行 `npm run bake`，将楼板数据和 `public/public.nav`、`public/station.nav` 两份导航网格一起更新。运行 `check` 和 `survey` 前先构建；只测 Chrome 时可在 PowerShell 中用 `$env:BROWSERS = 'chrome'` 设置 `check` 的浏览器。

<details>
<summary>代码入口与资源再生成</summary>

- `src/main.ts` 控制启动、加载与返回。选站前只加载菜单和大阪站实机背景图。
- `src/i18n/` 管理中英文词典和语言偏好（`localStorage` 键为 `jr-eki.locale`）。界面文案用 `t()` 或 HTML 的 `data-i18n` 标记。场景内的语言更新通过 `onLocaleChange` 订阅，传入 `visit.signal` 后会在离开车站时自动解绑。
- `src/stations/registry.ts` 按显示顺序注册车站。未开放站只需填写标识、含 `zh-CN` 和 `en` 的 `name` 及 `enabled: false`。开放时添加独立的车站目录，把该项改为 `enabled: true` 并提供动态导入入口。
- [场景入口](src/stations/osaka/index.ts)通过 `enter(visit)` 启动漫游，使用 `visit.signal` 清理专属资源。[布局](src/stations/osaka/layout.ts)定义楼层、设施和换层通道，[世界模型](src/stations/osaka/world.ts)负责地点、脚下高度和检票区判断。
- [角色控制](src/core/controller.ts)使用 Rapier 处理碰撞，[镜头检测](src/core/cameraClip.ts)结合 Three.js 与 three-mesh-bvh 检查附近实体，[路线规划](src/core/route.ts)使用 Recast 导航网格区分公共区与检票区。
- [铁路时序](src/stations/osaka/rail.ts)定义 15 条番线和模拟运行时间，`trains.ts`、`carriages.ts` 管理站台、车辆与车门。
- `tools/city.py` 从 PLATEAU 的 CityGML 压缩包按需提取局部轮廓，生成 `public/osaka.json`。加 `--detail` 生成 `public/umeda.json` 的建筑面、内环、UV、道路及 `public/city/` 的外观图集。需要 Python 3.11+ 和 requests。
- 离线生成资源已随仓库提供，不必重新下载。重建步行数据用 `uv run --python 3.12 --with osmium --with shapely --with requests tools/osm.py`，再运行 `npm run bake`。首次需要下载关西 OSM 数据包。
- `uv run --python 3.11 --with bpy==4.5.8 --with numpy==1.26.4 tools/fixtures.py` 导出饮料机、储物柜、巴士与出租车。运行 `uv run --python 3.12 --with numpy --with Pillow --with requests tools/surfaces.py` 重新打包 KTX2 材质。
- 可选角色再生成流程使用 Python 3.11、bpy 4.5.8、NumPy 1.26 和 requests。在项目根目录执行 `python tools/people.py`，然后执行 `node tools/pack.mjs`。脚本会下载 MakeHuman 的 CC0 网格和系统资源，用 Blender 贴合服装，再打包 Meshopt 几何及 KTX2 贴图。`node tools/foliage.mjs` 通过 curl 获取并校验 [Poly Haven 的 Shrub 03](https://polyhaven.com/a/shrub_03)，重建近景灌木。常规开发直接使用仓库中的 GLB。

</details>

## 资料和署名

远景使用 [大阪市 PLATEAU 2025 城市模型](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 的建筑轮廓、建筑面和道路，局部步道来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。角色以 [MakeHuman 的 CC0 系统素材](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 为基础。详见[素材与许可](public/CREDITS.txt)。

空间关系参考 [JR 西日本大阪站构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)、[大阪站广场资料](https://osakastationcity.com/green/)、[大阪市多层步行路线](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)、[阪急](https://www.hankyu-dept.co.jp/honten/map/index.html)、[阪神](https://www.hanshin-dept.jp/hshonten/map/index.html)、[Grand Front Osaka](https://www.grandfront-osaka.jp/about/access/) 和 [Grand Green Osaka](https://umekita.com/floor/) 的公开说明。
