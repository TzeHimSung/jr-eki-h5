# 大阪站 4K 漫游渲染评审

2026-12-14 · Windows · Ryzen 7 9800X3D · GeForce RTX 5080 16 GB · 3840 × 2160，60 Hz

**新版仅提供 4K 极致画质。** 16:9 窗口始终渲染 3840 × 2160，再由浏览器缩放显示。其他比例维持约 829 万像素，不叠加系统缩放倍率，也不根据帧率降档。按 Esc 可以开启实际尺寸与帧率显示。下方旧评审中的三档画质已移除。

## 新旧实机画面对照

| 区域 | 旧版极致 | 新版 4K |
| --- | --- | --- |
| 2F 北广场 | [![原北广场](rendering-review/before-atrium.jpg)](rendering-review/before-atrium.jpg) | [![光時計、扶梯与左右屏幕](rendering-review/chrome-4k-north-plaza.jpg)](rendering-review/chrome-4k-north-plaza.jpg) |
| 1F 中央口 | [![原中央口](rendering-review/before-concourse.jpg)](rendering-review/before-concourse.jpg) | [![中央通道、盲道与售票机](rendering-review/chrome-4k-concourse.jpg)](rendering-review/chrome-4k-concourse.jpg) |
| 时空广场 | [![原时空广场](rendering-review/before-toki.jpg)](rendering-review/before-toki.jpg) | [![桁架、金钟和休息区](rendering-review/chrome-4k-plaza.jpg)](rendering-review/chrome-4k-plaza.jpg) |
| Grand Front 南馆 | [![原商业通廊](rendering-review/before-grand-front.jpg)](rendering-review/before-grand-front.jpg) | [![商业中庭与分层橱窗](rendering-review/chrome-4k-GrandFront.jpg)](rendering-review/chrome-4k-GrandFront.jpg) |

两列均为本机 Chrome 4K 截图。原版截图取自转镜头后，新版隐藏 HUD；由于建筑、距离和相机重新定位，属于同区域对照而非同一像素构图。旧版四个场景在 4K 下短测均为 60 FPS，P95 为 16.8 ms，不能由此推算显卡还有多少余量。

| 新增可进入区 | 近景验证 |
| --- | --- |
| [![高架站台](rendering-review/chrome-4k-track1.jpg)](rendering-review/chrome-4k-track1.jpg) | [![连络桥口检票区](rendering-review/chrome-bridge.jpg)](rendering-review/chrome-bridge.jpg) |
| [![梅北 21 番](rendering-review/chrome-4k-track21.jpg)](rendering-review/chrome-4k-track21.jpg) | [![梅北地下口](rendering-review/chrome-umekita.jpg)](rendering-review/chrome-umekita.jpg) |
| [![梅北公园](rendering-review/chrome-4k-park.jpg)](rendering-review/chrome-4k-park.jpg) | [![喷泉](rendering-review/chrome-fountain.jpg)](rendering-review/chrome-fountain.jpg) |
| [![Grand Front 糕点橱窗](rendering-review/chrome-window.jpg)](rendering-review/chrome-window.jpg) | [![同一橱窗横移 1.2 米](rendering-review/chrome-window-shifted.jpg)](rendering-review/chrome-window-shifted.jpg) |

## 渲染与空间

