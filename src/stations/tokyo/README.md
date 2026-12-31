# 东京站（Tokyo Station）

现已开放可漫游（`src/stations/registry.ts` 中 `enabled: true`），完整覆盖 7 个高程层（`B5 / B4 / B2 / B1 / 1F / 2F / 3F`）、28 条实景轨道（地上 20 番线 + 深层地下 8 番线）、12 处 JR 检票口、18 座无障碍电梯、70 段楼梯/自动扶梯、6 条京叶 B2 自动人行道与 107 处可检索三语地标。

## 已建成范围（Phase 1 + Phase 2）

- **`station/`** — 335 m 复原丸之内红砖站舍、南北八角穹顶、皇室中央车寄、1F 北自由通路、1F/B1 GRANSTA TOKYO、银之铃广场、Square Zero、动轮广场、10 处 1F/B1 JR 检票口与新干线换乘口。
- **`rail/`** — 地上 20 番线（3F 中央快速 1–2、2F 山手/京滨东北 3–6、上野东京/东海道 7–10、JR 东海东海道新干线 14–19、JR 东日本东北/上越/北陆新干线 20–23）含 18:18 晚高峰时刻表与车次动态 LED；深层地下 8 番线（总武地下 B5F 1–4 番线 E235-1000 / 成田特快 E259、京叶地下 B4F 1–4 番线尽头式 E233-5000 / 武藏野 E231）。
- **`districts/yaesu/`** — 八重洲 234 m GrandRoof 白色光之帆及可步行 **2F GrandRoof 步行甲板**、南北 GranRoof 花园露台与木质休憩长椅、大丸东京店 1F/2F 及 GranTokyo 南塔 2F 入口。
- **`districts/underground/`** — **B1 东京站一番街**（东京动漫人物街、のぞみ广场、东京点心乐园、东京拉面街、日本美食街、黑塀横丁、大丸 B1 美食街）、**B1 八重洲地下街（Yaechika）**（主大道黑白马赛克圆徽与黑柱数字灯箱、外堀地下 1/2 番街、东京咖喱四重奏、2026 TOFROM YAESU 地下 A 区与东京中城八重洲地下 B 区入口）、**深层地下总武线（B2/B4/B5）与京叶线（1F/B1/B2 自动人行道长廊与 2 处 B2 检票口 / 南侧免票连廊 / B4 站台）**。
- **`districts/marunouchi/`** — **1F 丸之内中央广场西延段**（行幸通镜池、双侧银杏草坪与观景座椅）、**B1 GRANSTA MARUNOUCHI**、**B1 东京 Metro 丸之内线东京站（M17）与 Echika fit**、**B1 行幸地下画廊**（白色圆柱与博物馆展柜、新丸/丸大厦 B1 入口）及 **KITTE 丸之内 B1 入口与南向艺术走廊**。
- **`lifts/`** — 18 座单票区无障碍贯通电梯（6 公共 + 12 闸内，共 46 个停靠层、78 条有向行程）。
- **`city/` & `signage/`** — 2026-12-15 东京站周边天际线（丸大厦、新丸大厦、JP Tower / KITTE、GranTokyo 南北塔、已开业 TOFROM YAESU、东京中城八重洲、在建 YAESU CORE、以及北侧常盘桥在建 ~277 m Torch Tower）与全站动态 LED 发车屏。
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
