# 东京站（Tokyo Station）

现已开放可漫游（`src/stations/registry.ts` 中 `enabled: true`），完整覆盖 9 个高程层（`B5 / B4 / B2 / B1 / 1F / 2F / 3F / 5F·6F / 7F`）、28 条实景轨道（地上 20 番线 + 深层地下 8 番线）、12 处 JR 检票口、24 座无障碍电梯、93 段楼梯/自动扶梯、6 条京叶 B2 自动人行道、316+ 个可落座观景/候车室席位、49 辆动态夜间城市车流与实时联动信号灯、26 组实景双语路人对话、34 座 2D 城市建筑轮廓/道路/公园水系底图、全站空间声景材质与 184 处可检索三语地标。

## 已建成范围（Phase 1 – Phase 11 完整版）

- **`station/` & `districts/marunouchi/stationHeritage*` & `marunouchiSpine*`** — 335 m 复原丸之内红砖站舍全线贯通：1F 南北八角穹顶、皇室中央车寄、1F 北自由通路、1F/B1 GRANSTA TOKYO、银之铃广场、Square Zero、动轮广场、10 处 1F/B1 JR 检票口、新干线换乘口与 **东海道新干线 1F 玻璃候车大厅**；南北外翼可步入 **东京站画廊（Tokyo Station Gallery）** 与 **东京站大饭店（The Tokyo Station Hotel）1F–2F**，并由 1F 丸之内中央口双对称大阶梯直达 **186 m 丸之内红砖 2F 中央历史长廊（`marunouchiSpineLayout.ts` / `marunouchiSpineArt.ts`）**——自北向南无缝串联 **丸之内北穹顶 2F 南侧内回廊**、**虎屋东京（TORAYA TOKYO 2F 红砖茶寮）**、**东京站大饭店 2F 中央皇居轴线贵宾廊**（7 盏水晶吊灯、深蓝几何欧式地毯、历史黑白档案画墙及正对皇室御车寄上方的落地拱窗直望行幸通与皇居）、**Bar Oak 2F 经典橡木酒吧** 与 **丸之内南穹顶 2F 北侧内回廊**；地上高架站台同步落成 4 座铁道 **0 公里起点里程碑（0キロポスト：中央线 1–2 / 东海道本线 9–10 / 东北新干线 20–21 / 东海道新干线 14–15）**；含 26 组全站标志性地标双语路人对话（`conversations.ts`）与全站空间声景材质。
- **`rail/`** — 地上 20 番线（3F 中央快速 1–2、2F 山手/京滨东北 3–6、上野东京/东海道 7–10、JR 东海东海道新干线 14–19、JR 东日本东北/上越/北陆新干线 20–23）含 18:18 晚高峰时刻表与车次动态 LED；深层地下 8 番线（总武地下 B5F 1–4 番线 E235-1000 / 成田特快 E259、京叶地下 B4F 1–4 番线尽头式 E233-5000 / 武藏野 E231）。
- **`districts/yaesu/`** — 八重洲 234 m GrandRoof 白色光之帆及可步行 **2F GrandRoof 步行甲板**、南北 GranRoof 花园露台与木质休憩长椅；北侧打通 **大丸东京店 B1–2F 室内百货通廊（`daimaruLayout.ts` / `daimaruArt.ts`）**（**B1 ほっぺタウン便当长廊**、**1F 甜点礼盒大厅**、**2F 玻璃空中连廊 / 国际美妆精品廊** 与第 24 座馆内电梯 `daimaruLift`）；南侧对称打通 **GranTokyo 南塔 1F–2F（`granTokyoSouthLayout.ts` / `granTokyoSouthArt.ts`）**（2F 玻璃空中连廊无缝衔接 GrandRoof 南端、1F 高速巴士候车大堂、室内扶梯与 2F 东望全景玻璃观景廊，正对东京中城八重洲与在建 YAESU CORE 塔吊）；横跨外堀通 3 条斑马线直达东侧再开发群：**2026 新开业 TOFROM YAESU TOWER**（1F 几何光墙贯通通廊、2F 露台、B1/B2 东京八重洲巴士总站第 2 期 A 区 1–6 泊位）、**东京中城八重洲（Tokyo Midtown Yaesu）**（1F 商业中庭、2F **Yaesu Public** 白色灯箱美食空间、B1/B2 巴士总站第 1 期 B 区 11–16 泊位与实景停靠高速大巴、动态大巴发车时刻表）及 **2026-12 在建 YAESU CORE** 建筑计划告示牌与塔吊工地。
- **`districts/underground/`** — **B1 东京站一番街**（东京动漫人物街、のぞみ广场、东京点心乐园、东京拉面街、日本美食街、黑塀横丁，直通大丸 B1 ほっぺタウン）、**B1 八重洲地下街（Yaechika）**（主大道黑白马赛克圆徽与黑柱数字灯箱、外堀地下 1/2 番街、东京咖喱四重奏，南北横廊全线打通直达大丸 B1、巴士总站 A/B 区及 **东京 Metro 日本桥站 G11/T10/A13 与京桥站 G10 地下大厅**）、**丸之内西侧 526 m 全天候地下换乘大动脉（`metroInterchangeLayout.ts` / `metroInterchangeArt.ts`）**（北起 **东京 Metro 大手町站五线枢纽 M18/T09/C11/Z08/I09 B1 检票大厅** 与地上 **1F 大手町之森・日之丸丸之内免费巴士站牌**，经 OAZO、新丸大厦、行幸地下画廊、丸大厦向南直通 **二重桥前〈丸之内〉C10 地下连廊**、Brick Square B1、东京国际论坛 B1 及 **有乐町站 Y18/I08 地下大厅**）、**深层地下总武线（B2/B4/B5）与京叶线（1F/B1/B2 自动人行道长廊与 2 处 B2 检票口 / 南侧免票连廊 / B4 站台）**。
- **`districts/marunouchi/`** — **1F 丸之内中央广场西延段与行幸通全线皇居御道**、**皇居外苑・和田仓喷水公园与和田仓濠观景水岸（`imperialWestLayout.ts` / `imperialWestArt.ts`）**（8.5 m 夜间照明雕塑喷泉、日本黑松庭园、传统拟宝珠木造和田仓桥、对岸 10 m 江户城石垣与白墙巽橹剪影，以及回望 330 m 行幸通尽头红砖东京站的标志性轴线全景）、**丸之内露台（Marunouchi Terrace）**（钢构露台与陶土橙三角遮阳帆）、**二重桥广场（Nijubashi Square）**（欧式石灰岩精品商街柱廊）；**B1 GRANSTA MARUNOUCHI**、**B1 东京 Metro 丸之内线东京站（M17）与 Echika fit**、**B1 行幸地下画廊**；**KITTE 丸之内（B1–6F）**（1931 旧东京中央邮便局柱廊、隈研吾 6 层天窗中庭与 **6F KITTE Garden 免费屋顶观景台**）；**东京大厦 TOKIA（B1–1F，`tokiaLayout.ts` / `tokiaArt.ts`）**（20 m × 18 m **露天沉降广场**与直通 1F 的宽大灯光石阶、1F 巴黎风情 **VIRON** 红砖烘焙与 **COTTON CLUB** 爵士霓虹灯箱、B1 大阪烧「きじ」美食街，无缝串联 KITTE、丸之内地下艺术走廊与东京国际论坛）；**新丸之内大厦（B1–7F）**（打通北翼直连 **大手町站 5 线地下枢纽口**、1F 暖陶色商业中庭、乘电梯直达 **7F 丸之内ハウス免费全景露台** `y = 26 m` 正面俯瞰 335 m 红砖站舍）；**丸之内大厦（B1–5F）**（打通南翼直连 **B1 Maruchika 与千代田线二重桥前 C10 口**、1F **Maru Cube** 5 层挑空冬季灯光树中庭与 **5F 观景露台**）；**丸之内仲通（432 m 香槟金冬季灯光石板林荫大道）**（含 2026-12 丸之内 3-1 旧帝国剧场建替围挡）；**丸之内 OAZO（B1–1F OO 广场与丸善本店）**；**三菱一号馆美术馆与 Brick Square 红砖庭院**；以及 **东京国际论坛（Rafael Viñoly 30 m 船体白色钢桁架玻璃大厅与空中玻璃天桥、B1 打通艺术走廊与有乐町连廊）**。
- **`districts/north/`** — 北侧经大丸北门外步廊延伸至 **铁钢大厦（Tekko Building）**、**日本桥口与 Sapia Tower**、**TOKYO TORCH 公园**（夜间锦鲤池、双侧榉树草坪与木椅、2026-12 实况在建 ~277 m **Torch Tower** 围挡与 385 m/62F 建筑计划告示牌）及首次打通可步入的 **常盘桥大厦 1F–2F `TOKYO TORCH Terrace`（`tokiwabashiTerraceLayout.ts` / `tokiwabashiTerraceArt.ts`）**（1F 餐饮大堂、室内扶梯与 2F 开放式木质锦鲤池观景餐饮露台，正北无遮挡仰望 277 m Torch Tower 与 4 台红白塔吊）。
- **`lifts/`** — 24 座单票区无障碍电梯（12 公共 + 12 闸内，共 67 个停靠层、132 条有向行程）。
- **`station/platformAmenities*` & `city/tokyoTraffic.ts`** — 地上 10 座高架岛式站台全面配备 **7 座可步入式全透明玻璃空调候车室（待合室）**（内设暖木可落座长椅与独立室内静音声场）、3 座中央线/山手线站台观景长椅、**5 座新干线 DELICA STATION 驿便亭 + 4 座 JR 东日本 NewDays KIOSK**、**10 台 acure 智能饮料机 + 2 台东海道/上野东京线 Suica 绿色车厢券売机**、13 座 18:18 同步悬挂车站时钟；1F 广场增设 **1931 旧东京中央邮局朱红铸铁圆筒邮筒（丸型郵便ポスト）** 与 4 座夜间背光城市导览柱；外堀通 4 车道（配实时红黄绿三灯联动信号灯）、八重洲通、丸之内北广场/南广场出租车与巴士回转场及锻冶桥通共 11 条车道川流 **49 辆动态夜间车流**（深蓝 JPN Taxi、皇冠黄出租车、深红「丸之内免费巴士」、蓝绿条纹 JR 高速巴士与都会轿车，含前灯路面光斑、尾灯与 LED 线路牌）。
- **`city/` & `signage/`** — 2026-12-15 东京站周边天际线（丸大厦、新丸大厦、JP Tower、OAZO、GranTokyo 南北塔、TOFROM YAESU 250 m、东京中城八重洲 240 m、在建 YAESU CORE、常盘桥大厦与在建 ~277 m Torch Tower）、2D 地图建筑轮廓与道路/公园/皇居护城河水系（`cityMapData.ts`），以及全站动态 LED 发车屏。
- **`generated/`** — `npm run bake -- --station tokyo` 派生 `floors.json`、`soffits.json`（导航网格输出至 `public/stations/tokyo/station.nav` 与 `public.nav`）。

## 离线素材与资产约定

- **离线实景素材目录**：独立私有子模块 `references/tokyo/`（详见 [实景素材子模块](../../../docs/development.md#实景素材子模块)），严禁将第三方图片复制进 `public/` 或在 `src/` 中引入 `references/`。
- **验证命令**：
  - `npm run bake -- --station tokyo`
  - `npm run routes -- --station tokyo --geometry`
  - `npm run routes -- --station tokyo --grid`
  - `npm run sightlines -- --station tokyo`
  - `npm run test:tokyo`
  - `npm run survey -- --station tokyo`
