import {landingSites} from './ferry-outer-sites.js'

// Passenger landing references in the regional frame. The positions
// describe the game boarding threshold on the public wharf edge, in
// metres. The approach curves animate the boats in open water between
// the regional transit shapes and the final few metres of each berth.
const west=-Math.PI*.5
export const landingPositions={
  ...landingSites,
  9670:[{
    exitYaw:-1.6138,
    x:4103.399,z:-2522.214,y:1.82,r:-west-.037,side:1,gap:.955,reverse:true,
    path:[[4083,-2526.65],[4051,-2525.58],[4015,-2523.71],[3974,-2519],[3920,-2509]]
  }],
  9672:[{
    exitYaw:-1.531,
    x:4116.255,z:-2501.91,y:1.82,r:west-.013,side:1,gap:.951,
    path:[[4092,-2496.41],[4050,-2495.69],[4010,-2490],[3976,-2480],[3921,-2458]]
  }],
  9790:[{
    exitYaw:-1.205,
    x:21706.364,z:-8001.82,y:1.82,r:west-.2236,side:1,gap:.956,
    path:[[21677,-7989.92],[21642,-7981.73],[21589,-7966.42],[21512,-7942]]
  }],
  9792:[{
    exitYaw:-1.216,
    x:21713.035,z:-8059.016,y:1.82,r:west-.2244,side:1,gap:.956,
    path:[[21682,-8046.61],[21642,-8037.38],[21588,-8019.83],[21512,-7985]]
  }],
  9740:[{
    exitYaw:-1.108,
    x:21298.2,z:4110.003,y:1.671,r:west-.5482,side:-1,gap:.55,small:true,
    path:[[21289.61,4107],[21288.36,4102],[21284.8,4093],[21280,4075],[21262,3999],
      [21252,3954],[21245,3941],[21231,3935],[21207,3934]]
  },{
    exitYaw:-2.901,
    x:21304.3,z:4088.45,y:1.671,r:-.241,side:1,gap:.55,small:true,
    path:[[21292,4073],[21284.7,4059],[21276.4,4041],[21262,3999],
      [21252,3954],[21245,3941],[21231,3935],[21207,3934]]
  }],
  9793:[{
    exitYaw:1.637,
    x:24810.18,z:-4815.4,y:1.82,r:1.501,side:-1,gap:.926,
    path:[[24839,-4812.04],[24865,-4812.23],[24902,-4797.23],[24934,-4747.23],[24958,-4666.23]]
  },{
    exitYaw:.532,
    x:24768.2,z:-4762.05,y:1.671,r:.997,side:-1,gap:2,small:true,
    path:[[24789,-4768.94],[24816,-4775.05],[24859,-4761],[24899,-4723],[24941,-4657]]
  }]
}
export const outerBerths=landingPositions
