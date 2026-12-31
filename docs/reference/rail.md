# JR 大阪站：站台与列车

[实景校对总览](../osaka-reference.md) · [取舍与标高](../osaka-reference.md#校对原则) · [检票口与站内换乘](station.md)

先按番线确认站台侧、车型、编组和停车方向，再核对车门、排队标记与发车牌。以下为模拟运行的依据，不是乘车时刻表。

## 站台和运行边界

- [JR 西日本构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)及[站点信息](https://eki.jr-odekake.net/premises?id=0610130)：八处检票口、地上 1 至 11 番、地下 21 至 24 番、夹层和西口站内换乘。与[分层站图](https://osakaloop.mi-ktt.ne.jp/wp-content/themes/simple/premises/osaka.pdf)交叉核对。站台与轨道共用曲线；候车位跟随编组的车门，而非统一等间距。
- [こうのとり](https://train.mi-ktt.ne.jp/jrw/konotori/)、[サンダーバード](https://train.mi-ktt.ne.jp/jrw/thunderbird/)和[はるか](https://train.mi-ktt.ne.jp/jrw/haruka/)的车厢资料用于核对门序、端部和车类差异。车长和停车位置经过统一；全 15 番线的发车时刻、车次名、行先、番线归属与车型编组均已对齐 **2026-12-15（周二平日ダイヤ，JR 西日本 2026 年 3 月 14 日修订时刻表）** 实景数据（全天 1,354 班次，模拟钟从 18:18:00 JST 起跳），与站内 3D 进离站实车一一联动。停站与加减速曲线保持统一的 32 秒停靠与 35 秒加减速模型，不代表实时运行或延误。

## 车顶与编组

- 从 [DELI CAFE 窗边的照片 7、8](https://tetsudoulab.com/25shoka-12osaka-eki-cafe/)看，空调罩有弧形端盖，风扇在上，屋面两肩沿车长压筋。参照 [WAU708 罩壳差异](https://ttakewebpage.com/archives/29335848.html)，重画格栅、护网与检修面板，沿每节车两台转向架确定的弦线放置。机组尺寸、支架、天线和线缆走向是外观近似。全站覆盖 15 种真实主力车型（323 系、223/225-5000 系、221 系 6/8 节、207/321 系、223-2000/225-0·100 系 8/12 节、223/225-6000 系、287 系こうのとり / くろしお、289 系らくラクはりま、683 系 4000 番、281/271 系はるか、HOT7000 系スーパーはくと柴油动车、キハ 189 系はまかぜ / らくラクびわこ 4 号柴油动车、JR 东海 HC85 系ハイブリッドひだ 25 号 4 节 2+2 混合动力特急、285 系サンライズ瀬戸・出雲），共 43 组番线编组变体；首帧仅预建各番线 18:18 初始实车（15 组），其余车种按进站需求惰性构建并共享 GPU 位姿池与 4 槽位动态车侧/车头方向幕（[trainSigns.ts](../../src/stations/osaka/rail/trainSigns.ts)）。1 番线深夜阪和线直通（日根野/東岸和田/鳳）统一使用 225-5000 系 8 节编组，不再误配环状线专用 323 系。
- 列车方向幕按 JR 西日本真实车侧/车头制式分 4 槽位绘制并按编组车号独立映射：1 番内环 `関空・紀州路快速` 1–4 号车与西车头显白底蓝带 `[S]`+`✈ 関空快速 | 関西空港`、5–8 号车与东车头显白底橙带 `[R] 紀州路快速 | 和歌山/御坊/海南`；2 番外环 `関空・紀州路快速` 改显环状线 `[O]`（不显飞机与关空）；1 番 `区間快速`（`加茂／五条`、`奈良／五条`、`奈良／高田`）1–4 号车显 `[Q]`、5–8 号车显 `[T]`；9/10 番 12 节 `新快速`（`米原／敦賀`、`湖西経由 敦賀`）1–8 号车与 9–12 号车分显对应终到站并按经由标注 `[A]`/`[B]`；11 番 `サンライズ瀬戸・出雲` 西 6 节显出雲、东 6 节显瀬戸；特急车侧标注 `グリーン車`/`指定席`/`自由席`，流线型特急车头改用紧凑居中幕，281 系 `HARUKA` 去除冗余顶幕仅保留车鼻印字；HC85 系采用白银车身 + JR 东海橙色色带（`#f37021`）+ 暖橙座椅 + 零受电弓 2+2 车顶布局。
- 1、2 番的 323 系按 [JR 西日本技术说明第 5 节](https://www.westjr.co.jp/company/action/technology/technical/pdf/36_3.pdf#page=2)和[森之宫编组表](https://4gousya.net/line/8316.php)给 2、5、8 号车装单臂弓，2 号车另带折叠备用弓。6、7 番用 [321 系](https://www.rail.ac/jr/car/321/table.html)的双弓车排列，4 番按[宝塚线四节编组](https://4gousya.net/line/8317.php)的 [223 系 6000 番](https://jrrollingstock.travel.coocan.jp/Urban/223-6000~jp.html)重联。两者在这里都不模拟东西线双弓升起。
- 5、8、9、10 番按[网干编组表](https://4gousya.net/line/8311.php)区分 [225 系](https://jrrollingstock.travel.coocan.jp/Urban/225-0~jp.html)和 [223 系](https://jrrollingstock.travel.coocan.jp/Urban/223-2000~jp.html)，12 节车在 8、9 号车间重联。22、23 番参考[奈良六节编组](https://4gousya.net/line/8315.php)的 [221 系](https://www.kanorail.com/221/221kei.htm)，3、6 号车带弓。
- 3 番的 [287 系](https://www.itreni.net/jnrkeishikipage/ec/jrec287.html)按福知山 4+3 节编组表现，前位除霜弓收起。11 番的 [683 系 4000 番](https://jrrollingstock.travel.coocan.jp/intercity/683-4000~jp.html)使用九节固定编组，在サハ682上布置单臂弓及高压设备。这两组特急每节一台集中式空调。21、24 番的[はるか](https://www.itreni.net/jnrkeishikipage/ec/jrec281.html)取 281 系 6+3 编组，2、5、9 号车为动车，其余车顶带 JR 字样。两条轨道的はるか 1 号车都在京都端，站台车号、队列与屏蔽门随之调整，未模拟 271 系增结车。

## 站台上屋与架线

- 对照[玻璃雨棚装设前后](https://saitoshika-west.com/blog-entry-1417.html)、[灯管、管线和支架特写](https://saitoshika-west.com/blog-entry-1525.html)与[连络桥咖啡店窗外](https://tetsudoulab.com/25shoka-12osaka-eki-cafe/)，在大屋顶下保留 1、2 番的露空段，3 至 6 番约一半、7 至 10 番近八成的区间有玻璃覆盖。靠近连络桥的板缝、排水边、旧钢梁、并排灯管与线缆槽均为独立构件。在玻璃之外保留起拱的浅色膜屋顶，两侧略向上翘。结合[西口延伸段实景](https://saitoshika-west.com/blog-entry-6937.html)单独处理西端与 11 番挡风墙。分界和梁柱间距为照片推定，未按支座逐个测量。
- [JR 西日本《データで見る JR 西日本 2025》架线方式图](https://www.westjr.co.jp/company/info/issue/data/pdf/data2025.pdf#page=67)列举大阪环状线采用双组简单链形悬挂。1、2 番各设两组承力索、吊弦和接触线，其余高架按单组简化。按单车两端转向架校核受电弓与偏移接触线的交点。高架桥外以共用门形架替代车道中间的细柱，东侧在环状线与干线分开后分成两跨。
- [梅北开通时的照片](https://news.railway-pressnet.com/archives/49786)与[站台实拍](https://rail.hobidas.com/feature/431194/)中，站台内缘的线灯连续，22、23 番轨道之间有低墙与间隔混凝土墩，仍能看见对面列车。低净空下用贴顶短吊架、蓝色绝缘件与扁平导电条表现，不据此推断完整供电制式。

## 环状线一二番站台

- 用户第二张现场照片用于校对站名灯箱：窄黑框、暖白底、蓝色 JR 和「阪」、大字「大阪」、假名与 Ōsaka、底部红色邻站带。面向 1 番的箭头指福岛，反面的箭头指天满。站名牌不再沿用其他番线的蓝底模板。桥下一处独立悬挂、五处柱旁布置是模型内的配置，不是现场数量普查。
- 第三张照片用于校对两台发车屏之间的绿面钟、独立支架、横向双筒灯、格栅吊顶、摄像头和广播音箱。朝京都方向看，左为 2 番外环、右为 1 番内环；反向观察时数字仍靠各自轨道一侧。内环栏头的线路标记和机场图示说明方向，五行发车信息直接取自 [timetable.ts](../../src/stations/osaka/rail/timetable.ts) 的 2026-12-15 平日真实时刻（含普通、関空・紀州路快速、区間快速、大和路快速及樱岛直通普通，分别对应 `○1～8` 与 `△1～8` 乘车位置），不复刻拍照产生的 LED 扫描断带。
- 桥下装饰板止于梯井，在大屋顶下保留露空和钢梁。柱身箭头按实际模型梯口和阅读面决定，门边警示图贴在固定箱体上，不跟随玻璃门移动。设备安装高度、杆距、灯位、文字排版和标贴图案为近似。两张参考照片未纳入运行资源。

## 发车标与候车列

- [高架月台各型发车标](https://kansai-jruser.com/archives/51885968.html)、[2024 年停靠显示](https://kansai-jruser.com/archives/osaka-this-train.html)及 [2025 年的 9、10 番实拍](https://kansai-jruser.com/archives/osaka-rakuraku-harima-for-kyoto.html)用来区分两面板的站台号和箭头。1、2 番分列；3 至 10 番以岛式站台合并四行，列车到达后在乘车位置栏交替显示「停車中」和 This Train。上行经由湖西线往敦贺/近江今津方向（8–11 番）标注「湖西経由 / via Kosei」，下行列车不显示。11 番另有三行真实特急时刻与[各车厢乘车口显示器](https://kansai-jruser.com/archives/osaka-thunderbird-for-tsuruga.html)，按实际次发列车编组（如 18:24 こうのとり 22 号 7 节、18:42 サンダーバード 43 号 9 节）显示先发/次发车名、时刻、行先、车号与席别（1 号车绿色车厢，超出编组车位留空 `---`）。
- [地下站牌照片](https://kansai-jruser.com/archives/osaka-track21-24-electric-bulletin-board.html)和 [22、23 番的相互提示](https://kansai-jruser.com/archives/osaka-for-kyuhoji-track22.html)：圆角双板，时钟在大阪东线一侧。21、24 番按真实平日时刻混排「特急はるか」「特急くろしお」「特急らくラクやまと」（如 18:18 21 番实车为 287 系海洋绿涂装くろしお 23 号白浜行，18:33 为 281 系はるか 49 号关西空港行）。22、23 番混排 6 节普通久宝寺行（`白△3～8`）与 8 节直通快速奈良行（`白△1～8`），对面站台发车的行单独标明番线。所有站台屏、检票口 5 联大屏及阪急大阪梅田站 3 线路（798 班次，阪急 2025-02-22 平日修订版）均由同一份真实时刻表驱动，不读取在线实时接口，不伪造延误。
- [JR 足下引导说明](https://www.westjr.co.jp/company/action/service/voice/2019/0302.html)、[樱桥口一侧的条纹](https://yatatetsu.hatenablog.com/entry/16411899)、[1 番候车分色](https://kansai-norikae.com/osaka-station-track1/)及 [2 番的方格与圆圈、三角形](https://kansai-jruser.com/archives/osaka-boarding-position2021.html)用于区分红色环状线、绿色大和路方向和蓝橙两色的机场、和歌山方向。1 番 `△1–4` 保留 `[S][R]` 与 `関空快速 / 快速`，`△5–8` 仅显橙色 `[R]` 与 `紀州路快速 / 快速`（不再标注已于 2019 年改经大阪东线的 `直通快速`）；环状线吊挂 LED 案内板与 `E` 实时时刻面板对 `関空・紀州路快速` 同步呈现蓝橙双色种别标。1 番电子牌按[西九条、新今宫方向](https://kansai-jruser.com/archives/52002943.html)显示。3–10 番线同步升级为 JR 神户/京都线蓝橙（`A`）与 JR 宝塚线黄色（`G`）双列脚印排队带及黄色 `降車エリア` 降车区，并保留原有乘车位置标号。各色地贴按现场样式绘制，踏印列数和标记分界为近似。
- 三类标记各自有用途。[足下导向](../../src/stations/osaka/rail/boardingArt.ts)保留车种专用固定标记；3 番指七辆こうのとり、11 番九辆サンダーバード、24 番九辆はるか。错开车门时，[LED](../../src/stations/osaka/rail/platformMarkers.ts)显示最近的实际乘车口方向和距离；[候车队列](../../src/stations/osaka/rail/platformQueues.ts)只在可连续步行的站台面调整，不穿梯井。9 番使用 12 辆的完整编号。22 番直通快速八辆的白三角 1、2 在车挡方向，不动六辆车和八辆车共同的 3–8 号乘车位；23 番模拟表只有六辆普通列车。
- [JR はるか座位图](https://www.jr-odekake.net/railroad/train/haruka/)中 1 号车朝京都；[JR くろしお编组](https://www.jr-odekake.net/railroad/train/kuroshio/)的基本六辆 287 系则朝白浜。[交通新聞社车厢图](https://www.kotsu.co.jp/products/files/pdf/1bdbfdb344f9b4e45f877d9dc74c90b68062857d.pdf)显示 4 号车有两个乘降口；同一编组使用七处开口而非九辆はるか的十六处。共用 [rail.ts](../../src/stations/osaka/rail/rail.ts) 的编组、车门与停车基点，未模拟车辆临时替换和停车误差。

## 站台门与候车

- [JR 西日本 2026 年度计划](https://www.westjr.co.jp/press/article/2026/04/09/items/260409_00_press_homesaku_shiyoukaishi.pdf)的 3、4 番不是已使用清单。结合 [11 月底实装记录](https://ycs3120.com/feature/platform-doors/jr-west/)及[标注 12 月 14 日的 3、4 番画面](https://www.youtube.com/watch?v=npqgsv3sesM)未见绳门，按未启用处理，轨侧仍禁入。1、2、6、7 番为滑动门；[5、8 番](https://ycs3120.com/platform-doors/7213/)保留主辅机箱、五根红黄绳和错位的东端，八辆停车不升起外端绳组。
- [21 番](https://ycs3120.com/platform-doors/16483/)按十组 C/A/A/A/C 全高可变门建模，固定框外留两端收口。50 面竖屏、上方先发与次发 LED、状态灯及滑门均按同一帧更新。位置随车门变化，不贴固定九辆地标；开合时显示警示。门组宽度、行程与曲线分段按模型缩放。车厢和轨道不开放。
- [JR 3D 构内图](https://3dmap.jrnc.jp/JRW/mobile/#/osakaumekitaja/poi/20260)的待合室只有 11 番西侧一处。[早晚期照片及目录](../../references/osaka/01_osaka-station-city/jr-osaka-station/README.md)支持南向玻璃墙东端开门、两排对座、木格栅、东邻电话与充电位；西端旧门没有当前开放证据。其余岛按开放候车区绘制，保留原有区域 ID。1、2 番老画面上的 Kiosk 未在 [Daily Service Net 名录](https://www.dailyservice.co.jp/shop/map?type=osaka)确认，不标为在营，也不能由此断言已拆。
- [站台座位](../../src/stations/osaka/rail/platformSeating.ts)分 41 组独立椅和 48 组柱旁椅，另有 11 番室内 30 席。每席有独立朝向和起身点，车站地图按候车区、座椅组搜索。实走包括 11 番室内和 1 番开放座位各等一班车、起身继续导航，以及从柱旁设备位置坐下后查询车次。座椅数量、桌架间距与非结构细节为模型布局，不是现场清点。
- [JR 分层图](https://eki.jr-odekake.net/premises?id=0610130)可核对 11 处高架 AED 的分区：1、2 番西东各一，3 至 10 番各岛中央与东侧各一，11 番东侧一。中央柜位于直达扶梯与连络桥步梯之间。18 组自贩机和分类回收箱、立柱与站务设施的 107 组按钮及通话设备均可独立查找，未把无操作面的报警灯作一处设备。11 番粉色冰淇淋机与白色饮料机并列。主机柜安装面、设备数量和里程为按照片、结构及净空估算，不代表现场应急指引。
- [横向盲道](../../src/stations/osaka/rail/boardingArt.ts)按梯口、电梯、井道与站台实际边线生成。八岛合计 1,958 块方向与警示砖。运营设施包括站务室、排烟核心、ITV 确认屏、出发反应标识与凸镜，员工区域保留实墙与门禁。

## 站台上方和信号

- 在 [platformRoof.ts](../../src/stations/osaka/rail/platformRoof.ts) 将 **11 番西段（`x∈[-181,-147]`）** 原灰色实墙重建为钢化透明挡风玻璃幕墙 + 下段磨砂安全带 + 拉丝铝踢脚板配 JR 蓝带 + 碳灰/铝 H 型竖梃 + 连续顶部线形 LED 暗槽；为东西延伸段（`|x|>88`）补齐外延发光站名灯箱、双面车号灯箱（1/2/3/11/12 号车）、黄黑斜纹端头安全门与红灯、站外独立 **6 座不锈钢 FR 排烟立管（`排煙縦ダクト`）**（3/5/7/9 番西端 + 5/7 番东端，均位于非步行端外且距车身 `>=2.16 m`）；全站雨棚檐下补齐穿孔钢板电缆桥架 + 捆扎线管、檐口矩形天沟及立柱 `+X` 侧雨水管；3F 连络桥下（3–11 番）新增微孔暖白声学吊顶块 + 线性 LED 与桥缘收口梁（净避 `B3–B11` 电梯井与扶梯口）。
- 在 [overheadLine.ts](../../src/stations/osaka/rail/overheadLine.ts) 与 [trains.ts](../../src/stations/osaka/rail/trains.ts) 实装全 15 股道 **30 座由 `trainState(t, time)` 实时驱动的 JR 西日本三灯位出发/场内信号机**（严格遵循上绿 G / 中黄 Y / 下红 R 垂直序、`1出..24出` 与 `1場..24場` 编号牌、高架门架吊架与检修走道、地下隧道口悬臂安装）及道床基础设施（咽喉区电动转辙机 `転てつ機`、轨间阻抗联结器 `インピーダンスボンド`、东海道 `556.3–556.5 km` / 环状线 `0.0 km` 公里标、东西引桥声屏障与 1 番线南侧外缘隔音栏板）。
- 在 [station.ts](../../src/stations/osaka/station/station.ts) 为大屋顶（`Dome roof` 严守 `180×41.62×101.44 m` 包络）补齐东西 `x=±88` 山墙端斜向抗风 X 桁架、浅蓝玻璃抗风檐板、铸钢球形节点、天窗横梃与下弦双排高棚 LED 泛光灯阵；为南侧巨柱（`z=52.4, |x|∈[22..88]`）补齐抗震铰支座、横向抗风连系梁、集水斗与 14 根 Ø0.34 m 拉丝钢雨水管、混凝土柱墩及黄黑钢管轨侧防撞护笼。
- **2026-12-31 细节补完（Wave 6）**：[railCabs.ts](../../src/stations/osaka/rail/railCabs.ts) 与 [railInteriors.ts](../../src/stations/osaka/rail/railInteriors.ts) 为 223/225/321/323/287/289/683 系增设 3D 先頭車間転落防止幌、281/HOT7000 专属流线车头、车钩/电气连接器/V 型排障器、车顶头灯与方向联动头尾灯光晕，以及近景车厢 WEST VISION 双 17 寸屏、磨砂袖仕切、中吊广告与优先座黄扶杆（`distantCars` 保持轻量单次绘制）；[trains.ts](../../src/stations/osaka/rail/trains.ts) 与 [overheadLine.ts](../../src/stations/osaka/rail/overheadLine.ts) 补齐高架梯形碎石道床、曲线护轨、预制电缆槽、ATS-P 地上子与站台下避险凹槽，全站绝缘子统一复用 `LatheGeometry` 陶瓷件并新增 3–11 番复链形辅助承力索、DC 1500V 馈电线、配重张力调整装置、出发信号机遮光筒/光晕与三点式进路表示器；[platformRoof.ts](../../src/stations/osaka/rail/platformRoof.ts)、[platformAmenities.ts](../../src/stations/osaka/rail/platformAmenities.ts)、[ropeDoors.ts](../../src/stations/osaka/rail/ropeDoors.ts)、[screenDoors.ts](../../src/stations/osaka/rail/screenDoors.ts) 与 [platformBoards.ts](../../src/stations/osaka/rail/platformBoards.ts) 补齐 1–11 番东西段 PA 广播、球形 CCTV、柱面紧急停止按钮、4 屏车长 ITV、落地雨水管、立体站台缘与橡胶梳齿、5/8 番圆柱绳门张力接头、21 番全高屏蔽门倒角顶冠/感应器/红框紧急手动解锁柄以及全站发车牌 45° 抗震斜撑吊架。设备尺寸、灯位密度与信号相位切换阈值为比例近似。
