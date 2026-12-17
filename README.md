# JR 车站漫游

在浏览器里以第三人称步行探索 **JR 大阪站与梅田商圈**。大阪时间 18:18，你站在 2F 中庭广场，面向光之钟。绕过中央挑空可以上到时空广场，进闸可以看列车停靠，转身沿连桥则能走到 Grand Front 大阪。

[快速开始](#快速开始) · [操作](#操作) · [推荐路线](#推荐路线) · [开发与验证](#开发与验证) · [全部文档](docs/README.md)

[![从 JR 大阪站 2F 中庭仰看光之钟、两侧大屏和连桥](docs/umeda-progress/jr-atrium.jpg)](docs/umeda-progress/jr-atrium.jpg)

目前只开放大阪站，新宿站和东京站尚不可进入。大阪与梅田覆盖 **202 个目的地、15 个导航层、8 处 JR 检票口**，另有 197 段步梯及扶梯通道和 10 部可乘电梯。[查看各区域进度与未完成内容](docs/umeda-progress.md)

## 快速开始

推荐 Node.js 24 和独立显卡。请使用支持 WebGL2 浮点颜色缓冲区的桌面版 Chrome 或 Edge。**仅提供 4K 极致画质**：16:9 窗口按 3840 × 2160 绘制，其他比例保持约 829 万像素。缩小窗口只会缩放显示，帧率下降时不会自动降低分辨率。

**在 Windows 上运行**：安装 Node.js 后双击 [Start.cmd](Start.cmd)。首次从源码启动会安装依赖、构建并打开浏览器。保持终端开启，按 `Ctrl+C` 停止。脚本会复用已有的 `dist/`；拉取新版本后，先运行 `npm ci` 和 `npm run build`，再重新启动。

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
| 鼠标 | 单击锁定鼠标，或按住左键拖动视角。滚轮调整跟随距离 |
| `Tab` / `M` | 打开或关闭地图。也可点击小地图进入，滚轮缩放、拖动平移、右侧切换楼层 |
| `E` | 查看地点说明；靠近可乘坐的电梯后选择楼层 |
| `H` | 隐藏或恢复漫游界面，方便截图 |
| `Esc` | 关闭当前面板或打开暂停设置。部分浏览器会先解除鼠标锁定 |

**导航**：地图实线表示当前楼层，虚线表示其他楼层。中、英、日地名均可搜索，例如「21 番站台」「Platform 21」「21番のりば」。两个公共地点之间的导航不会借道检票区。

**视角**：进站时能同时看到光之钟和上层连桥。上扶梯时，镜头会根据当前仰角调整，避免重复抬头。经过低吊顶、悬挂牌或门框时，镜头会自动拉近，离开后平滑恢复。距离很近时会切到第一人称。第三人称下，挡在镜头和主角之间的行人会淡出。

**设置**：右上角可切换环境声和全屏，暂停菜单可显示帧率和渲染尺寸。「回到北广场」与「回到时空广场」会清除导航，但不改变走跑模式。「返回车站选择」会退出场景并关闭声音。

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

- [开发指南](docs/development.md)：生产构建、离线运行、源码入口、导航烘焙、回归命令和资源再生成。修改前请读 [AGENTS.md](AGENTS.md)。
- [阶段验收](docs/umeda-progress.md#本轮验证)与[渲染实测](docs/rendering-review.md)：区分角色通行、镜头遮挡、浏览器实走和帧时间。固定 4K 不代表任何场景都能稳定 60 FPS。
- [行人更新对照](docs/rendering-review.md#行人更新专项)：减少普通通道人流，保留站台队列、工作人员和扶梯乘客。远处行人继续行走，但不再每帧重复检测已验证过的路段中心线。
- [实景校对](docs/osaka-reference.md)：按站台、检票口、商业街和换乘点查位置依据、建模取舍与模拟边界。

## 资料和署名

远景使用 [大阪市 PLATEAU 2025 城市模型](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 的建筑轮廓、建筑面和道路，局部步道来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。角色以 [MakeHuman 的 CC0 系统素材](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 为基础。详见[素材与许可](public/CREDITS.txt)。

空间关系参考 [JR 西日本大阪站构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)、[大阪站广场资料](https://osakastationcity.com/green/)、[大阪市多层步行路线](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)、[阪急](https://www.hankyu-dept.co.jp/honten/map/index.html)、[阪神](https://www.hanshin-dept.jp/hshonten/map/index.html)、[Grand Front Osaka](https://www.grandfront-osaka.jp/about/access/) 和 [Grand Green Osaka](https://umekita.com/floor/) 的公开说明。
