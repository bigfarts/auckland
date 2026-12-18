import {span,guard,rail,replaceDeck} from './ferry-walk.js'

// Survey sections in regional metres, from the moving float to fixed
// piles and finally the first stable footpath on land. The thin OSM
// boarding spans below the covered walk are a separate layer in the
// road survey. terrain-wharves.js removes only those rebuilt here.
function link([x,z,y],[u,v,h],width){
  return span([x,z],[u,v],width,y,h,'boards',0xa89c87)
}
const sides=m=>[rail(m,-1,.139,m.l-.139),rail(m,1,.139,m.l-.139)]
const close=(m,t)=>guard(m.point(t,-m.w+.072),m.point(t,m.w-.072))

// Hobsonville Point. The low deck and ramp meet at the south-west
// corner of the pontoon. LiDAR follows the roof, 3 m above the walk.
const hobson=link([-6795.181,-7781.182,1.517],[-6805.391,-7761.261,3.071],2.249)
const launch=link([-6838.481,-7698.73,3.065],[-6839.903,-7695.92,3.027],4.534)
const hobsonville={
  ids:[1188412055,837969864],bounds:[-6850,-7800,-6760,-7681],
  floors:[hobson,launch],handrails:sides(hobson),
  modify(m){if(m.id===837969864)replaceDeck(m,3.058)}
}

// Birkenhead. The long ramp passes over the back of the floating
// platform. Include both ninety-degree turns and the second approach
// beside the Hinemoa Street seawall.
const birken=link([-1335.053,-3771.953,1.519],[-1361.935,-3773.756,3.028],2.084)
const corner=link([-1362.961,-3774.867,3.039],[-1363.134,-3771.566,3.039],2.31)
const ramp=link([-1381.258,-3755.121,1.514],[-1370.378,-3754.573,3.039],1.828)
const hinemoa=link([-1380.646,-3765.886,3.041],[-1384.71,-3769.807,3.035],3.968)
const birkenhead={
  ids:[883109334,883109333],bounds:[-1398,-3798,-1310,-3740],
  floors:[birken,corner,ramp,hinemoa],
  handrails:[...sides(birken),close(corner,.071),rail(corner,1),...sides(ramp)],
  modify(m){if(m.id===883109333)replaceDeck(m,3.021)}
}

// Half Moon Bay. A gap between two measured deck rings used to
// leave only the 23 m roof spanning the water.
const moon=link([12915.942,2835.101,1.516],[12932.278,2852.024,3.706],2.735)
const halfMoon={
  ids:[889483195,673281562],bounds:[12885,2815,13004,2931],
  floors:[moon],handrails:sides(moon),
  modify(m){if(m.id===673281562)replaceDeck(m,3.692)}
}

// Beach Haven. The narrow gangway was included in the same flat
// polygon as the float. Cut back only that tail. Anchor the dog-leg
// at the measured corner and follow the second rise into the bank.
const beach=link([-6249.881,-7532.586,1.519],[-6226.095,-7532.509,3.196],2.174)
const high=link([-6224.412,-7531.168,3.215],[-6214.042,-7516.554,5.448],2.53)
const privateRamp=link([-6243.389,-7488.027,1.513],[-6248.696,-7499.222,3.723],1.891)
const returnWalk=link([-6226.815,-7511.257,3.737],[-6214.836,-7516.189,5.438],2.208)
function bent(b,m,t){
  const w=m.w-.243
  if(b.level)b.line(...m.point(t,-w-.202,-.443),...m.point(t,w+.202,-.443),.259,.256,0x696155,'harbourPile')
  for(const side of [-1,1]){
    const [x,y,z]=m.point(t,w*side)
    if(b.level)b.pipe([x,-1.56,z],[x,y-.384,z],.19,0x544f47,'harbourPile',.19,9)
    else b.line(...m.point(t,w*side,-1.754),...m.point(t,-w*side,-.518),.144,.101,0x77685b,'harbourPile')
  }
}
const beachHaven={
  ids:[680282216,1193525145,680282217],bounds:[-6265,-7540,-6206,-7475],
  floors:[beach,high,privateRamp,returnWalk],
  handrails:[...sides(beach),...sides(privateRamp),rail(high,-1),rail(high,1,.138,high.l-1.407),
    rail(returnWalk,-1,0,returnWalk.l-.833),rail(returnWalk,1)],
  modify(m){
    if(m.id===680282216)replaceDeck(m,1.5,m.ring.slice(4))
    if(m.id===1193525145)replaceDeck(m,3.186,[
      -6226.247,-7533.598,-6226.247,-7531.41,-6225.387,-7530.134,
      -6223.143,-7531.723,-6224.5,-7533.6])
    if(m.id===680282217)replaceDeck(m,3.71,m.ring.map((p,i)=>
      i===6?-6226.238:i===7?-7510.016:i===8?-6227.245:i===9?-7512.166:p))
  },
  detail(b){
    bent(b,high,5.431)
    bent(b,high,11.565)
    bent(b,returnWalk,4.829)
  }
}

