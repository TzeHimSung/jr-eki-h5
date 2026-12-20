import {
  advanceTraffic,
  createTrafficEngine,
  crosswalkPaint,
  fleet,
  laneAt,
  masts,
  poleClear,
  project,
  roadWidth,
  signalState,
  type Drive,
  type TrafficNetworkConfig,
  type Vehicle,
} from '../../../kit/traffic/engine.ts'

// Signed OSM way IDs, in driving order. Negative means the returning
// direction of a *two-way* road. Split carriageways have their own IDs.
export const osakaTrafficConfig: TrafficNetworkConfig = {
  routeSpecs: [
    [
      '176 North',
      [
        485150928, 172476868, 1501623159, 850436190, 850436192, 1008762537, 857971103, 858049484, 857971104,
        555472027, -1008762536, -1063529050, -882193655, -172345664, -1473775434, 172345672,
      ],
    ],
    [
      '176 South',
      [
        615797035, 724662763, 1473775434, 172345664, 882193655, 1063529050, 1008762536, 970529501, 1008762535,
        850436188, 850418184, 255178455, 1363501997, 32538144,
      ],
    ],
    [
      'Umeda North',
      [1101024776, 1073769361, 1101024779, 1073769364, 1011009038, 1562141047, 1347368445, 1314389102],
    ],
    [
      'Umeda South',
      [220190712, 1347368441, 87365328, 1011009036, 485150924, 1073769363, 1011009021, 1011009028],
    ],
    [
      'Yotsubashi - Ogimachi',
      [
        173464865, 1101022364, 1101022363, 173601367, 1011009015, 1501623157, 1501623152, 1501623155,
        1501623154, 484696635, 724662764, -1069584114, 874525545, 1011000495, 724662765,
      ],
    ],
    [
      'Ogimachi - Herbis',
      [
        -724662765, -1011000495, -874525545, 1069584114, 1061700554, 1073769370, 555472031, 1011009011,
        87365344, 1011009021, 1011009028,
      ],
    ],
    ['Kujo East', [-133147955, -255180001, 1347675257, 1347368445, 35261977, 485150919, 172345672]],
    [
      'Kujo West',
      [
        172345662, 724662763, 1473775434, 788888924, 1421514227, 1347368441, 1347675243, 1347675256, 255180001,
        133147955,
      ],
    ],
  ],
  // The streets around the Marubiru site have formal crossings
  // but do not carry the animated arterial traffic.
  extraMarkedRoadIds: ['w44394396', 'w1011009031', 'w1501623156'],
  // Reserve the interior of the tight junctions where separate directed
  // ways in the source share a node or cross on a turn.
  junctions: [
    [-163, 134.6, 16],
    [-158, -104, 22],
    [-23, -315, 17],
    [259, -212, 20],
    [-122, 160, 12],
    [164, 169, 25],
    [230, 209, 11],
  ],
  extraSharedWayIds: [172345662],
  // The two poles at Hankyu are already 11-14 m upstream of the crossing.
  upstreamCrossingSignalIds: ['n13789673291', 'n13789673292'],
  adjustRoutePath(name, path) {
    // The approach spur joins the outside lane before the first shared node.
    if (name === '176 South') {
      const merge = path.find((p) => p.source === 'w724662763')!.s
      for (const p of path)
        if (p.source === 'w615797035') p.offset = 1.68 * Math.max(0, Math.min(1, (p.s - merge + 27) / 18))
    }
  },
}

const engine = createTrafficEngine(osakaTrafficConfig)
export const { arterial, markedRoad, trafficModel } = engine
export {
  advanceTraffic,
  crosswalkPaint,
  fleet,
  laneAt,
  masts,
  poleClear,
  project,
  roadWidth,
  signalState,
  type Drive,
  type Vehicle,
}
