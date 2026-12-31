import type { Localized } from '../../../i18n/index.ts'

function line(zh: string, en: string): Localized {
  return { 'zh-CN': zh, en }
}

// Fictional slice-of-life exchanges overheard at Tokyo Station rendezvous points.
// No timetables or navigation directions: a passing remark should never read like guidance.
export const tokyoTalk = [
  {
    id: 1,
    x: -44,
    y: 0,
    z: -12,
    lines: [
      line('傍晚灯光一亮，红砖站舍倒映在水面真好看。', 'Once the evening lights turn on, the red brick glows in the reflecting pool.'),
      line('等一下，别动——把南北两个穹顶也一起拍进去。', 'Hold still—let me fit both octagonal domes into the frame.'),
      line('好冷啊，拍完咱们去丸之内喝杯热可可吧。', 'It’s chilly out here—hot cocoa in Marunouchi right after this?'),
    ],
  },
  {
    id: 2,
    x: -14,
    y: 0,
    z: -108,
    lines: [
      line('抬头看穹顶一圈，上面的十二生肖好像只有八个？', 'Look up around the dome—are there only eight zodiac reliefs up there?'),
      line('听说另外四个干支浮雕在佐贺的武雄温泉楼门上呢。', 'I read the other four are carved on the Takeo Onsen tower gate in Saga.'),
      line('辰野金吾的设计藏了好多小彩蛋啊。', 'Kingo Tatsuno really hid secrets everywhere in this station.'),
    ],
  },
  {
    id: 3,
    x: 102,
    y: -6,
    z: 22,
    lines: [
      line('总算在银之铃下面汇合了！你刚才在哪儿逛呢？', 'Finally found you under the Silver Bell! Where did you disappear to?'),
      line('路过 GRANSTA 甜品柜台，实在没忍住买了一盒限定费南雪。', 'I walked past the GRANSTA pastry counter and couldn’t resist limited-edition financiers.'),
      line('哈哈，我就猜到你会拎着伴手礼袋子过来。', 'Haha, I knew you’d show up carrying souvenir bags.'),
    ],
  },
  {
    id: 4,
    x: 48,
    y: 0,
    z: -42,
    lines: [
      line('駅弁屋祭里面的便当太多了，仙台牛舌还是海鲜便当？', 'Too many ekiben choices here—Sendai beef tongue or Hokkaido seafood?'),
      line('当然是拉一下绳子就能加热的牛舌便当！', 'Definitely the pull-string self-heating beef tongue bento!'),
      line('那我再顺手拿两瓶冰绿茶。', 'I’ll grab two bottles of cold green tea to go with it.'),
    ],
  },
  {
    id: 5,
    x: 170,
    y: -6,
    z: -68,
    lines: [
      line('动漫人物街每家店的橱窗都太可爱了吧。', 'Every single shop window on Character Street is way too cute.'),
      line('你手里已经三个玩偶袋子了，待会儿还要去点心乐园呢。', 'You’re already holding three plushie bags, and we haven’t even hit Okashi Land yet.'),
      line('现炸的薯片趁热吃肯定超香，走吧走吧！', 'Freshly fried potato chips straight from the kitchen—come on, let’s go!'),
    ],
  },
  {
    id: 6,
    x: 170,
    y: -6,
    z: 62,
    lines: [
      line('下班后闻到拉面街的汤头香味，肚子立刻咕咕叫了。', 'The second I smell the broth on Ramen Street, I’m starving.'),
      line('今天你想吃浓厚蘸面，还是清爽一点的盐味拉面？', 'Are we feeling thick dipping tsukemen tonight, or light shio ramen?'),
      line('冬天嘛，先来一碗热腾腾的蘸面加溏心蛋！', 'It’s winter—steaming tsukemen with a soft-boiled egg, no question!'),
    ],
  },
  {
    id: 7,
    x: 140,
    y: 6,
    z: -28,
    lines: [
      line('白色蓝条的 N700S 车头在站台灯下看起来好流线。', 'The white-and-blue N700S nose looks so sleek under the platform lights.'),
      line('这次订的是右侧 E 席吧？晴天经过静冈能看到富士山。', 'You booked the right-hand E seats, right? On a clear day you can spot Mt. Fuji past Shizuoka.'),
      line('虽然现在天黑了，但一路夜景也很浪漫呀。', 'It’s dark already, though the city lights flashing past are pretty magical too.'),
    ],
  },
  {
    id: 8,
    x: -84,
    y: 22,
    z: 112,
    lines: [
      line('从 KITTE 六楼屋顶看下去，新干线和山手线像铁道模型一样。', 'From up here on KITTE’s 6th-floor garden, all the trains look like a miniature diorama.'),
      line('吹着晚风看列车一列列进站，感觉能在这里站半小时。', 'Watching trains glide in with the evening breeze—I could stay up here half an hour.'),
      line('木栈道灯光暖暖的，冬天晚上也特别惬意。', 'The warm lights along the cedar deck make winter evenings feel cozy.'),
    ],
  },
  {
    id: 9,
    x: -148,
    y: 26,
    z: -62,
    lines: [
      line('新丸大厦七楼的露台正对着东京站中轴线，视野绝了！', 'Shin-Maru’s 7th-floor terrace lines straight up with Tokyo Station’s axis—what a view!'),
      line('刚在丸之内ハウス点了热红酒和小食，端到露台坐会儿？', 'I just ordered mulled wine and snacks at Marunouchi House—want to take them out here?'),
      line('太棒了，看着红砖站舍和八重洲高楼群发呆最舒服。', 'Perfect—just unwinding with the red-brick station and Yaesu skyline ahead.'),
    ],
  },
  {
    id: 10,
    x: -204,
    y: 0,
    z: 16,
    lines: [
      line('丸之内仲通的香槟金色树灯每年十二月都这么温柔。', 'The champagne-gold tree lights along Marunouchi Nakadori feel so warm every December.'),
      line('脚下还是欧洲石板路，走起来真有圣诞集市的气氛。', 'With the cobblestones underfoot, it feels like a winter holiday market.'),
      line('南边帝国剧场那边正在重建，好期待几年后的新街区。', 'Look south—the Imperial Theatre block is rebuilding; can’t wait to see what rises there.'),
    ],
  },
  {
    id: 11,
    x: -162,
    y: 0,
    z: -158,
    lines: [
      line('你在丸善书店挑了这么久，最后买了哪几本？', 'You browsed Maruzen forever—what books did you end up picking?'),
      line('一本东京建筑散步图鉴，还有一本口袋文库本小说。', 'An illustrated Tokyo architecture walking guide and a pocket paperback novel.'),
      line('OAZO 中庭挑高又安静，逛完书店正好坐下翻两页。', 'OAZO’s atrium is so tall and calm—great place to flip through a few pages.'),
    ],
  },
  {
    id: 12,
    x: -102,
    y: 0,
    z: 222,
    lines: [
      line('东京国际论坛这个玻璃船体屋顶，每次抬头都觉得好震撼。', 'Rafael Viñoly’s glass boat-hull roof at International Forum amazes me every time.'),
      line('半空中的玻璃天桥像漂浮在钢桁架之间一样。', 'Those glass skybridges look like they’re floating right inside the steel trusses.'),
      line('趁音乐会还没开场，我们去上面拍张剪影吧。', 'Before the concert starts, let’s grab a silhouette shot of the trusses.'),
    ],
  },
  {
    id: 13,
    x: 332,
    y: 6,
    z: 54,
    lines: [
      line('中城八重洲二楼的 Yaesu Public 气氛好轻松，完全不像传统车站。', 'Yaesu Public up on Midtown’s 2nd floor feels so relaxed—nothing like a typical transit hub.'),
      line('等楼下夜间巴士之前，在这儿喝杯手冲咖啡刚刚好。', 'Sipping pour-over coffee up here before catching the coach downstairs is ideal.'),
      line('今年旁边 TOFROM YAESU 也开了，八重洲这边越来越热闹。', 'With TOFROM YAESU opening next door this year, all of Yaesu is buzzing.'),
    ],
  },
  {
    id: 14,
    x: 221,
    y: 0,
    z: -280,
    lines: [
      line('快看广场水池里的锦鲤，夜灯照着红白花纹好清楚！', 'Look at the koi in the plaza pond—the evening lights make their colors pop!'),
      line('再抬头看北边那栋正在建的 Torch Tower，塔吊都伸进夜空里了。', 'And look up north at Torch Tower rising—those four cranes reach straight into the night sky.'),
      line('听说封顶以后会有 385 米高，现在就已经压迫感十足了。', 'They say it’ll top out at 385 meters, and it already towers over everything.'),
    ],
  },
  {
    id: 15,
    x: -103.5,
    y: -6,
    z: 164.6,
    lines: [
      line('TOKIA 地下这个露天沉降广场真舒服，晚上吹着微风一点不闷。', 'TOKIA’s open-air sunken plaza feels so fresh—not stuffy at all even underground.'),
      line('楼上刚买了 VIRON 的法棍，顺便来楼下排一顿大阪烧きじ？', 'I just grabbed a baguette at VIRON upstairs—shall we line up for Okonomiyaki Kiji down here?'),
      line('太会安排了，吃完正好散步去国际论坛听演出！', 'Best plan ever—and we can stroll straight into the International Forum afterward!'),
    ],
  },
  {
    id: 16,
    x: 259,
    y: 6,
    z: 114,
    lines: [
      line('站在 GranTokyo 南塔二楼玻璃窗边，外堀通对面全都一览无余。', 'From GranTokyo South’s 2nd-floor windows, you can see straight across Sotobori-dori.'),
      line('中城八重洲旁边那块在建的 YAESU CORE，两台红色塔吊好醒目。', 'Look at those two red tower cranes over YAESU CORE right beside Midtown Yaesu.'),
      line('八重洲每隔一年来都能看到全新的风景呢。', 'Every single year you come back to Yaesu, the skyline has transformed again.'),
    ],
  },
  {
    id: 17,
    x: -19,
    y: 6,
    z: -133,
    lines: [
      line('这面裸露的红砖墙真的是 1914 年大正时代留下来的原砌砖墙吗？', 'Are these exposed red-brick walls really original 1914 masonry from when Tokyo Station opened?'),
      line('对！东京站画廊特意把钢骨和百年旧砖完整露出来做展厅。', 'Yes! Tokyo Station Gallery intentionally left the century-old brick walls exposed inside the galleries.'),
      line('走出去就是北穹顶二楼回廊，近距离看十二干支浮雕太震撼了！', 'And stepping onto the 2nd-floor North Dome balcony puts you right at eye level with the zodiac reliefs!'),
    ],
  },
  {
    id: 18,
    x: -19,
    y: 6,
    z: 133,
    lines: [
      line('东京站大饭店二楼长廊好安静，完全听不到外面车站的喧嚣。', 'The Tokyo Station Hotel’s 2nd-floor corridor is so serene—you barely hear the rush outside.'),
      line('刚在一楼壁炉大堂喝完下午茶，现在去南穹顶回廊俯瞰车站大厅吧。', 'After tea by the 1st-floor fireplace lobby, let’s head to the South Dome balcony to overlook the hall.'),
      line('住在百年重要文化财里看八角穹顶，真是东京最独一无二的体验。', 'Overlooking the octagonal dome from inside a 1915 heritage hotel is a one-of-a-kind Tokyo experience.'),
    ],
  },
  {
    id: 19,
    x: -348,
    y: 0,
    z: -10,
    lines: [
      line('从和田仓喷水公园回头往东看，行幸通笔直对准三百米外的东京站红砖站舍！', 'Look back east from Wadakura Fountain Park—Gyoko-dori aims straight at red-brick Tokyo Station!'),
      line('西边护城河对面就是江户城的古老石垣和黑松，灯光倒映在水面上好静谧。', 'And across the moat stand Edo Castle’s ancient stone walls and black pines reflecting in the water.'),
      line('从新干线月台一路走到皇居护城河，东京的古今风景都在这条轴线上了。', 'Walking from the Shinkansen platforms right to the Imperial Moat sums up all of Tokyo.'),
    ],
  },
  {
    id: 20,
    x: -222,
    y: 0,
    z: -78,
    lines: [
      line('丸之内露台这边晚上好松弛，橘色遮阳帆底下吹着微风喝咖啡真舒服。', 'Marunouchi Terrace feels so relaxed at dusk—coffee beneath the orange sails and steel pergola.'),
      line('对面就是新丸大厦和仲通的香槟金灯光树，一会儿还能逛去二重桥广场。', 'Shin-Maru and Nakadori’s champagne-gold trees are right across the street, and Nijubashi Square is next door.'),
      line('难怪下班后的丸之内越来越像欧洲街区了！', 'No wonder Marunouchi after work feels just like a European promenade!'),
    ],
  },
  {
    id: 21,
    x: 136.8,
    y: 6,
    z: -56,
    lines: [
      line('刚才在 DELICA STATION 买了两盒热腾腾的牛肉便当，咱们进前面玻璃候车室坐着等吧。', 'I just picked up two hot ekiben at DELICA STATION—let’s relax inside the glass waiting room ahead.'),
      line('14 番线的 N700S 希望号已经进站停稳了，等会儿发车前五分钟出来正好。', 'Our N700S Nozomi on Track 14 is already docked—we can step right out five minutes before departure.'),
      line('冬天能在暖和的候车室里隔着玻璃看新干线，真幸福！', 'Watching Shinkansen pull in through the glass from a cozy heated waiting room is pure bliss!'),
    ],
  },
  {
    id: 22,
    x: 304,
    y: 0,
    z: 22,
    lines: [
      line('外堀通晚高峰好热闹，黑漆 JPN Taxi、JR 高速大巴还有红色丸之内免费巴士川流不息。', 'Sotobori-dori is alive at evening rush—black JPN Taxis, JR coaches, and red Marunouchi Shuttles rolling by.'),
      line('前面红灯刚亮，车队在斑马线前面整整齐齐停住了，咱们趁绿灯过马路回 GrandRoof 吧。', 'The signal just turned red and traffic stopped neatly behind the crosswalk—let’s cross back to GrandRoof!'),
      line('顺路还能从八重洲中央口下去逛一番街买伴手礼！', 'And we can drop right down Yaesu Central into First Avenue for souvenirs!'),
    ],
  },
  {
    id: 23,
    x: -172,
    y: -6,
    z: -210,
    lines: [
      line('大手町站真是名副其实的五线迷宫，丸之内、东西、千代田、半藏门、三田线全在这儿交汇！', 'Otemachi truly is a 5-line mega-hub—Marunouchi, Tozai, Chiyoda, Hanzomon, and Mita all meet here!'),
      line('往南沿着地下连廊不用出地面就能一路走到丸大厦、二重桥前和有乐町呢。', 'Heading south underground, you can walk all the way to Marubiru, Nijubashimae, and Yurakucho without ever stepping outside!'),
      line('先坐扶梯上去看看「大手町之森」，还能搭红色丸之内免费巴士回东京站。', 'Let’s ride the escalator up to Otemachi Forest first—and even catch the red Marunouchi Shuttle!'),
    ],
  },
  {
    id: 24,
    x: 251,
    y: 6,
    z: -312,
    lines: [
      line('常盘桥大厦二楼的 TOKYO TORCH Terrace 露台视野太绝了！', 'The 2nd-floor TOKYO TORCH Terrace balcony at Tokiwabashi Tower has an unbeatable view!'),
      line('低头是发光的锦鲤水池，正北抬头就是 277 米高、顶着四台红色塔吊的 Torch Tower。', 'Below glows the koi pond, and straight north looms 277-meter Torch Tower crowned with four red cranes.'),
      line('等 2028 年封顶到 385 米的时候，咱们一定要再来这里吃晚餐打卡！', 'When it tops out at 385 meters in 2028, we have to come right back here for dinner!'),
    ],
  },
  {
    id: 25,
    x: -17.8,
    y: 6,
    z: -12,
    lines: [
      line('从丸之内中央口走上二楼，正好站在皇室御车寄正上方，透过大拱窗能笔直望见行幸通和皇居！', 'Climbing upstairs from Marunouchi Central puts you right above the Royal Portico—looking straight down Gyoko-dori!'),
      line('往北走几步是虎屋东京的红砖茶寮，往南走就是经典的 Bar Oak 橡木酒吧。', 'A few steps north is Toraya Tokyo’s red-brick tea salon, and south lies the classic Bar Oak.'),
      line('原来整条 186 米的丸之内红砖二层长廊还能把南北两座八角穹顶的内回廊全连在一起！', 'I love how the entire 186-meter 2F red-brick spine connects both North and South Dome inner balconies!'),
    ],
  },
  {
    id: 26,
    x: 137.4,
    y: 6,
    z: 117.5,
    lines: [
      line('找到了！这就是东海道新干线的 0 公里起点里程碑（0キロポスト）！', 'Found it! This is the Tokaido Shinkansen 0 km origin milestone!'),
      line('日本所有通往大阪、九州还有东北的干线铁路，里程全都是从东京站这里从零开始算的。', 'Every major trunk line to Osaka, Kyushu, and Tohoku measures its distance from zero right here at Tokyo Station.'),
      line('待会儿去 1、2 番线中央线和 20、21 番线东北新干线，也能顺路打卡那边的 0 km 起点碑！', 'Let’s also spot the 0 km markers over on Chuo Platform 1-2 and Tohoku Shinkansen 20-21!'),
    ],
  },
] as const