// Rakino Island. Hold the approach above the interpolated beach
// until it reaches the level public path, leaving the side steps free.
const rakino=link([18350.443,-14114.716,2.512],[18345.794,-14119.236,2.135],2.192)
const rakinoIsland={
  ids:[91965282],bounds:[18336,-14124,18367,-14097],
  floors:[rakino],handrails:[rail(rakino,-1,.067,4.854),rail(rakino,1,.067,1.181)]
}

// The two narrow Bayswater entries belong to one long marina polygon.
// Clip just the projecting tips where the approach falls towards land.
function trim(ring,x,z,count,...end){
  const i=ring.findIndex((u,j)=>!(j&1)&&Math.abs(u-x)<.01&&Math.abs(ring[j+1]-z)<.01)
  if(i>=0)ring.splice(i,2*count,...end)
}
const marina=link([1541.914,-3828.483,2.714],[1542.698,-3833.474,2.391],2.544)
const western=link([1495.333,-3850.523,2.718],[1502.861,-3860.128,1.931],1.811)
const side=link([1551.978,-3824.321,.918],[1545.87,-3834.609,2.284],1.948)
const bayswater={
  ids:[87487967],bounds:[1478,-3870,1575,-3783],
  floors:[marina,western,side],handrails:[...sides(marina),...sides(western),...sides(side)],
  modify(m){
    const ring=m.ring.slice()
    trim(ring,1541,-3831.3,2,1540.64,-3828.692,1543.237,-3828.596)
    trim(ring,1500.6,-3857.9,2)
    replaceDeck(m,m.y,ring)
  }
}

// Two short ramps that ran over the marina pontoons as a second
// horizontal surface. The public approaches rise only at the bank.
const gulf=link([3857.119,-25687.98,.915],[3849.403,-25676.954,2.369],2.103)
const gulfHarbour={
  ids:[626051785],bounds:[3820,-25730,3889,-25660],
  floors:[gulf],handrails:sides(gulf)
}
const pierC=link([-9224.365,-5240.873,.921],[-9239.686,-5246.921,2.488],1.976)
const westpark={
  ids:[91965660],bounds:[-9255,-5270,-9200,-5220],
  floors:[pierC],handrails:sides(pierC)
}

// Keep the full width of the approach at the transition from timber
// to land. The sampled shore otherwise breaks through the last metres
// of the level wharf, generating a 30 cm step in the walking surface.
const tiritiri={
  ids:[751225990],bounds:[12846,-27605,12966,-27540],handrails:[],
  floors:[link([12949.302,-27553.433,2.513],[12953.236,-27552.392,2.735],2.754)]
}
const eastern={
  ids:[91965036],bounds:[13020,2783,13042,2852],handrails:[],
  floors:[link([13031.043,2833.321,1.512],[13031.011,2840.772,1.901],3.734)]
}

// Wynyard Point. The outline includes both the floating T-head and
// the fixed concrete apron. Split them at the measured grade breaks.
// Keep the narrow service link on the west side independent.
const tee=link([525.324,-2041.778,.919],[525.611,-2023.059,2.554],4.303)
const service=link([512.616,-2024.315,.918],[519.644,-2017.629,2.547],1.899)
const wynyard={
  ids:[820304135,-820304135],bounds:[490,-2060,560,-1999],
  floors:[tee,service],handrails:[...sides(tee),...sides(service)],
  modify(m,additions){
    const apron={...m,id:-m.id,kind:2}
    replaceDeck(apron,2.532,[...m.ring.slice(0,8),...m.ring.slice(22)])
    additions.push(apron)
    replaceDeck(m,m.y,m.ring.slice(10,22))
  }
}

export const terrainBerths=[
  hobsonville,birkenhead,halfMoon,beachHaven,rakinoIsland,
  bayswater,gulfHarbour,westpark,wynyard,tiritiri,eastern
]
