# JR 车站漫游文档

[项目首页](../README.md) · [协作约定](../AGENTS.md) · [随包发布的素材与许可](../public/CREDITS.txt)

## 按任务查找

| 我想做什么 | 从这里开始 |
| --- | --- |
| 第一次进站、查按键或切换语言 | [快速开始](../README.md#快速开始) · [操作](../README.md#操作) |
| 按路线走一遍 | [七条步行路线](walkthrough.md) · [实机画廊](umeda-progress.md#实机画面) |
| 接手大阪站与梅田的模型 | [暂停位置与已完成范围](umeda-progress.md) · [尚未完成的工作](umeda-progress.md#接手顺序) |
| 核对现场位置、时代和开放范围 | [实景取舍与数据基底](osaka-reference.md) · [分区资料](#分区资料) |
| 了解并使用离线实景素材子模块 | [子模块说明与使用必要性](development.md#实景素材子模块) · [素材库总览](../references/README.md) · [梅田商业体索引](../references/osaka/INDEX.md) |
| 修改场景、导航、交互、多站架构或翻译 | [代码入口与多站目录规范](development.md#代码入口) · [导航烘焙](development.md#导航烘焙) · [按风险选测试](development.md#验证矩阵) |
| 复查帧率、画面或遮挡 | [渲染与 4K 实测](rendering-review.md) · [机位工具](development.md#浏览器和机位) · [通行与镜头验收](umeda-progress.md#本轮验证) |
| 构建离线包或重新生成素材 | [本地启动与生产包](development.md#本地启动) · [离线资源工具](development.md#资源再生成) · [来源和分发条件](../public/CREDITS.txt) |

## 分区资料

[实景校对总览](osaka-reference.md)记录参照日期、冲突时的取舍和跨区换乘。以下各页按行走区域保存原始来源链接、采用的事实和近似处理。

- [轨道与列车](reference/rail.md)：高架和地下站台、编组与门位、上屋、架线、发车标、候车列。
- [站房与检票口](reference/station.md)：JR 大厅、M2、御堂筋、East Court、连络桥口及街面接续。
- [北侧](reference/north.md)：LUCUA、钟琴广场、北门大厦上层、Grand Front、Grand Green 和梅北公园。
- [东南侧](reference/east-south.md)：友都八喜、LINKS、阪急、茶屋町、阪神和南门大厦。
- [西侧](reference/west.md)：KITTE、INOGATE、HERBIS、丸大楼、机场巴士及 DIAMOR。

## 维护边界

玩家可见的变化写入首页或路线，构建、命令和排障写入开发指南。模型采用的证据和估算写在分区资料；离线收集的商业体楼层图、建筑图纸与实景照片统一归档在独立私有子模块 [`references/`](development.md#实景素材子模块)，不放入主仓 `docs/`、`public/` 或 `dist/`。素材署名、许可链接与依赖许可文本保留在 `public/CREDITS.txt`，由游戏内链接直接访问。

记录阶段交付时，在进度页维护当前暂停点、未完成事项和带版本的验收结论。性能数据按机位归入渲染评审，不在其他文档复制整张结果表。

## 历史归档

以下文件保留当时的任务与证据，用来追溯设计决定，不是新的工作指令。

| 记录 | 用途 |
| --- | --- |
| [2026-12-14 固定 4K 改造](superpowers/plans/2026-12-14-osaka-4k.md) | 走跑切换、按需加载、铁路和渲染基础 |
| [2026-12-14 渲染评审](rendering-review/2026-12-14.md) | 首次固定 4K 与更早的分档画质对照，不作当前性能基线 |
| [2026-12-15 起的梅田建设](superpowers/plans/2026-12-15-umeda.md) | 已完成的区域任务、涉及模块和原始验证思路 |
