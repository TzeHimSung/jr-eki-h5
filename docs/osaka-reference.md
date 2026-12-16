# 大阪站与梅田：实景校对记录

基准日取 2026-12-15，漫游时间从当地 18:18 开始。永久建筑、已开放道路、常设商铺和在建围挡优先于效果图。旧照片只用于辨认未改动的部分，短期装饰、节庆摊位和活动广告不作为固定场景。公开资料之间有冲突时，营业状态和楼层以运营方为先，外轮廓以建筑数据为先，步行连接以出入口图和已开放步道为先。

这不是导航产品，也不是对每个柱位的实测。图上的开口、栏杆、地面和碰撞使用同一局部米制坐标系。为使跨层漫游连续，地面为 0 米，B1、2F、3F、5F 依次归一化到 −6、6、12、18 米；夹层和分段楼梯还使用 3 米平台。建筑外轮廓、实测高度、设计尺寸和游戏中的楼层标高是不同概念。

## 数据基底

- [大阪市 2025 年度 PLATEAU](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 提供建筑与道路几何、立面 UV 和外观图集。保留 LOD2 多边形的内环。对有实景重建的裙楼，按单栋建筑 ID 截去相应部分，保留可用的屋顶和高层。
- [OpenStreetMap](https://www.openstreetmap.org/copyright) 的 [Geofabrik 关西数据](https://download.geofabrik.de/asia/japan/kansai.html) 截至 2026-12-13。使用步道、楼梯、过街、站台、轨道、道路、绿地、水面和街具位置。并非每条原始线都能通行；不把旧建筑、桥下车行道或水面算作相邻人行层。参照[大阪市多层步行网络](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)校对接续关系。
- 站内和商业区的实景照片作为观察依据，没有将摄影作品、商场广告或官方楼层图贴进场景。看板、陈列、灯箱和示意图由程序绘制。城市外观图集来自上述 PLATEAU 数据。网格和素材来源详见 [CREDITS](../public/CREDITS.txt)。

## 行走边界

- 阪急大阪梅田站南面的东端按 PLATEAU `bldg_8e4695fb` 街角折线退让。2F 站厅面、玻璃、檐口和结构柱一起收回，留出 JR 东侧高架曲线；不把人行层一直铺进 10、11 番的列车运行空间。
- 地下街、连桥、地面路缘和楼梯口都从合并后的铺地边线找出真正悬空的部分。两侧都有地面的连接口不重复立墙。西口楼梯在较短的 1、2 和 11 番站台形成缺口，站端围栏不能横穿楼梯。斜向夹层需留足梯口全宽。站台边的等车位置与禁止进入的轨道之间保留净空。
- `npm run routes` 检查烘焙的公共与站内路线。另用 `npm run grid` 按 0.5 米间距采样可站立处，并连接相邻采样点，在离地 0.56、1.07 和 1.59 米处检测场景实例的局部包围体。同时沿梯段纵横取样，在最低可过人的横断面查底板，并贴着实体外缘及拐角检查站牌、门框等突起物。这样的检查包括远离导航线的区域；不等于逐个三角形、动态行人或任意相机角度的实测。

## 大阪站

- [JR 西日本构内图](https://www.jr-odekake.net/station/img/premises/0610130.pdf)及[站点信息](https://eki.jr-odekake.net/premises?id=0610130)：八处检票口、地上 1 至 11 番、地下 21 至 24 番、夹层和西口站内换乘。与[分层站图](https://osakaloop.mi-ktt.ne.jp/wp-content/themes/simple/premises/osaka.pdf)交叉核对。站台与轨道共用曲线；候车位跟随编组的车门，而非统一等间距。
- [こうのとり](https://train.mi-ktt.ne.jp/jrw/konotori/)、[サンダーバード](https://train.mi-ktt.ne.jp/jrw/thunderbird/)和[はるか](https://train.mi-ktt.ne.jp/jrw/haruka/)的车厢资料用于核对门序、端部和车类差异。车长和停车位置经过统一，车辆、发车间隔及屏蔽设施动作是模拟值，不是营运时刻表。
- [大阪站城屋顶与尺度](https://osakastationcity.com/10th/numbers/)、[北广场](https://osakastationcity.com/green/atrium/)、[时空广场](https://osakastationcity.com/green/toki/)和[双面 175 英寸 O-Vision 说明](https://www.jcomm.co.jp/wp/wp-content/themes/original-theme/assets/pdf/osc/01_atrium.pdf)：北侧错位入口、中央挑空、两侧上行和较低的下行扶梯、20° 大屋顶与约 66 米最高点。
- [箔一的金银钟资料](https://www.hakuichi.co.jp/news/release/detail.php?id=362)、[乃村工艺社改造记录](https://www.nomurakougei.co.jp/achievements/page/toki-no-hiroba-renewal/)和[LUCUA](https://www.lucua.jp/about/)：金钟在北、银钟在南；四根灯柱与场景时钟联动，南入口使用更新后的 LUCUA SOUTH 与大丸标识。
- 站内商铺参考 [Eki Marche](https://osaka.ekimaru.com/floor)、[LUCUA 东楼](https://www.lucua.jp/en/floormap/lucua_2_en.html)、[LUCUA 1100](https://www.lucua.jp/en/floormap/lucua1100_2_en.html)、[大丸 1F](https://www.daimaru.co.jp/umedamise/floor/1f.html)、[2F](https://www.daimaru.co.jp/umedamise/floor/2f.html)和[バルチカ03](https://barchica03.com/floorguide/)。对应楼层、经营类别与主要朝向，不保证每个柜位和门宽完全相同。
- [大阪 City Bus 站点](https://bus.osakametro.co.jp/bus_stop/)、[西日本 JR 巴士站点](https://nishinihonjrbus.co.jp/express/bus_stop/osaka/01.php)和[总站步行照片](https://scroll-map-japan.com/jr_osaka_bus_terminal/)用于区分南侧市巴士、出租车回车区和北侧高速巴士。车辆遵循左行，停车线和让行按模拟相位演算，不连接实况。

### 检票口与通道

- 以 [JR 西日本营业项目](https://eki.jr-odekake.net/top?id=0610130)和[现行站内图](https://eki.jr-odekake.net/premises?id=0610130)区分设备。对照 [2026 年中央口实拍](https://osaka-news.jp/sightseeing/jr-osaka-shinkansen-shinosaka/)和[御堂筋口实拍](https://osaka-news.jp/sightseeing/midousujiguchi-shinosaka/)，两处均把纸票通道放在北侧。中央口对面为售票与旅游问讯大厅，闸侧另有售票和取票设备；御堂筋通道两端均设绿色售票机，南端另有取票机。樱桥口、连络桥口、西口和梅北地下口也有绿色售票机，只在梅北地下口表现「プラス」机。南口和 Eki Marché 大阪口不沿用同一排售票设备。柜内面板是静态绘制，不提供售票服务。
- [各口照片](https://kaisatsugazo.net/osaka.html)、[闸机近景](https://ja.ysrl.org/atc/case.php?org=westjr)、[JR 西日本更新公告](https://www.westjr.co.jp/press/article/items/260130_00_press_shinkaoninsho.pdf)和[设备位置图](https://tetsudo-ch.com/13021883.html/2)：南口使用 IC 通道，连络桥口和梅北地下口表现 2026 年 3 月更换后的低矮设备外形，不放旧式通道拱门。仅有外观和通行动画，不接入任何采集或识别功能。游戏每条检票线保留 8 个能让角色通过的间隙，台数、间距和分组不是设备普查。
- [大阪站图像集](https://www.osakadesign.com/shinosaka/osaka_photo/index.html)用于比对铺地、柱脚与灯槽；中央口牌面优先采用[2026 年会场指引第 65 页](https://www.tanabeconsulting-group.com/cms/wp-content/uploads/2026/06/140120260601556903.pdf#page=65)。结合[从闸内和闸外拍摄的照片](https://osaka-news.jp/umeda-guide/osaka-station/)，分开进站主牌和黄色出口牌。模拟列车分组显示于发车屏，不照抄照片中的时刻。
- 西口闸内候车区对照 [JR 西日本设计访谈](https://www.westjr.co.jp/company/info/issue/bsignal/23_vol_199/rail/)、[土木学会关西支部项目资料第 27 页](https://www.jsce-kansai.net/wp-content/uploads/2025/02/gijutsu2024-2.pdf#page=27)和[松下照明实绩](https://www2.panasonic.biz/jp/works/led/region/detail/id/721190000/)。深色石柱发光格栅取意淀屋桥、天神桥、水晶桥、戎桥。[开通现场照片](https://www.watch.impress.co.jp/docs/topic/1486781.html)也用于比对梅北地下口错层圆盘灯及分片吊顶。柱网、灯数及构件尺寸按现有楼梯和净空近似布置。
- [2026 年 JR 站内屏规格图第 1–6 页](https://www.jr-ad.net/wp-content/uploads/2021/03/jrw_01_ds_01jad.pdf)分别为 LUCUA 前 30 面、中央口 12 面、南口 10 面、樱桥口 13 面、连络桥口 16 面、西口 12 面；其中西口用现有艺术柱的 65 英寸竖屏，其他为 70 英寸。[御堂筋口布置图](https://nanayou-k.co.jp/assets/img/ad/pdf/JR-DSmidosujiguchi.pdf)另有 21 柱 42 面。[中央 M2 南侧](https://nanayou-k.co.jp/assets/img/ad/pdf/JR-cm2j6.pdf)、[北侧](https://nanayou-k.co.jp/assets/img/ad/pdf/JR-cm2nj.pdf)为组合海报；[Eki Marché 发布资料](https://prtimes.jp/main/html/rd/p/000000078.000095753.html)用于比对闸内约 4.5 × 1 米的横屏。这里校对的是物理载体，不是特定时刻的广告。图案与旅行海报为项目原创，未将实拍照片或广告视频打包。竖屏按照 15 秒时段循环，西口每轮 6 分钟的前 1 分钟显示动态艺术，御堂筋口采用 3 分钟短轮。轮播次序为模拟。

### 樱桥口与中央口之间的 M2

[JR 西日本 Daily Service Net 分层目录](https://www.dailyservice.co.jp/shop/map?type=osaka)和[带位置标记的中二层图](https://www.dailyservice.co.jp/shop/detail/4908)用于核对检票内横向通道。沿北侧由西向东为 [A-1 Bakery](https://www.dailyservice.co.jp/shop/detail/5469)、[Heart-in](https://www.dailyservice.co.jp/shop/detail/4908)、[麺亭しおつる](https://www.dailyservice.co.jp/shop/detail/4538)和[おにぎり家一粒](https://www.dailyservice.co.jp/shop/detail/5478)。南侧由西向东为 [mini らぽ PLUS+](https://www.dailyservice.co.jp/shop/detail/4737) 与 [BAGEL & BAGEL](https://www.dailyservice.co.jp/shop/detail/4743)。3 号位未列店名，不据此推断实际空置或装修。8 号位在御堂筋一侧，不搬到这条通道。这里按傍晚营业状态表现面向走道的店头，柜深、食品和陈设为近似；不模拟交易和营业时间变化。

### LUCUA 东馆

- [官方 1F 图](https://www.lucua.jp/en/floormap/lucua_1_en.html)与[2F 图](https://www.lucua.jp/en/floormap/lucua_2_en.html)：一楼北侧六家店、面向站内的三个柜位；UNITED ARROWS 的两段橱窗之间留出向北出馆的通道。两组扶梯对齐楼上的店内通道。二楼以北另有一条连接中庭与钟琴广场的公共廊道，按 w974021327 保留。形状、店宽和两组扶梯的长度按既有楼板和通行净空调整，并非测绘。南面开口、字牌与悬屏参考[从中央口到一楼的照片](https://osaka-news.jp/life/osaka-lucua-and-lucua1100/)。
- 一楼橱窗参考 [UNITED ARROWS](https://www.lucua.jp/shopguide/id18.html)、[Garland of Dew](https://www.shuken.jp/works/shop/5154/)、[Davines](https://www.lucua.jp/shopguide/id1085.html)、[IL BISONTE](https://www.ilbisonte.jp/shops/stockdata?c=lucuaosaka)、[ARTIDA OUD](https://www.artidaoud.com/lucuaosaka)、[CONVERSE TOKYO](https://www.lucua.jp/shopguide/id726.html)、[ajew / A SCENE](https://ima-ima.com/works/ajew-a-scene/)、[LADURÉE](https://www.lucua.jp/shopguide/id945.html)与 [Daniel](https://www.lucua.jp/shopguide/id27.html) 的店铺或内装资料。只表现公开店面和可见货架，无店内漫游；商品和陈列是自绘近似。

### 钟琴广场

- 使用 [2F 东侧广场平面图第 3 页](https://www.jcomm.co.jp/wp/wp-content/themes/original-theme/assets/pdf/osc/02_carillon.pdf#page=3)的 5 × 5 米活动区、座沿、花箱及四台电梯的门厅位置，对照[大阪站城介绍](https://osakastationcity.com/green/carillon/)与[御堂筋北口方向的实拍](https://osaka-station.net/archives/417)。钟塔按 OSM [n3551327411](https://www.openstreetmap.org/node/3551327411) 放在室外广场，底座斜转 45 度，四面钟保持同一站内时间，金属悬臂挂 13 口钟。底座外缘、总高和装饰比例由照片估计；电梯为外观，不增加未经核对的停层或垂直路线。
- 北侧廊道 w974021327 经 w548973590 接阪急，w850398035 向友都八喜，w496684940 和 w974021328 由钟西侧折返店内；修掉旧连廊在茶饮店内残留的一段玻璃栏杆。铺地与收边参考[广场实景](https://umeda-burabura.com/gourmet/cafe/starbucks-lucua-2f/)，商场上方的玻璃及橱窗为远景模拟。
- [茶饮店位置](https://www.openstreetmap.org/node/14026329297)与[门面、室外座位照片](https://rurubu.jp/andmore/article/16253)用来定位东向入口。[开业资料](https://digitalpr.jp/pdf.php?r=55667#page=2)给出面积 133.22 平方米、当时 28 席；模型以该面积约束长宽，用 [LUCUA 现行店铺资料](https://www.lucua.jp/shopguide/id1069.html)的 34 席。室内 22 席、室外 12 席是根据照片分配的近似值。红茶色拼墙、茶罐层板、玻璃窗、斜挂灯条与点单台参考[开业时的室内照片](https://www.pretty-online.jp/news/3770/)，不是复刻当日海报。

## 北门大厦上层

- [大阪站城无障碍图](https://osakastationcity.com/pdf/hitoyasa_guide.pdf)、[从中央口上楼的连续照片](https://osaka-station.net/archives/409)和[登楼实景](https://mediall.jp/landmark/123081)：在 5F 绕开椭圆挑空，乘两段扶梯到 7F、10F。两段均为上下行并列的扶梯，中间只有扶手。7F 连廊两端的橱窗参照 [LUCUA 1100 西馆](https://www.lucua.jp/assets/images/floormap/ja-jp/lucua-1100-7f/lucua-1100-7f-jp-20261203-map.webp)与 [LUCUA 东馆](https://www.lucua.jp/assets/images/floormap/ja-jp/lucua-7f/lucua-7f-map.webp)，不将整层商场视作已开放区域。
- 北门大厦办公楼按 PLATEAU `bldg_a7a0f325` 的南北向长边、退台和机房轮廓定位。结合[办公楼东立面](https://commons.wikimedia.org/wiki/File:2018_North_Gate_Building.jpg)、[梅北广场侧的夜景](https://commons.wikimedia.org/wiki/File:OsakaStationNorth.JPG)、[外露斜撑与百叶](https://commons.wikimedia.org/wiki/File:Osaka_Station_City_2020-09_(1).jpg)、[入口框架](https://commons.wikimedia.org/wiki/File:Osaka_Station_Japan01-r.jpg)及[东馆转角](https://commons.wikimedia.org/wiki/File:Lucua.JPG)复核窗带与灯位。旧照片用于识别长期存在的结构，没有沿用当时的商铺名单。
- [LUCUA Dining 名录](https://www.lucua.jp/floormap/10f.html)和[十一月餐厅布局图](https://www.lucua.jp/assets/images/floormap/ja-jp/lucua-dining-10f/lucua-dining-10f-jp-20261118-map.webp)：10F 东、西两翼共 37 家店的店面、样品柜与等候位置。菜单只表现主要类别，不使用实际价格。公区参考[照明设计案例](https://www2.lighting-daiko.co.jp/case/public/case33.html)。
- [和之庭](https://osakastationcity.com/green/yawaragi/)、[风之广场](https://osakastationcity.com/green/kaze/)、[公共空间设计](https://www.jcomm.co.jp/transit/osc/)与[制钟方实景](https://tic.citizen.co.jp/sample/osaka.html)：10F 的石钟、白砂波纹、植栽、竹筒和石灯笼与 11F 的玫瑰钟、红色风标、水盘、人工草坪和棚架分开。北边沿用 PLATEAU 北门大厦屋面 98、11、33、34 的范围，结合步行宽度稍作调整。模拟层高为 7F 26 米、10F 39 米、11F 45 米，与测绘高程有别。[天空农园](https://osakastationcity.com/green/tenku/)开放至 18:00。按 18:18 的场景保留 11F 入口、台阶和闭园围栏，未开放 14F。
- [运动俱乐部到达指引](https://information.konamisportsclub.jp/ksc/004105/access.html)和[车站服务设施](https://osakastationcity.com/service/)：区别从和之庭到风之广场、西馆到 JTB 以及餐饮层中央到影院的三组扶梯。11F 仅建公共区域，不开放办公楼、运动俱乐部或观影厅。
- [影院官方平面](https://www.osakastationcitycinema.com/site/oscc/facility.html)、[大厅照片](https://osakalucci.jp/umeda-movietheater)、[餐饮卖店](https://www.osakastationcitycinema.com/site/oscc/shop.html)、[自助点餐](https://www.osakastationcitycinema.com/sp/site/oscc/news/detail/s_post_332.html)和[取票说明](https://www.osakastationcitycinema.com/faq/)：从入口看左侧依次是售取票、餐饮柜台和商品区。设备数量、地毯纹样和大堂长宽为近似值；不复制电影画面、海报或实际场次。

## 南门大厦餐饮层与太阳广场

- [1F 门厅实拍](https://www.lmaga.jp/news/2026/11/1121367/)、[二期开业空间资料](https://www.watch.impress.co.jp/docs/news/2144580.html)和[11 月开业实拍](https://miyoca.jp/check/5079)：东北侧 11、12 号餐厅直达电梯连接 1F、14F、16F，不在 15F 停靠。按现场区分 1F 石材和大箭头门贴、14F 走廊、16F 木地面与成排的圆形灯箱，东扶梯旁保留绿墙、展示座椅及种植座台。进梯时的后壁镜面按当前视点反射乘客和门厅，轿厢材质、行程时长、LED 节目和小摆件是模拟，未复制授权角色、广告影片或现场音轨。南楼西南侧等其它电梯仅保留外观和实体阻挡。
- [LUCUA 南楼 14F](https://www.lucua.jp/floormap/lucuasouth_14.html)、[15F](https://www.lucua.jp/floormap/lucuasouth_15.html)、[16F](https://www.lucua.jp/floormap/lucuasouth_16.html)：按 11 家和 17 家餐饮门面还原走廊，未开业铺面保留围挡；不开放店内就餐、工作区或另行管理入场的楼层。[失物中心](https://www.lucua.jp/access/)、[なんぼや・八光堂](https://www.lucua.jp/shopguide/id2001.html)、[ガチャワールド](https://www.lucua.jp/shopguide/id2060.html)与[现场照片](https://metronine.osaka/article_tour/20261211-lucua-south-characters-world/)供 15F 柜台、扭蛋机和扶梯位置参考。机器数量、柜内样品、桌椅和室内定位均为目测近似。
- [太阳广场](https://osakastationcity.com/green/taiyo/)、[太阳时钟](https://tic.citizen.co.jp/sample/osaka.html)与[夜间照明实拍](https://osakacityview.blog.fc2.com/blog-entry-243.html)：以 OSM `w1315853212` 和 PLATEAU `bldg_bfee20ad` 退台区分 15F 中央庭院、16F 弧形东露台和 17F 较高的西露台。15F 白墙上的放射形金色时钟使用场景时间。室外扶手玻璃、双旗灯柱和多边形木座台按照片近似；为连通行走系统，14F 至 17F 的模拟高度采用 56、60、65、70 米，非实际海拔或测量值。

## 梅北

- [Grand Front 城市设计与广场照片](https://www.grandfront-osaka.jp/project/urban/)和[活动区尺寸图](https://kansaikikaku.ne.jp/wp-content/uploads/2020/03/ba8294ead80c34fd38533abc61f34cb6.pdf)：约 60 × 35 米椭圆活动区、斜钢框 SHIP、1F 咖啡馆、2F 会场以及[地下采光庭院的阶梯水景](https://www.shotenkenchiku.com/blog/new/entry-515.html)。地下商铺使用[梅北广场 B1 名录](https://www.gfo-sc.jp/information/floor/umekita/b1f/)。
- [创造之路照明](https://www2.panasonic.biz/jp/lighting/plam/case/lighting_style8/topics01.html)和[知识广场场地说明](https://www.gfo-ad.jp/event_knowledge.html)：按南北两栋各自的轴线布置连廊，北馆约千平方米、约 35 米高的挑空保留向上的视线。店铺参照[南馆 1F](https://www.gfo-sc.jp/information/floor/south/1f/)、[2F](https://www.gfo-sc.jp/information/floor/south/2f/)、[北馆 1F](https://www.gfo-sc.jp/information/floor/north/1f/)和[2F](https://www.gfo-sc.jp/information/floor/north/2f/)。
- [JR 西日本 Green Place 公告](https://www.westjr.co.jp/press/article/items/250219_00_press_umekitagreenplace.pdf)、[楼层导览](https://umekita-greenplace.com/floor-guide/)及[Inogate 连桥实景](https://kansai-sanpo.com/deck-ggo2025apr/)：1F 地下口、2F 东西两段连桥与五个餐饮柜台、3F 屋顶露台、緑葉の広場和緑辺の丘。不能穿过快车道抄近路。
- [Grand Green 南馆](https://umekita.com/floor/south/)、[北馆](https://umekita.com/floor/north/)和 [JAM BASE 通行指引](https://umekita.com/jambase/access/)：区分两栋南馆裙楼、下沉庭院、北馆书店和公共连廊。[Time Out Market](https://www.timeout.jp/time-out-market-osaka/ja)有 17 个厨房位置、两处吧台和约 800 席。按楼层表保留两个没有在营名称的柜位，不把开业时的租户名单直接当作现状。
- [大阪府 2026 年 11 月开放记录](https://www.pref.osaka.lg.jp/o070050/koho/kohoportal/202611/w08.html)、[联合公告](https://www.mec.co.jp/news/detail/2026/11/20_mec261120_ggo)、[公园图](https://umekita.com/midori/map/)、[屋顶广场规格](https://www.rohto.co.jp/news/release/2024/0807_01)和 [UR 都市机构实景](https://www.ur-net.go.jp/produce/case/umekita/gallery/copy_of_gallery_machibiraki.html)：三片连续曲面、草坪、南北公园与高架步道。官方步道长度约 350 米；模型跟随三条 OSM 路径及端部接续，合计约 395 米，不能当作精确里程。
- [梅北森林景观记录](https://uchi-machi-danchi.ur-net.go.jp/article/umekitanomori_landscape/)、[公园店铺](https://umekita.com/floor/park/)和 [AOI NAPOLI OMBRA](https://ombra.aoinapoli.jp/atmosphere/)：瀑布、水幕后方通道、分段楼梯、林地、餐厅、砖炉与观景边缘。保留冬季常绿和少量残余秋色。
- [JR 西日本站前广场示意及照片](https://prtimes.jp/main/html/rd/p/000001376.000095753.html)、[Green Place 乘降资料](https://umekita-greenplace.com/)与 [Times 车位规格](https://times-info.net/reservation/service/UG/map.html)：西面回车场按 w1347675247 和 w1347675248 布置。六个可容纳 12 米大巴的预约泊位与一般车辆、出租车在不同位置；泊位角度、停放车辆和顶棚分段是近似值，不保留 2025 年世博专线。
- [Grand Green 开发商的栋别数据](https://umekita.com/project/)、[竣工立面与平面](https://skyskysky.net/construction/202413-4.html)、[Grand Front 南馆](https://www.mjd.co.jp/projects/27526/)及[北馆设计方](https://waf.ntt-f.co.jp/architect/building/grandfront-osaka.html)：按所在塔楼区分办公横带、酒店客房与纵向石肋。高层的夜间开灯位置均为模拟，并非住户或企业的真实活动。
- [北住宅楼的实景与标高](https://skyskysky.net/construction/202413-6.html)：保留 PLATEAU 的首层与主塔轮廓，把测绘时的约 103 米在建外壳替换为 46 层、约 172.55 米的建成状态。南住宅楼参考[施工告示与塔吊照片](https://skyskysky.net/construction/202413-8.html)、[七月实景](https://saitoshika-west.com/blog-entry-8583.html)和[十月进度照片](https://towers.select/osaka/kita-ku/grand-gurinosaka-the-south-residence/reviews/)。围挡、已装玻璃和上层防护网按在建状态处理，约 118 米的施工面和两台塔吊的姿态是估计，不是十二月实测。

## 东侧商圈

- [五洋建设：友都八喜梅田塔楼](https://www.penta-ocean.co.jp/business/project/pj_story/2020/33.html)、[建筑参数](https://www.rakuraku-alumi.com/news/2020/20200111.pdf)、[酒店信息](https://www.hankyu-hotel.com/hotel/respire/osaka/info/)与[入口指引](https://www.hankyu-hotel.com/hotel/respire/osaka/access)：旧馆和增筑塔楼分开建模，新塔 35 层、最高 149.34 米。12 至 35 层客房只作立面处理，公共入口在 2F。
- [友都八喜卖场](https://www.yodobashi.com/ec/store/floor/0081/)、[LINKS UMEDA](https://links-umeda.jp/)和[标牌尺寸](https://yodobashi-mediaspace.jp/wp-content/uploads/2024/03/%E3%83%AA%E3%83%B3%E3%82%AF%E3%82%B9%E6%A2%85%E7%94%B0-Vision.pdf)：B1 电脑、1F 手机、2F 相机；下沉入口有 11 × 3 米屏、曲屏、柱屏及七面竖屏。地下使用[楼层布局](https://kintetsu-rhd.co.jp/common/pdf/191031.pdf)和[横丁实景](https://www.lmaga.jp/news/2019/11/81333/)校对餐饮街。
- [阪急大阪梅田站](https://www.hankyu.co.jp/station/umeda_map.html)、[阪急三番街](https://www.h-sanbangai.com/floor/)、[BIGMAN 媒体规格](https://hhms.co.jp/mediaguide/pageindices/index52.html)、[阪急百货](https://website.hankyu-dept.co.jp/honten/about/)和[大阪市移动步道资料](https://www.city.osaka.lg.jp/shimin/page/0000600942.html)：各楼层闸前空间、4.6 × 2.6 米屏、七扇大展示窗和双向步道。
- [HEP FIVE 摩天轮](https://www.hepfive.jp/ferriswheel)、[NU 茶屋町](https://nu-chayamachi.com/floor/1f.html)、[梅田蓝天大厦到达指引](https://www.skybldg.co.jp/access/)和[建筑资料](https://www.skybldg.co.jp/study/)：摩天轮按 52 个吊舱、约 15 分钟一圈模拟。蓝天大厦的地面中庭可以穿行。两处只开放公共到达区。
- [阪急梅田总店 1F](https://www.hankyu-dept.co.jp/honten/floor/floor1f.html)、[2F](https://www.hankyu-dept.co.jp/honten/floor/floor2f.html)及[北楼资料](https://office.hankyu-hanshin.co.jp/office/02.html)：两道拱门进入首饰、婚礼珠宝及箱包卖场。二楼 HANKYU BEAUTY 对接两段架空步道，楼上按陶色裙楼与白色办公塔楼分别处理。
- [阪急食品馆 B1 柜位图](https://www.hankyu-dept.co.jp/honten/floor/floorb1.html)、[大阪市标注图](https://www.city.osaka.lg.jp/hodoshiryo/cmsfiles/contents/0000689/689060/uketuke6.pdf)及[商场出入口图](https://website.hankyu-dept.co.jp/honten/h/entrance/)：食品馆的轮廓与一楼不同，特别是通往 6 号门的服务区。保留 1、2、3、5、6 号门，3 号门靠近御堂筋线，5 号门朝向阪急电车，南侧两门去阪神和地铁。两条升至一楼的扶梯与上层叠置，通道宽度和岛柜位置按可走空间调整。
- [キムラフルーツ果汁柜](https://kimura-fruit.jp/shop/umeda_juice.html)、[アトリエうかい新柜](https://www.ukai.co.jp/atelier/sentir.html)、[烘焙与礼盒近景](https://www.ufu-sweets.jp/patisserie/251230atelierukai/)及[甜点橱窗](https://ten-to-kuu.com/cafeto/osaka/umeda/masahiko-ozumi-hankyu/)：区分 B1 的 Tree Terrace 圆冠和阪神东口的果汁店。商品、材质、包装和柜台标签按品类绘制，不写虚构售价。
- [阪急食品馆 B2](https://www.hankyu-dept.co.jp/honten/floor/floorb2.html)、[木村水果大阪本店](https://kimura-fruit.jp/shop/umeda.html)、[鱼之北辰](https://www.hokushin-suisan.co.jp/shop/hankyuumeda/)和[北野 Ace](https://www.ace-group.co.jp/store/184_950.html)：这一层的平面比楼上短，南端收窄，三组扶梯分别在 JR 一侧、通廊一侧和阪神一侧。考虑到[十二月蔬菜](https://www.hankyu-dept.co.jp/honten/shopnews/detail/12720327_2067.html)、[精酿吧台](https://www.hankyu-dept.co.jp/honten/shopnews/detail/12713411_2067.html)、[三文鱼](https://kuromon-sanpei.co.jp/company-2/business/shop/)与[果酱专柜](https://flavedo.jp/pages/flavedoumeda)的商品差异，分别布置带衬套的礼盒、蔬菜筐、冰鲜柜与瓶架。没有接通同为 B2 的阪神东站厅。
- [阪急太阳广场地下街](https://hhbm-space.hankyu-hanshin.co.jp/buildings/sun-hiroba)、[JR 到 Whity 的步行实景](https://www.tabiseason.com/accssp/chikamro.html)、[星巴克](https://store.starbucks.co.jp/detail-1848/)、[ぼてぢゅう](https://botejyu.co.jp/shop_detail/osaka_hankyu/)、[古潭](https://ramen-kotan.co.jp/company/)和[すしまる](https://fujiocompany.com/shop/)：连接地铁梅田中改札区与 Whity，若水与星巴克分居过道两边。不使用开通初期的完整名单来推断现有店铺。
- [阪急阪神不动产施工公告](https://www.hankyu-hanshin.co.jp/release/2026/11/6aae57991dafe2d10f177b30abfbd328ddea1404.pdf)：旧大阪新阪急酒店已闭馆。芝田一丁目按拆除工地处理，保留车行便道、灰网、斜挑防护和北侧围挡；入口左侧约 14.3 米主面及右侧四个小面采用原创图形，不复制艺术家的画作。

## 南口与阪神

- [南门大厦结构剖面](https://www.jssi.or.jp/bussiness/shuppan_detail/kaishiback/79-seishinshokai-renketsuseishin.pdf)、[南门广场平面图](https://www.jcomm.co.jp/wp/wp-content/themes/original-theme/assets/pdf/osc/05_sg.pdf)、[格兰比亚酒店入口](https://www.granvia-osaka.jp/access/)和 [KITTE 连廊说明](https://www.post.japanpost.jp/notification/pressrelease/2024/00_honsha/0403_01_02.pdf)：分出原楼、突出部和扩建部，区分地面酒店电梯口及二层商场通道。向西由架空桥到 JP Tower，向东沿步道去阪神和阪急。
- [水之时计开放时间](https://osakastationcity.com/green/sg/)和[近景尺寸资料](https://livejapan.com/ja/in-kansai/in-pref-osaka/in-umeda_osaka-station_kitashinchi/article-a2000466/)：按约 6.5 × 3.9 米布置出水口与接水池。落水图案和 06:00 至午夜的运行状态跟随模拟钟，不宣称复刻原版控制程序。
- [阪神 B1](https://www.hanshin-dept.jp/hshonten/floor/floorb1.html)、[食祭テラス与 1F](https://www.hanshin-dept.jp/hshonten/floor/floor1f.html)、[阪神 2F](https://www.hanshin-dept.jp/hshonten/floor/floor2f.html)及[双子塔南楼资料](https://www.hanshin.co.jp/company/press/pdf/20220225-fudousan-twin-towers-south.pdf)：1F 食品与活动区、二层化妆品和饰品、楼下站食区分开。车行空间从裙楼下穿过，外墙褶面与种植带参考[设计方](https://www.nihonsekkei.co.jp/projects/18825/)和[阪神园艺](https://www.hanshinengei.co.jp/pickup/twin-towers-south/)的竣工照片。

## 西侧与地下

- [JP Tower Osaka](https://www.jp-re.japanpost.jp/properties/jptower-osaka.html)、[KITTE 设计背景](https://osaka.jp-kitte.jp/gb/concept.jsp)及[店铺图](https://osaka.jp-kitte.jp/shop/floor.jsp?fid=1f)：约 188 米塔楼、旧邮局立面、零售中庭与扶梯。地下步行按 [HERBIS 到达路线](https://www.herbis.jp/access/train/)和[楼层资料](https://www.herbis.jp/floormap/)布置。大阪丸大楼按[重建工程资料](https://cdn.kyodonewsprwire.jp/prwfile/release/M000427/202612041664/_prw_PR1fl_5b6xeo9c.pdf)呈现围挡，不保留已拆圆塔。
- [大阪府的 INOGATE 剖面及分层平面图](https://www.pref.osaka.lg.jp/documents/120455/inogate.pdf)、[JR 西侧开发记录](https://www.westjr.co.jp/railroad/project/project22/)和[二层到三层步行实景](https://scroll-map-japan.com/osaka-station-to-barchica03/)：水之路、一楼西口大厅、彩之路与风向之庭按各自的柱网、门洞和楼梯接续。通往 LUCUA 的一段桥跟随 w1347368421，不把下方一楼通道的轴线搬上来。4F 在餐饮区单独按 15 米标高处理。升上时空广场的直通楼梯不经过这个楼层。
- [WARP 项目位置图与装置说明](https://osakastationcity.com/warp/)及[彩窗制作规格](https://www.atpress.ne.jp/releases/404627/att_404627_1.pdf)：采用原场地的 1.98 米圆形彩窗外壳、844 片分格、十二面立柱屏、两层挑空和电子画柱等特征。图案、视频、字形装置和色块均为原创替代，非原作复刻。画柱由漫游角色位置驱动，不访问摄像头，数字装置使用游戏内时间。
- [バルチカ03 分层名录](https://barchica03.com/floorguide/)、[营业变更](https://barchica03.com/news/)与 [BLUE YARD 内装](https://www.nomurakougei.co.jp/achievements/page/blue-yard/)：201 咖啡店、3F 弧形入口与唱片区、4F 餐饮街、5F 立饮区及双环吧台。按基准日将 202、507 和 508 保持为未营业铺位，513 显示 12 月 15 日开张的大阪王；不标注未公开地址的会员店。
- [Whity 梅田](https://whity.osaka-chikagai.jp/floor)、[泉之广场 WATER TREE](https://naked.co.jp/works/6817/)、[DIAMOR 空间设计](https://www.diamor.jp/about/)和[2026 年 11 月楼层图](https://www.diamor.jp/wp-content/uploads/2026/11/2026_1112.pdf)：使用现在的光影树而非旧喷泉。对照[泉之广场现场及出口图](https://www.tucknal.com/common/img/chikamise_popupstore/pdf/whity.pdf#page=3)，圆柱放在 M-14 梯口旁边，不遮挡梯段。四条街从圆厅斜向分岔，连通大阪站前大楼、站厅和地面出入口。
- [DT Tower 幕墙](https://www.jssi.or.jp/bussiness/shuppan_detail/kaishiback/37-menshinshokai-umedadt.pdf)、[西梅田 Breeze Tower](https://breeze-tower.jp/overview/)与[大阪富国生命大厦](https://www.shimz.co.jp/shimzdesign/works/2010fukoku.html)作为城市玻璃立面的参考。城市背景没有核实租户时，使用无商号的橱窗、卷帘门与办公隔间。
- [阪急机场巴士变更公告](https://www.hankyu-kankobus.co.jp/limousine/news/detail/568/)及[大阪丸大楼站点](https://www.hankyu-kankobus.co.jp/limousine/busstop/12421/)：酒店关闭与机场巴士站点的变化分开处理。大阪丸大楼地块在施工，但其伊丹机场巴士站仍在营运。

## 地下换乘

- [御堂筋线梅田 M16](https://subway.osakametro.co.jp/station_guide/M/m16/index.php)、[谷町线东梅田 T20](https://subway.osakametro.co.jp/station_guide/T/t20/index.php)和[四桥线西梅田 Y11](https://subway.osakametro.co.jp/station_guide/Y/y11/index.php)的分层站图与出入口说明：区分只进、只出和双向闸列，分开北厅与中厅。东梅田 6、7 号口按基准日封闭。屏柱参考[大阪地铁 2026 媒体手册](https://osakametro-adera.jp/hubfs/download/OsakaMetro-MediaGuide2026.pdf)第 13 至 15 页，区分梅田北厅的 24 面 55 英寸屏、中厅的 12 面 65 英寸屏和东梅田 14 根双面屏柱。
- [ekimo 梅田名录](https://www.ekimo.jp/umeda/)、[大阪地铁站内店铺](https://www.osakametro.co.jp/library/ekinakaekisoto/ekikounaitempo_20260306.pdf)、[阪急三番街南馆 B1](https://www.h-sanbangai.com/floor/s_b1f/)、[Whity 平面](https://whity.osaka-chikagai.jp/floor)和[大阪市地下步行图](https://www.city.osaka.lg.jp/toshikeikaku/cmsfiles/contents/0000369/369380/umeda04-1%28202303%29.pdf)：将地下商铺按实际楼层分组，经过三番街、プチシャン和 Whity 接续，不能穿过闸内通道。导盲砖走向、灯阵、寄存柜数量与店内摆设是近似值。
- [阪神大阪梅田站平面](https://www.hanshin.co.jp/uploads/guidemap/umeda.pdf)、[阪急阪神站内门店](https://www.ekinaka.hankyu-hanshin.co.jp/shop/result/post-65/)及[东口果汁店](https://www.ekinaka.hankyu-hanshin.co.jp/shop/sh412/)：西口和百货店口在 B1，东口从两组通道下到 B2。依据[店铺实景报道](https://tokk-kansai.jp/contents/area/umeda/gourmet/article113794/)和[运营商介绍](https://ai-sakai.com/brands/juice/)绘制果汁灯箱、六台搅拌机与收银台。JR 北新地按[JR 西日本构内图](https://eki.jr-odekake.net/premises?id=0612303)和[东口店铺资料](https://www.dailyservice.co.jp/shop/detail/4969)布置。以上五座换乘站均止于检票口外，不将其付费区接入 JR 大阪站。

## 重点店内

[Apple 梅田](https://www.apple.com/jp/newsroom/2025/07/apple-umeda-opens-saturday-offering-customers-a-new-retail-destination-in-osaka/)、[无印良品 Grand Front 大阪](https://www.muji.com/jp/ja/shop/045589/articles/muji-staff/1376811)、[LUCUA 茶饮店](https://www.lucua.jp/shopguide/id1069.html)、[纪伊国屋梅田本店](https://store.kinokuniya.co.jp/floorguide/umeda-main-store/)、[KITTE 的 THE CORNER](https://osaka.jp-kitte.jp/shop/index.jsp?bf=1&fmt=6&shopid=110100)及[阪神 Snack Park](https://www.hanshin-dept.jp/hshonten/restaurantguide/snackpark/index.html)分别重建货架、展台、收银、座席或站食台。采用店方发布的空间特征、类别、座位或摊位数作依据，不声称所有内装细节、服务人员、价格或当日商品与现场一致。
