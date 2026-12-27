import type { Localized } from '../../../i18n/index.ts'

function line(zh: string, en: string): Localized {
  return { 'zh-CN': zh, en }
}

// Fictional exchanges at the existing rendezvous points. No timetables or
// directions: a fragment heard in passing should never look like guidance.
export const plazaTalk = [
  {
    id: 1, x: -9, y: 6, z: -89,
    lines: [
      line('刚才那张照片，能再拍一次吗？', 'Can we take that photo again?'),
      line('怎么了？我觉得挺好啊。', 'Why? I thought it looked good.'),
      line('我闭着眼呢。你放大看。', 'Zoom in. My eyes are closed.'),
      line('好，这次我数到三。', 'Okay, on three this time.'),
    ],
  },
  {
    id: 2, x: 3, y: 6, z: -88,
    lines: [
      line('你们想吃什么？', 'What should we get for dinner?'),
      line('我想吃点热的。', 'Something hot.'),
      line('那就大阪烧？', 'Okonomiyaki?'),
      line('好啊，这次我要加芝士。', 'Sure. Extra cheese for me.'),
    ],
  },
  {
    id: 3, x: 8.8, y: 18, z: -24,
    lines: [
      line('你们小时候坐过夜车吗？', 'Ever take a night train as a kid?'),
      line('坐过！我一直趴在窗边。', 'Yeah! My nose was glued to the window.'),
      line('窗外那么黑，看什么呀？', 'What could you see in the dark?'),
      line('等着看下一个亮灯的小站。', 'The lights of the next little station.'),
    ],
  },
  {
    id: 4, x: -6, y: 18, z: 24,
    lines: [
      line('等一下，我好像忘了什么。', 'Hang on. I forgot something.'),
      line('雨伞？', 'Your umbrella?'),
      line('对！还在咖啡店门口。', 'Yes! I left it outside the café.'),
    ],
  },
  {
    id: 5, x: 104, y: 6, z: -94,
    lines: [
      line('谁还记得上次在这儿见面是哪年？', 'When did we last meet here?'),
      line('毕业那年吧。', 'The year we graduated?'),
      line('那天也这么冷。', 'It was this cold then, too.'),
      line('我还戴着那条围巾呢。', 'I’m still wearing the same scarf.'),
    ],
  },
]