- [画面管线](../src/core/film.ts)：浮点 HDR 主画面，申请 4× MSAA，4096² PCF 阴影。半分辨率 GTAO 复用主画面的深度，四分之一分辨率提取高亮并使用多级模糊，最后 ACES 映射至 sRGB。导视文字和界面分开绘制。
- [地面与灯光](../src/stations/osaka/environment.ts)：室内外主光和环境光平滑过渡。石材地面直接接收阴影，并结合局部溢光纹理和逐帧更新的 1920 × 1080 平面反射。轨道、室外步道和草坪不作镜面处理。PBR 材质使用本地 2K KTX2 贴图，人物保留轻量脚底接触阴影。
- [地理数据](../tools/city.py)：保留原 3,472 条轮廓的米制尺度，另提取 771 栋建筑的 LOD2 面及 838 个道路面。[步行数据](../tools/osm.py) 从大阪站周边截取 1,028 段候选路径，结合手工重建的出入口、楼层和楼梯，按公共区域与可检票路线分别[烘焙寻路网格](../tools/bake.mjs)。城市分区优先创建近处几何，不依赖运行时外部地图服务。
- [站台与列车](../src/stations/osaka/rail.ts)：高架 1–11 番、地下 21–24 番分别设置停靠点。六类车辆外形、屏蔽门或升降索、发车屏和音效共用从 18:18 起算的模拟时钟。玩家可进出检票区、候车和换乘，不可踏入轨道或上车。
- 参考：[JR 西日本构内图和番线](https://eki.jr-odekake.net/premises?id=0610130)、[站台设施对照](https://ycs3120.com/feature/platform-doors/jr-west/osaka/)、[大阪站广场](https://osakastationcity.com/green/)、[时空广场尺寸](https://osaka-info.jp/experience/ja/osaka/spot/544)、[大阪市梅田换乘路线](https://www.city.osaka.lg.jp/toshikeikaku/page/0000369380.html)。外观、楼层和方向尽量贴近公开资料，但并非测绘级模型；轨道走向、地下空间、店铺、街巷及车辆时刻仍有模拟和简化。

## 4K 转镜头实测

生产构建，Playwright 启动无头 Chrome 和 Edge，ANGLE / Direct3D 11，DPR 1。每个位置等待 1.2 秒后截图，再等待 350 ms，连续转动视角约 3.6 秒。绘制调用与三角形数取 Chrome 最后一个采样帧，含阴影、反射和后处理；数值随人流、列车及视角变化。

| 区域 | Chrome FPS / P95 ms | Edge FPS / P95 ms | 绘制调用 | 三角形 |
| --- | ---: | ---: | ---: | ---: |
| 北广场 | 60.0 / 16.8 | 60.0 / 16.8 | 1,510 | 4,492,312 |
| 时空广场 | 60.0 / 16.7 | 60.0 / 16.8 | 1,653 | 3,233,246 |
| 中央口 | 60.0 / 16.7 | 60.0 / 16.8 | 1,278 | 3,304,520 |
| Grand Front 南馆 | 60.0 / 16.8 | 60.0 / 16.8 | 1,444 | 4,363,495 |
| 梅北公园 | 60.0 / 16.8 | 60.0 / 16.8 | 650 | 2,974,692 |
| 1 番站台 | 60.0 / 16.7 | 60.0 / 16.8 | 2,189 | 3,804,028 |
| 21 番站台 | 60.0 / 16.8 | 60.0 / 16.8 | 674 | 2,514,499 |

选站后到测试接口就绪约 3.5 秒（Chrome）和 3.4 秒（Edge）。另一次同机完整回归期间，每 2 秒使用 nvidia-smi 采样，整张 RTX 5080 的显存占用最高为 5,982 MiB，包含桌面和其他应用，不代表游戏独占显存或瞬时峰值。帧率按 requestAnimationFrame 统计，不能代表全程最低帧率或其他机器的性能。

## 复测

依次运行 `npm test`、`npm run build`、`npm run check`。本轮通过 35 项 Node 测试，涵盖 50 个目的地的 2,450 条有向路线、检票次数、实际角色碰撞和 50 段楼梯双向走跑。两个浏览器均通过 390 × 844、1920 × 1080、3440 × 1440 和 3840 × 2160 的缓冲区、像素和 HUD 检查；各进出 5 次后没有遗留场景、活动 Worker 或未关闭的声音上下文。截图输出于 `.cache/screens/`。窄屏为桌面浏览器模拟视口，不代表支持触屏操作。

<details>
<summary>历史记录：ea44d5d 的三档画质和 Intel UHD 750 评审（已不适用于新版）</summary>

评审日期 2026-12-14 · 代码版本 [`ea44d5d`](https://github.com/TzeHimSung/jr-eki-h5/commit/ea44d5da1bb184007a24f163dda844296be871a2) · 范围为进入大阪站后的第三人称漫游

## 评审结论

**建议保留「高画质」作为默认档，优先改善光影和近景材质。** 当前画面偏风格化，站内导视清楚，楼层关系容易辨认，地砖倒影能表现商铺和灯带的位置。以现代写实 3D 游戏为参照，整体观感属中低水平。主要差距在建筑表面细节、人物投影和站厅内外的明暗变化。

本次在 1080p 窗口下测试时，「高画质」和「极致」都达到了 1920 × 1080。切换到「极致」后，最容易看到的变化是地面倒影更清晰、移动时更新更及时，远处的行人也更多。三档共用建筑模型、材质和灯光，调高档位无法补足这些细节。

## 实机画面

以下为同一版本的 Chrome 高画质截图，点击可查看原图。

| 2F 北广场 | 1F 中央口 | Grand Front 南馆 |
| --- | --- | --- |
| [![北广场的指示牌、扶梯和地面倒影](rendering-review/north-plaza.jpg)](rendering-review/north-plaza.jpg) | [![中央口的顶灯、闸机和行人](rendering-review/concourse.jpg)](rendering-review/concourse.jpg) | [![南馆的玻璃栏杆与商铺橱窗](rendering-review/grand-front.jpg)](rendering-review/grand-front.jpg) |
| 招牌和扶梯的倒影清晰可辨。 | 顶灯密集，但闸机和人物周围的明暗变化较弱。 | 暖色橱窗与天空有明显色差，近看店内陈设偏平。 |

## 三档画质的实际差别

每次进入车站都会选择「高画质」。按 `Esc` 打开漫游设置，可以切换画质并勾选「显示帧率」，返回场景后即可看到 FPS 和实际渲染尺寸。

| 项目 | 流畅 | 高画质（默认） | 极致 |
| --- | --- | --- | --- |
| 初始渲染尺寸 | 高度最多 800 px | 最大 2340 × 1050，保持宽高比 | 窗口宽高各乘以设备像素比，倍率最高 1.35 |
| 运行中调整 | 动态，目标高度上限 850 px | 动态，目标高度上限 1250 px | 不随帧率调整 |
| 当前楼层的地面反射 | 关闭 | 576 × 288，通常每两帧更新一次 | 1024 × 512，每帧更新 |
| 同层行人显示距离 | 23 m 以内 | 41 m 以内 | 66 m 以内 |
| 行人筛选 | 每条路线隔一个显示一个 | 不额外抽减 | 不额外抽减 |

流畅和高画质每约 1.1 秒检查一次帧率。低于 33 FPS 时，宽高各缩小 10%，高于 45 FPS 时各提高 4.5%。缩放倍率的下限为 0.48，常规上限为 1，并受表中的高度限制。两档都不会主动超出窗口的逻辑尺寸。行人还受视野、楼层和可行走区域限制。

实现见 [画质初始化](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/game.ts#L62-L85)、[动态分辨率](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/game.ts#L326-L341)、[地面反射](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/environment.ts#L184-L198) 和 [行人筛选](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/people.ts#L211-L232)。

## 影响画面真实感的因素

### 光影

场景使用 1 盏半球光、2 盏平行光和时空广场两座钟旁的 2 盏点光源。多数灯带和招牌用不受场景光照影响的材质表现亮度。地面的店铺溢光、灯斑和局部遮蔽在场景创建时绘入纹理。

渲染器未开启实时阴影。人物脚下的暗部来自一张渐变贴图，形状不会随光源方向或人物姿势改变。站厅里能看到顶灯倒影，人物和闸机却缺少相应的方向性投影，这是画面显得平的主要原因。

参见 [环境照明](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/environment.ts#L200-L249)、[地面光照纹理](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/environment.ts#L79-L134)、[钟旁光源](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/station.ts#L121-L125) 和 [人物脚下阴影](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/people.ts#L129-L140)。

### 材质与建筑

墙体、钢材和玻璃使用 Three.js 的标准物理材质，通过固定的粗糙度和金属度区分表面。本次遍历场景材质时，法线、粗糙度、金属度和环境遮蔽（AO）四类贴图的使用数量均为 0。地砖由自定义着色器生成砖缝、颗粒和反射，细节比大面积墙面更丰富。

建筑主要由基础几何体组合并批量绘制。商铺陈设和远景窗格大量使用 Canvas 绘制的平面纹理。远看容易识别店铺和楼群，靠近橱窗横向移动时，陈设之间缺少前后层次和视差。

参见 [基础材质与实例化绘制](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/art.ts#L12-L130)、[地砖着色器](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/environment.ts#L6-L78)、[橱窗绘制](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/shops.ts#L16-L157) 和 [建筑立面](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/stations/osaka/environment.ts#L250-L312)。

### 渲染管线

项目使用 Three.js r187 的 WebGL 2 前向渲染管线，直接绘制场景，输出为 sRGB。本机主画面实测为 4× MSAA 抗锯齿。天空由着色器生成，远景使用指数雾。地面倒影通过额外的镜像视角绘制，仅在角色与对应楼层的高度差小于 2.7 m 时启用。

当前没有实时全局光照、光线追踪、屏幕空间环境遮蔽（SSAO）、全屏泛光（Bloom）或 HDR 色调映射。局部光晕由精灵贴图模拟。

参见 [渲染器初始化](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/game.ts#L41-L47)、[逐帧绘制](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/game.ts#L274-L285) 和 [光晕与阴影贴图](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/src/core/art.ts#L260-L293)。

## 1080p 静止场景实测

测试使用生产构建、无头 Chrome 和 Intel UHD Graphics 750 核显，浏览器通过 ANGLE 使用 Direct3D 11。窗口为 1920 × 1080，设备像素比为 1。角色停在 2F 北广场初始位置，面向大阪站，镜头保持静止。

| 画质 | 初始渲染尺寸 | 采样时渲染尺寸 | 采样时帧率 |
| --- | ---: | ---: | ---: |
| 流畅 | 1422 × 800 | 1511 × 850 | 50.0 FPS |
| 高画质 | 1866 × 1050 | 1920 × 1080 | 50.0 FPS |
| 极致 | 1920 × 1080 | 1920 × 1080 | 42.9 FPS |

按高画质、极致、流畅的顺序测试，每档等待约 3.4 秒后读取最近一次帧率统计。数值只代表该位置的短时表现，无法推断全程平均帧率或快速转动镜头时的卡顿情况。流畅和高画质读数相同，也不足以说明两档的渲染开销相同。

## 建议的改进顺序

| 优先级 | 改进项 | 验证方法 |
| --- | --- | --- |
| 1 | 为近处人物和主要结构增加动态投影，评估用环境遮蔽补足墙脚、闸机底部的接触阴影。 | 在中央口观察人物走过闸机时的投影和脚底接触感，检查转动镜头时阴影是否闪烁。 |
| 2 | 给石材、金属和墙面补充法线与粗糙度贴图，为近处橱窗增加分层陈设。 | 在 Grand Front 南馆贴近橱窗横向移动，检查高光变化和陈设视差。 |
| 3 | 分区调整站厅、店铺和室外的照明，再评估色调映射与轻量泛光。 | 从北广场走入站厅，对比室内外亮度，确认浅色招牌和发车信息仍清晰可读。 |

每次只改一组效果，在相同设备、视角和实际渲染尺寸下对比截图与帧时间，避免动态降分辨率掩盖性能变化。可用 [浏览器测试](https://github.com/TzeHimSung/jr-eki-h5/blob/ea44d5d/tests/browser.mjs#L222-L264) 补测北广场、站厅和时空广场转动镜头时的平均 FPS 与第 95 百分位帧时间。

</details>
