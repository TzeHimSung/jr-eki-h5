# JR 车站漫游

每次启动或刷新页面都会先显示车站选择菜单。点击「大阪站」进入梅田，也可以按 `Tab` 选中大阪站，再按 `Enter` 进入。新宿站和东京站标为「开发中」，暂时不可进入。

首次打开默认使用简体中文。点击选站页右上角的「中文」或「English」即可切换语言，选站菜单会将所选语言显示在上方。漫游中按 `Esc`，也可以点击右上角的设置按钮，在「语言 / Language」中切换。切换时会保留当前位置、镜头、导航路线和漫游设置。

同一浏览器在同一站点会记住上次选择。浏览器禁用本地存储时，语言选择仅在当前页面生效。地图可以用中文、英文或日文地名搜索，英文不区分大小写。地点详情和地图选中面板保留日文原名，场景中的招牌与广播维持原样。

![车站选择菜单](docs/menu.jpg)

## 大阪站

从 JR 大阪站 2F 北广场（中央北口、アトリウム広場）出发。角色和镜头面向大阪站，Grand Front Osaka 在身后。按 `W` 可沿楼梯经 3F 南北连络桥上到 5F 时空广场，原地转身后沿二楼连桥可以走到 Grand Front 南馆。

![从二楼北广场面向大阪站中央北口](docs/north-plaza.jpg)

## 运行

使用支持 WebGL2 浮点渲染目标的桌面版 Chrome 或 Edge，推荐 Node.js 24 和独立显卡。项目只提供 4K 极致画质；窗口缩小不会降低内部像素预算。Windows 用户可以直接双击 `Start.cmd`。首次从源码启动时会通过 npm 安装依赖并构建。启动窗口显示本机网址，关闭窗口即可停止服务。已构建的运行包只需要 Node.js，无需联网。

开发时运行以下命令。

```sh
npm ci
npm run dev
```

生产构建使用 `npm run build`。更新源码后重新构建，再双击启动脚本。也可以把 `dist/` 的内容放在静态 HTTP 服务上。模型、转码器和城市数据都从站点本地加载。

## 操作

| 键位 | 用途 |
| --- | --- |
| W A S D / Shift | 相对镜头移动 / 按一次切换步行与奔跑，再按一次切回 |
| 鼠标 | 单击锁定，或按住左键拖动视角。滚轮改变跟随距离 |
| Tab / M | 打开或关闭地图。地图中滚轮缩放、拖动平移，右侧切换楼层 |
| E | 查看当前位置说明 |
| H | 隐藏或恢复漫游界面 |
| Esc | 退出地图或打开暂停设置。部分浏览器会先解除鼠标锁定 |

每次进站默认步行。左右 `Shift` 都能切换，松开不影响状态，长按不会反复切换。地图、暂停、失焦与回到广场只停止当前移动，不改变走跑模式。

在暂停设置中选择「回到北广场」可恢复开场位置和朝向，选择「回到时空广场」可直达 5F。两项都会清除当前导航。选择「返回车站选择」会退出场景并关闭声音，再次进入时从 2F 北广场重新开始。

点击左下角小地图也能打开全屏地图。搜索地点或点击标记，按「开始导航」后沿黄色箭头前进。地图实线表示当前楼层路线，虚线表示其他楼层。两侧扶梯分别运行，中间是楼梯。右上角可切换环境声和全屏。设置中可以显示帧率和实际渲染尺寸。16:9 始终以 3840 × 2160 绘制，其他比例保持约 829 万像素，小窗口下采样，帧率不触发降档。

最新实机画面、技术说明和性能数据见[大阪站漫游渲染与画质评审](docs/rendering-review.md)。

![全屏地图](docs/map.jpg)

## 可以走到哪里

地图包含 50 个目的地、7 层和 50 段跨层通道。可以直接搜索「21 番站台」「Platform 21」或「21番のりば」。

- 经中央口、御堂筋口、南口、樱桥口、西口、Eki Marche 大阪口、连络桥口或梅北地下口过闸。靠近闸机会自动打开，不需要购票。
- 高架 2F 有 1 至 11 番，梅北 B2 有 21 至 24 番。可以在站台候车，观看列车停靠和开关门，不能进入车厢或轨道。
- 一条完整的换乘路线：北广场 → 3F 连络桥口 → 1 番站台 → 西口检票内联络通道 → 21 番站台 → 梅北地下口 → 梅北广场。
- 2F 北广场两侧是 LUCUA、LUCUA 1100，沿北侧连桥可前往 Grand Front 南北馆和 LINKS UMEDA。
- 向东经钟琴广场到阪急大阪梅田站，下楼逛阪急百货，再经地面人行道回到御堂筋口。
- 向南经南门连廊、大丸梅田店和中央口下到 B1，沿地下街游览阪神百货和 DIAMOR 圆形广场。
- 向西经樱桥口、西口和 KITTE 大阪，或从北楼经过 INOGATE 到梅北广场与 Grand Green Osaka。

