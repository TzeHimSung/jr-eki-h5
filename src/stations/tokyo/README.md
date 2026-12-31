# 东京站（Tokyo Station）

现已开放可漫游（`src/stations/registry.ts` 中 `enabled: true`），完整覆盖 8 个高程层（`B5 / B4 / B2 / B1 / 1F / 2F / 3F / 6F`）、28 条实景轨道（地上 20 番线 + 深层地下 8 番线）、12 处 JR 检票口、21 座无障碍电梯、78 段楼梯/自动扶梯、6 条京叶 B2 自动人行道、111 个可落座观景席位与 128 处可检索三语地标。

## 已建成范围（Phase 1 + Phase 2 + Phase 3）

- **`station/`** — 335 m 复原丸之内红砖站舍、南北八角穹顶、皇室中央车寄、1F 北自由通路、1F/B1 GRANSTA TOKYO、银之铃广场、Square Zero、动轮广场、10 处 1F/B1 JR 检票口与新干线换乘口。
- **`rail/`** — 地上 20 番线（3F 中央快速 1–2、2F 山手/京滨东北 3–6、上野东京/东海道 7–10、JR 东海东海道新干线 14–19、JR 东日本东北/上越/北陆新干线 20–23）含 18:18 晚高峰时刻表与车次动态 LED；深层地下 8 番线（总武地下 B5F 1–4 番线 E235-1000 / 成田特快 E259、京叶地下 B4F 1–4 番线尽头式 E233-5000 / 武藏野 E231）。
- **`districts/yaesu/`** — 八重洲 234 m GrandRoof 白色光之帆及可步行 **2F GrandRoof 步行甲板**、南北 GranRoof 花园露台与木质休憩长椅、大丸东京店 1F/2F 及 GranTokyo 南塔 2F 入口；横跨外堀通 3 条斑马线直达东侧再开发群：**2026 新开业 TOFROM YAESU TOWER**（1F 几何光墙贯通通廊、2F 露台、B1/B2 东京八重洲巴士总站第 2 期 A 区 1–6 泊位）、**东京中城八重洲（Tokyo Midtown Yaesu）**（1F 商业中庭、2F **Yaesu Public** 白色灯箱美食空间、B1/B2 巴士总站第 1 期 B 区 11–16 泊位与实景停靠高速大巴、动态大巴发车时刻表）及 **2026-12 在建 YAESU CORE** 建筑计划告示牌与塔吊工地。
- **`districts/underground/`** — **B1 东京站一番街**（东京动漫人物街、のぞみ广场、东京点心乐园、东京拉面街、日本美食街、黑塀横丁、大丸 B1 美食街）、**B1 八重洲地下街（Yaechika）**（主大道黑白马赛克圆徽与黑柱数字灯箱、外堀地下 1/2 番街、东京咖喱四重奏，南北横廊已全线打通直达巴士总站 A/B 区）、**深层地下总武线（B2/B4/B5）与京叶线（1F/B1/B2 自动人行道长廊与 2 处 B2 检票口 / 南侧免票连廊 / B4 站台）**。
- **`districts/marunouchi/`** — **1F 丸之内中央广场西延段**（行幸通镜池、双侧银杏草坪与观景座椅）、**B1 GRANSTA MARUNOUCHI**、**B1 东京 Metro 丸之内线东京站（M17）与 Echika fit**、**B1 行幸地下画廊**（白色圆柱与博物馆展柜、新丸/丸大厦 B1 入口）以及完整可漫游 **KITTE 丸之内（JP Tower B1–6F）**：保存复原的 1931 旧东京中央邮便局白瓷柱廊、隈研吾绿松石玻璃与雪松挑空中庭、B1 KITTE GRANCHÉ（与丸之内 B1 无缝连通）、2F 环廊与博物空间，乘直达电梯登顶 **6F KITTE Garden 免费屋顶观景台**（`y = 22 m` 木栈道全景俯瞰红砖站舍与新干线轨道）。
- **`districts/north/`** — 北侧经大丸北门外步廊延伸至 **铁钢大厦（Tekko Building）**、**日本桥口与 Sapia Tower** 及 **TOKYO TORCH 公园**（常盘桥大厦入口、夜间锦鲤池、双侧榉树草坪与木椅、以及 2026-12 实况在建 ~277 m **Torch Tower** 围挡与 385 m/62F 建筑计划告示牌）。
- **`lifts/`** — 21 座单票区无障碍电梯（9 公共 + 12 闸内，共 58 个停靠层、114 条有向行程）。
- **`city/` & `signage/`** — 2026-12-15 东京站周边天际线（丸大厦、新丸大厦、JP Tower、GranTokyo 南北塔、TOFROM YAESU 250 m、东京中城八重洲 240 m、在建 YAESU CORE、常盘桥大厦与在建 ~277 m Torch Tower）与全站动态 LED 发车屏。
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
