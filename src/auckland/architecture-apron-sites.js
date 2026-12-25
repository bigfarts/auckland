// Hikuawa Road. Private concrete, crossings and entry walks traced in
// BB32_1000_0630. The shutter and pedestrian openings are estimates.
// prior is the original wall, door offset and nominal bay in centimetres.
// See scripts/auckland/survey-additions.md.
export const aprons=[
  [-1175279470472,{
    stamp:3673317129,prior:[2,-102],front:4,door:.08,garage:[2,0,4.74],
    pad:[2.84,4.97,2.68],crossing:[2.52,4.74,11.02,1.61]
  }],
  [-2175279470472,{
    stamp:323557902,prior:[2,-103],front:4,door:0,garage:[2,0,4.77],
    pad:[2.91,4.52,2.81],crossing:[2.97,4.32,11.05,1.87]
  }],
  [-3175279470472,{
    stamp:2603965457,prior:[4,-127,119,265],front:6,door:0,garage:[4,0,4.75],
    pad:[2.98,4.83,2.81],crossing:[3.12,4.61,10.78,1.79]
  }],
  [-4175279470472,{
    stamp:2991865385,prior:[4,-111],front:4,door:-1.11,garage:[2,0,4.83],
    pad:[3.19,5.43,3.08],crossing:[3.80,5.13,11.44,1.88],
    extension:[9.23,1.69,5.43,3.19],link:[8.12,4.62]
  }],
  [-5175279470472,{
    stamp:2973067937,prior:[2,0],front:4,door:0,garage:[2,0,4.16],
    pad:[2.4,6.03,2.38],crossing:[1.53,5.78,11.51,2.06],
    extension:[8.53,2.12,6.03,3.86],link:[6.4,5.08]
  }],
  [-6175279470472,{
    stamp:846609289,prior:[2,0],front:4,door:0,garage:[2,0,4.29],
    pad:[2.45,4.52,2.55],crossing:[2.5,4.26,10.46,1.80],
    extension:[6.52,1.27,4.52,1.66],link:[6.41,3.76]
  }],
  [-7175279470472,{
    stamp:1950843109,prior:[4,-211],front:4,door:.44,garage:[4,-3.07,4.73],
    pad:[5.38,4.89,5.39],crossing:[2.54,4.66,10.88,1.88],
    link:[6.31,4.01]
  }],
  [-8175279470472,{
    stamp:1213446609,prior:[2,-244],front:2,door:1.22,garage:[2,-4.02,4.76],
    pad:[5.61,4.17,5.66],crossing:[2.42,3.96,10.16,1.83]
  }],
  [-1175279522311,{
    stamp:3852011243,prior:[0,122,-140,265],front:0,door:1.22,garage:[2,0,4.75],
    pad:[2.81,5.68,2.81],crossing:[2.76,5.41,11.04,1.76],
    extension:[-3.19,1.38,5.68,3.30],link:[-1.91,4.83]
  }],
  [-2175279522311,{
    stamp:1548348056,prior:[0,103],front:0,door:1.03,garage:[2,0,4.76],
    pad:[2.88,4.85,2.88],crossing:[2.96,4.61,10.81,1.81]
  }]
].map(([id,p])=>[id,{road:634058903,lane:2586798443,...p}])