![从时空广场向北看](docs/plaza.jpg)

场景采用大阪站周边的米制坐标，补入约 500 米内的主要公共步行路线。车站主体、地下空间、商场公共通廊以及街景按公开图示和视觉参考重建，局部尺度、开口和道路经过调整，并非实地测绘或全量室内地图。阪急、阪神与地铁只开放公共换乘区域。场景以 18:18 的模拟晚高峰开场，时钟、列车、发车屏和音效共享漫游时间，不连接真实班次。实际出行请以现场指示为准。

![高架环状线站台](docs/rendering-review/chrome-4k-track1.jpg)

![梅北地下站台](docs/rendering-review/chrome-4k-track21.jpg)

## 维护与验证

- `src/main.ts` 控制启动、加载与返回。选站前只加载菜单和大阪站实机背景图。
- `src/i18n/` 管理中英文词典和语言偏好（`localStorage` 键为 `jr-eki.locale`）。界面文案用 `t()` 或 HTML 的 `data-i18n` 标记。场景内的语言更新通过 `onLocaleChange` 订阅，传入 `visit.signal` 后会在离开车站时自动解绑。
- `src/stations/registry.ts` 按显示顺序注册车站。未开放站只需填写标识、含 `zh-CN` 和 `en` 的 `name` 及 `enabled: false`。开放时添加独立的车站目录，把该项改为 `enabled: true` 并提供动态导入入口。
- `src/core/` 负责渲染、人物、碰撞、地图、寻路、输入和音效。车站模块通过 `enter(visit)` 启动场景，使用 `visit.signal` 清理专属资源。
- `src/stations/osaka/layout.ts` 定义区域、楼层、设备和换层通道，`world.ts` 负责地点、脚下高度和检票区判断。修改布局或步行数据后执行 `npm run bake`，一起更新楼板多边形与两份压缩 Recast 导航网格。公共目的地不会借道付费区。
- `rail.ts` 定义 15 个番线与模拟时序，`trains.ts`、`carriages.ts` 管理车辆、站台和车门。静态城市几何按街区优先创建，重复构件实例化，近景按距离和视野裁剪。
- `npm test` 验证词典及地点翻译完整性、语言切换、目的地连通性、所有换层点、Rapier 角色碰撞、北广场开场朝向及前往车站和 Grand Front 的路线。
- `npm run build` 后运行 `npm run check`。需要本机安装 Chrome 和 Edge，可用环境变量 `BROWSERS=chrome` 选择单个浏览器。测试使用空白浏览器配置，检查选站、按需加载、地图、鼠标锁定及连续五次进出场景的资源释放。截图放在 `.cache/screens/`。帧率测试在 4K 下分别转动七个机位，输出帧率、P95 帧时间、渲染尺寸、绘制调用和三角形数。
- `tools/city.py` 从 PLATEAU 的 CityGML 压缩包按需提取局部轮廓，生成 `public/osaka.json`。加 `--detail` 生成 `public/umeda.json` 的建筑面与道路。需要 Python 3.11+ 和 requests。
- 离线生成资源已随仓库提供，不必重新下载。重建步行数据用 `uv run --python 3.12 --with osmium --with shapely --with requests tools/osm.py`，再运行 `npm run bake`。首次需要下载关西 OSM 数据包。
- `uv run --python 3.11 --with bpy==4.5.8 --with numpy==1.26.4 tools/fixtures.py` 导出饮料机、储物柜、巴士与出租车。运行 `uv run --python 3.12 --with numpy --with Pillow --with requests tools/surfaces.py` 重新打包 KTX2 材质。
- 可选角色再生成流程使用 Python 3.11、bpy 4.5.8、NumPy 1.26 和 requests。在项目根目录执行 `python tools/people.py`，然后执行 `node tools/pack.mjs`。脚本会下载 MakeHuman 的 CC0 网格和系统资源，用 Blender 贴合服装，再打包 Meshopt 几何及 KTX2 贴图。常规开发直接使用仓库中的 GLB。

## 资料和署名

远景使用 [大阪市 PLATEAU 2025 城市模型](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 的建筑轮廓、建筑面和道路，局部步道来自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。角色以 [MakeHuman 的 CC0 系统素材](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) 为基础。详见[素材与许可](public/CREDITS.txt)。

空间关系参考 [JR 西日本大阪站构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)、[大阪站广场资料](https://osakastationcity.com/green/)、[大阪市多层步行路线](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)、[阪急](https://www.hankyu-dept.co.jp/honten/map/index.html)、[阪神](https://www.hanshin-dept.jp/hshonten/map/index.html)、[Grand Front Osaka](https://www.grandfront-osaka.jp/about/access/) 和 [Grand Green Osaka](https://umekita.com/floor/) 的公开说明。
