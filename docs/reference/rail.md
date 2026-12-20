# JR 大阪站：站台与列车

[实景校对总览](../osaka-reference.md) · [取舍与标高](../osaka-reference.md#校对原则) · [检票口与站内换乘](station.md)

先按番线确认站台侧、车型、编组和停车方向，再核对车门、排队标记与发车牌。以下为模拟运行的依据，不是乘车时刻表。

## 站台和运行边界

- [JR 西日本构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)及[站点信息](https://eki.jr-odekake.net/premises?id=0610130)：八处检票口、地上 1 至 11 番、地下 21 至 24 番、夹层和西口站内换乘。与[分层站图](https://osakaloop.mi-ktt.ne.jp/wp-content/themes/simple/premises/osaka.pdf)交叉核对。站台与轨道共用曲线；候车位跟随编组的车门，而非统一等间距。
- [こうのとり](https://train.mi-ktt.ne.jp/jrw/konotori/)、[サンダーバード](https://train.mi-ktt.ne.jp/jrw/thunderbird/)和[はるか](https://train.mi-ktt.ne.jp/jrw/haruka/)的车厢资料用于核对门序、端部和车类差异。车长和停车位置经过统一；全 15 番线的发车时刻、车次名、行先、番线归属与车型编组均已对齐 **2026-12-15（周二平日ダイヤ，JR 西日本 2026 年 3 月 14 日修订时刻表）** 实景数据（全天 1,354 班次，模拟钟从 18:18:00 JST 起跳），与站内 3D 进离站实车一一联动。停站与加减速曲线保持统一的 32 秒停靠与 35 秒加减速模型，不代表实时运行或延误。

## 车顶与编组

- 从 [DELI CAFE 窗边的照片 7、8](https://tetsudoulab.com/25shoka-12osaka-eki-cafe/)看，空调罩有弧形端盖，风扇在上，屋面两肩沿车长压筋。参照 [WAU708 罩壳差异](https://ttakewebpage.com/archives/29335848.html)，重画格栅、护网与检修面板，沿每节车两台转向架确定的弦线放置。机组尺寸、支架、天线和线缆走向是外观近似。全站覆盖 14 种真实 JR 西日本主力车型（323 系、223/225-5000 系、221 系 6/8 节、207/321 系、223-2000/225-0·100 系 8/12 节、223/225-6000 系、287 系こうのとり / くろしお、289 系らくラクはりま、683 系 4000 番、281/271 系はるか、HOT7000 系スーパーはくと柴油动车、キハ 189 系はまかぜ / らくラクびわこ 4 号柴油动车、285 系サンライズ瀬戸・出雲），共 43 组番线编组变体；首帧仅预建各番线 18:18 初始实车（15 组），其余车种按进站需求惰性构建并共享 GPU 位姿池与动态车侧/车头方向幕。
- 1、2 番的 323 系按 [JR 西日本技术说明第 5 节](https://www.westjr.co.jp/company/action/technology/technical/pdf/36_3.pdf#page=2)和[森之宫编组表](https://4gousya.net/line/8316.php)给 2、5、8 号车装单臂弓，2 号车另带折叠备用弓。6、7 番用 [321 系](https://www.rail.ac/jr/car/321/table.html)的双弓车排列，4 番按[宝塚线四节编组](https://4gousya.net/line/8317.php)的 [223 系 6000 番](https://jrrollingstock.travel.coocan.jp/Urban/223-6000~jp.html)重联。两者在这里都不模拟东西线双弓升起。
- 5、8、9、10 番按[网干编组表](https://4gousya.net/line/8311.php)区分 [225 系](https://jrrollingstock.travel.coocan.jp/Urban/225-0~jp.html)和 [223 系](https://jrrollingstock.travel.coocan.jp/Urban/223-2000~jp.html)，12 节车在 8、9 号车间重联。22、23 番参考[奈良六节编组](https://4gousya.net/line/8315.php)的 [221 系](https://www.kanorail.com/221/221kei.htm)，3、6 号车带弓。
- 3 番的 [287 系](https://www.itreni.net/jnrkeishikipage/ec/jrec287.html)按福知山 4+3 节编组表现，前位除霜弓收起。11 番的 [683 系 4000 番](https://jrrollingstock.travel.coocan.jp/intercity/683-4000~jp.html)使用九节固定编组，在サハ682上布置单臂弓及高压设备。这两组特急每节一台集中式空调。21、24 番的[はるか](https://www.itreni.net/jnrkeishikipage/ec/jrec281.html)取 281 系 6+3 编组，2、5、9 号车为动车，其余车顶带 JR 字样。两条轨道的 1 号车都在京都端，站台车号、队列与屏蔽门随之调整，未模拟 271 系增结车。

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
- [JR 足下引导说明](https://www.westjr.co.jp/company/action/service/voice/2019/0302.html)、[樱桥口一侧的条纹](https://yatatetsu.hatenablog.com/entry/16411899)、[1 番候车分色](https://kansai-norikae.com/osaka-station-track1/)及 [2 番的方格与圆圈、三角形](https://kansai-jruser.com/archives/osaka-boarding-position2021.html)用于区分红色环状线、绿色大和路方向和蓝橙两色的机场、和歌山方向。1 番电子牌按[西九条、新今宫方向](https://kansai-jruser.com/archives/52002943.html)显示。3–10 番线同步升级为 JR 神户/京都线蓝橙（`A`）与 JR 宝塚线黄色（`G`）双列脚印排队带及黄色 `降車エリア` 降车区，并保留原有乘车位置标号。各色地贴按现场样式绘制，踏印列数和标记分界为近似。
- **站台候车室、站台亭、特急座席 LED 与安全标牌**：按 [JR 西日本大阪站构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf) 在 3/4、5/6、7/8、9/10、11 及梅北 21/22、23/24 番七座岛式站台安全净空内实装空调玻璃候车室（内配木质长椅与照明），于 5/6 番增设 `7-Eleven Heart-in`、7/8 番增设 `麺家・キヨスク` 站台亭，全 8 座站台各配 2 组 `CURICO / ICOCA` 饮品自动贩卖机与三分类回收箱；将动态先发/次发特急座席 LED 扩展至 3 番（こうのとり / スーパーはくと / はまかぜ）、21 番与 24 番（はるか / くろしお，保留 11 番雷鸟号及 21 番机场门楣）；在 1/2 番 4 号车与 6/7 番 5 号车加挂 JR 西日本终日粉色 `女性専用車` 吊牌，全 15 番线轨道道床净空侧增设 `停止位置目標` 编组标牌；梅北地下 21–24 番立柱方向条扩展至 `+X`/`-X` 双面（`-X` 侧悬高于红色紧急按钮箱上方）。候车室、售货亭及贩卖机里程位置避让全部楼梯、电梯与发车屏视锥，为按净空比例的近似配置。
