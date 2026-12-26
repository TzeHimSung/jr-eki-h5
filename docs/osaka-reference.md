# 大阪站与梅田：实景校对记录

[文档目录](README.md) · [模型进度](umeda-progress.md) · [本地实景资料库](../references/osaka/INDEX.md) · [路线实走](walkthrough.md) · [数据与许可](../public/CREDITS.txt)

这里记录**为什么这样建**，不表示已完成每个区域的全部细节。先定位要复现的行程，再对照同一日期、楼层和方向的资料。

| 区域 | 从这里查 |
| --- | --- |
| [站台与列车](reference/rail.md) | [车顶与编组](reference/rail.md#车顶与编组)、[上屋与架线](reference/rail.md#站台上屋与架线)、[发车标与候车列](reference/rail.md#发车标与候车列)、[2026 站台安全门/运维/信号与大屋顶补完](reference/rail.md#2026-12-15-站台安全门运维设施信号系统与大屋顶补完phase-5) |
| [站房与检票口](reference/station.md) | [检票设备](reference/station.md#检票口与通道)、[站台安全设施/信号与大屋顶收官](reference/station.md#2026-12-15-站台安全设施信号系统与大屋顶收官phase-5)、[梅北 B1/B2 未来车站、西口 B2 通道与三处 M2 夹层](reference/station.md#2026-12-15-梅北地下站b1b2西口-b2-联络通道与三处-m2-夹层全线补完phase-4)、[CROST B1/西口 UMEST/御堂筋与南口补完](reference/station.md#2026-12-15-crost-b1西口-umest御堂筋与南口站内补完phase-3)、[1F 中央核心/Entrée Marché/Eki Marché 50 店与樱桥闸内](reference/station.md#2026-12-15-1f-中央服务核心entrée-marchéeki-marché-50-店与樱桥口闸内大厅phase-2)、樱桥至中央口 M2、[御堂筋的两处夹层与电梯](reference/station.md#御堂筋口的两处夹层)、East Court、连络桥与 5F 时空广场 |
| [北侧](reference/north.md) | LUCUA、[LUCUA & LUCUA 1100 `1F–6F`](reference/north.md#lucua--lucua-1100-1f6f室内商业层与垂直交通)、[LUCUA & LUCUA 1100 `7F–9F` → `10F`](reference/north.md#lucua--lucua-1100-7f9f室内商业层与-10f-贯通)、[钟琴广场](reference/north.md#钟琴广场)、[北门大厦上层](reference/north.md#北门大厦上层)、[梅北](reference/north.md#梅北)、[Grand Front 大阪全楼层与大阪洲际酒店](reference/north.md#grand-front-大阪全楼层与大阪洲际酒店)及 Grand Green |
| [东南侧](reference/east-south.md) | [友都八喜与连桥](reference/east-south.md#友都八喜与连桥)、[阪急与茶屋町](reference/east-south.md#阪急与茶屋町)、[南口与阪神](reference/east-south.md#南口与阪神)、[大丸梅田店 `B2F–3F`](reference/east-south.md#大丸梅田店-b2f3f室内商业层与垂直交通)、[大丸梅田店 `6F–8F` 与 `4F/5F 改装中` 井道](reference/east-south.md#大丸梅田店-6f8f5f6f-门廊与-4f5f-改装中-过道)、[`LUCUA SOUTH` `10F–13F` 角色世界与 `9F 改装中` 过道](reference/east-south.md#lucua-south-10f13f-角色世界与-9f-改装中-过道)、[南门大厦上层](reference/east-south.md#南门大厦餐饮层与太阳广场)、[大阪格兰维亚大酒店 `1F` 大堂与 `19F` 空中大堂](reference/east-south.md#大阪格兰维亚大酒店-1f-大堂直通电梯与-19f-空中大堂) |
| [西侧与地下](reference/west.md) | KITTE、INOGATE、Whity、HERBIS、丸大楼、DIAMOR [圆形广场](reference/west.md#圆形广场)、[北通道](reference/west.md#阪神一侧北通道)和[西支路](reference/west.md#圆形广场西支路) |
| 跨区 | [数据基底](#数据基底)、[行走边界](#行走边界)、[地下换乘](#地下换乘)、[重点店内](#重点店内)、[全域导视与标识](#全域导视与标识体系) |

## 校对原则

基准日取 2026-12-15，漫游时间从当地 18:18 开始。永久建筑、已开放道路、常设商铺和在建围挡优先于效果图。旧照片只用于辨认未改动的部分，限时活动须核对日期和地点，不当作常设场景。

这不是导航产品，也不是对每个柱位的实测。图上的开口、栏杆、地面和碰撞使用同一局部米制坐标系。为使跨层漫游连续，地面为 0 米，B1、2F、3F、5F 依次归一化到 −6、6、12、18 米；夹层和分段楼梯还使用 3 米平台。建筑外轮廓、实测高度、设计尺寸和游戏中的楼层标高是不同概念。

- **先查本地素材库，再补搜线上。** 新增区域或精修建筑、商街、导视细节前，必须先查阅独立素材子模块 [`references/osaka/INDEX.md`](../references/osaka/INDEX.md)（拉取方式与定位见[实景素材子模块](development.md#实景素材子模块)）中对应商业体的 `README.md`、`maps/`、`drawings/` 与 `photos/`。依托本地带日期与校验和的离线归档统一基准口径、规避外链失效并直接定位缺口；确认本地缺失或过期后，再去网上补充最新官方楼层图、公告与有日期实拍，并将高价值资料同步回写归档至 `references/`。
- **按问题选证据。** 营业与开放状态查运营方公告和当期目录；出入口、检票线、停靠层查分层图及实走记录；轮廓和相对位置查地理数据；细部与朝向查有拍摄日期的近景。地图上的旧点位不能单独证明仍在使用。
- **记录取舍。** 在对应区域注明资料链接、适用日期或版本、位置标识、采纳的事实及推定的部分。若资料冲突，说明取舍并保留被排除的方案。例如：[六柱与八朵拼花](reference/west.md#圆形广场)是两种不同的计数；[三处 M2](reference/station.md#御堂筋口的两处夹层)同层却不贯通。
- **分开验收。** 资料能说明位置和用途；[步行与镜头检查](development.md#验证矩阵)验证实现。两者都不能代替从真实入口观察店头、标识、转角和相邻楼层。

## 数据基底

- [大阪市 2025 年度 PLATEAU](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) 提供建筑与道路几何、立面 UV 和外观图集。保留 LOD2 多边形的内环。对有实景重建的裙楼，按单栋建筑 ID 截去相应部分，保留可用的屋顶和高层。
- [OpenStreetMap](https://www.openstreetmap.org/copyright) 的 [Geofabrik 关西数据](https://download.geofabrik.de/asia/japan/kansai.html) 截至 2026-12-13。使用步道、楼梯、过街、站台、轨道、道路、绿地、水面和街具位置。并非每条原始线都能通行；不把旧建筑、桥下车行道或水面算作相邻人行层。参照[大阪市多层步行网络](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)校对接续关系。
- 站内和商业区的官方楼层图、建筑设计图纸与实景照片统一归档在独立素材子模块 [`references/osaka/`](../references/osaka/INDEX.md)（仓库 `jr-eki-references`，当前收录 **1,160 份 / 471.65 MB**，按商业体分置 `maps/`、`drawings/`、`photos/`），仅作为离线建模观察依据，没有将摄影作品、商场广告或官方楼层图贴进场景。看板、陈列、灯箱和示意图由程序绘制。城市外观图集来自上述 PLATEAU 数据。网格和素材来源详见 [CREDITS](../public/CREDITS.txt)。

## 行走边界

- 阪急大阪梅田站南面的东端按 PLATEAU `bldg_8e4695fb` 街角折线退让。2F 站厅面、玻璃、檐口和结构柱一起收回，留出 JR 东侧高架曲线；不把人行层一直铺进 10、11 番的列车运行空间。
- 地下街、连桥、地面路缘和楼梯口都从合并后的铺地边线找出真正悬空的部分。两侧都有地面的连接口不重复立墙。西口楼梯在较短的 1、2 和 11 番站台形成缺口，站端围栏不能横穿楼梯。斜向夹层需留足梯口全宽。站台边的等车位置与禁止进入的轨道之间保留净空。
- 自由行走区、坡梯净空及相机视线的检查方法见[开发与验证](development.md#验证矩阵)。路线连通不代表每处步道、每帧视野都没有遮挡。

## 地下换乘

- [御堂筋线梅田 M16](https://subway.osakametro.co.jp/station_guide/M/m16/index.php)、[谷町线东梅田 T20](https://subway.osakametro.co.jp/station_guide/T/t20/index.php)和[四桥线西梅田 Y11](https://subway.osakametro.co.jp/station_guide/Y/y11/index.php)的分层站图与出入口说明：区分只进、只出和双向闸列，分开北厅与中厅。东梅田 6、7 号口按基准日封闭。屏柱参考[大阪地铁 2026 媒体手册](https://osakametro-adera.jp/hubfs/download/OsakaMetro-MediaGuide2026.pdf)第 13 至 15 页，区分梅田北厅的 24 面 55 英寸屏、中厅的 12 面 65 英寸屏和东梅田 14 根双面屏柱。
- [ekimo 梅田名录](https://www.ekimo.jp/umeda/)、[大阪地铁站内店铺](https://www.osakametro.co.jp/library/ekinakaekisoto/ekikounaitempo_20260306.pdf)、[阪急三番街南馆 B1](https://www.h-sanbangai.com/floor/s_b1f/)、[Whity 平面](https://whity.osaka-chikagai.jp/floor)和[大阪市地下步行图](https://www.city.osaka.lg.jp/toshikeikaku/cmsfiles/contents/0000369/369380/umeda04-1%28202303%29.pdf)：将地下商铺按实际楼层分组，经过三番街、プチシャン和 Whity 接续，不能穿过闸内通道。导盲砖走向、灯阵、寄存柜数量与店内摆设是近似值。
- [阪神大阪梅田站平面](https://www.hanshin.co.jp/uploads/guidemap/umeda.pdf)、[阪急阪神站内门店](https://www.ekinaka.hankyu-hanshin.co.jp/shop/result/post-65/)及[东口果汁店](https://www.ekinaka.hankyu-hanshin.co.jp/shop/sh412/)：西口和百货店口在 B1，东口从两组通道下到 B2。依据[店铺实景报道](https://tokk-kansai.jp/contents/area/umeda/gourmet/article113794/)和[运营商介绍](https://ai-sakai.com/brands/juice/)绘制果汁灯箱、六台搅拌机与收银台。JR 北新地按[JR 西日本构内图](https://eki.jr-odekake.net/premises?id=0612303)和[东口店铺资料](https://www.dailyservice.co.jp/shop/detail/4969)布置。以上五座换乘站均止于检票口外，不将其付费区接入 JR 大阪站。

## 重点店内

[Apple 梅田](https://www.apple.com/jp/newsroom/2025/07/apple-umeda-opens-saturday-offering-customers-a-new-retail-destination-in-osaka/)、[无印良品 Grand Front 大阪](https://www.muji.com/jp/ja/shop/045589/articles/muji-staff/1376811)、[LUCUA 茶饮店](https://www.lucua.jp/shopguide/id1069.html)、[纪伊国屋梅田本店](https://store.kinokuniya.co.jp/floorguide/umeda-main-store/)、[KITTE 的 THE CORNER](https://osaka.jp-kitte.jp/shop/index.jsp?bf=1&fmt=6&shopid=110100)及[阪神 Snack Park](https://www.hanshin-dept.jp/hshonten/restaurantguide/snackpark/index.html)分别重建货架、展台、收银、座席或站食台。采用店方发布的空间特征、类别、座位或摊位数作依据，不声称所有内装细节、服务人员、价格或当日商品与现场一致。

## 全域导视与标识体系

全站及周边商圈所有静态/内照指示牌、动态 LED 发车案内与站台地贴统一由 [signage/](../src/stations/osaka/signage/index.ts) 绘制与装配，按 2026-12-15 大阪实景规范区分运营主体、载体造型、配色及双面指向，并由 [signage-audit.test.mjs](../tests/stations/osaka/signage-audit.test.mjs) 锁定纵横比、单面防镜像与无遗留旧牌契约。

- **JR 西日本大阪站（高架 1–11 番 & 地下 21–24 番）**：采用炭黑底（`#181b20`）番线与站内导视、官方黄底黑字（`#ffd400` / `#14161a`）出口标牌、绿色（`#007a3d`）售票处/绿色窗口、暖白上板配各线底带的站名灯箱（环状线 `O` 红 `#ce3320`、JR 宝塚线 `G` 黄 `#f3c11d` 配深黑字 `#14161a`、JR 神户/京都线 `A` 蓝 `#0072bc`、おおさか東線 `F` 蓝灰 `#476f8f`）。21 番线站名牌邻站为西九条与新大阪，22、23 番线终到西侧留空。LED 发车案内中「新快速」以蓝色（`#35a3ff`）显示。构内图专用梯号（`36–43`、`44–46`、`56–58`、`K–P`、`AB`、`AC`）不印在实体标识上。
- **大阪梅田多运营主体**：Osaka Metro（深海蓝 `#0f2461` 及 `M16` 红 `#e5171f`、`T20` 紫 `#522886`、`Y11` 蓝 `#0078ba`）、阪急（栗红 `#7c1438` 及 `HK-K` / `HK-T` / `HK-Y`）、阪神（深蓝 `#005bac`）、JR 东西线北新地（洋红 `#e4007f` `H44`）、Osaka Station City、Whity/泉之广场、DIAMOR、Grand Front、Grand Green/梅北绿色广场、LINKS/友都八喜、KITTE、INOGATE、HERBIS、HEP FIVE/NAVIO 及梅田蓝天大厦均使用独立品牌色系与实景载体（超薄铝型材双面灯箱+天棚锚固吊杆、独立正反双面条幅、双面户外导视立牌）。
- **方向语义与允许近似**：所有方向箭头与设施象形均采用 JIS 风格矢量绘制，双面吊牌正向与背向独立生成内容与指向，户外立牌背后目标使用掉头矢量箭头而不借用向下箭头。灯箱外框厚度、吊杆直径、个别商业区小字排版与租户辅助文字按实景视觉比例近似。
