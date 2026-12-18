// Measured on Auckland BA32_1000_3507, plus 3506 for the bulk ship.
// Local X runs forward, Z to starboard. Accommodations were measured
// independently of the waterline because the bows have different rakes.
export const ships=[
  {x:3155.6,z:-1814.4,a:.126,l:221.95,w:31.79,h:9.84,colour:0x23353c,hold:0},
  {x:2985.6,z:-1685.4,a:-1.76,l:187.6,w:28.42,h:9.16,colour:0x27314b,hold:1},
  {x:2931.4,z:-1355.8,a:-1.76,l:178.5,w:27.32,h:8.46,colour:0x353836,hold:2}
]
const houses=[-75.81,-78.417,-73.638]
const masts=[97.836,86.53,81.683]
export const freighterHouse=hold=>houses[hold]
export const freighterMast=hold=>masts[hold]


// Station, breadth fraction at the summer load line, fraction at deck
// level and sheer. The actual photographed stern is almost square on the
// north berth, but has a pronounced taper on the five-hold bulker.
const stations=[
  [[-111.03,.802,.949,0],[-109.9,.871,.966,0],[-106.31,.911,.977,0],
    [-96.4,.972,.999,0],[-80.62,1,1,0],[56.37,1,1,0],[72.6,.989,1,0],
    [82.14,.951,.976,.177],[91.31,.842,.902,.456],[98.742,.682,.772,.821],
    [104.69,.447,.622,1.026],[109.06,.247,.393,1.119],[111.51,.104,.195,1.176],
    [112.127,.028,.07,1.189],[112.392,.006,.012,1.192]],
  [[-90.544,.637,.911,.086],[-89.822,.824,.983,.079],[-86.884,.921,1,.06],
    [-79.133,.972,1,.017],[-68.712,1,1,0],[49.82,1,1,0],[63.58,.987,1,0],
    [72.07,.903,.97,.067],[81.023,.722,.941,.192],[85.477,.641,.907,.217],
    [85.884,.623,.899,2.661],[89.01,.538,.808,2.779],[93.15,.352,.611,2.991],
    [96.803,.174,.37,3.107],[98.645,.056,.219,3.156],[99.661,.008,.021,3.191]],
  [[-89.487,.355,.53,.088],[-87.41,.547,.639,.079],[-79.633,.742,.824,.074],
    [-71.636,.859,.954,.062],[-63.18,.962,1,.03],[-50.13,1,1,0],[49.31,1,1,0],
    [61.703,.939,.993,.03],[70.171,.806,.941,.157],[74.737,.698,.886,.19],
    [75.075,.696,.885,2.51],[81.49,.542,.727,2.671],[86.088,.329,.591,2.76],
    [89.02,.213,.388,2.815],[90.53,.074,.136,2.849],[90.823,.004,.014,2.85]]
]
export const sections=hold=>stations[hold]
export function shipSection({w,h,hold},x){
  const p=stations[hold]
  let i=1
  while(i<p.length-1&&p[i][0]<x)i++
  const a=p[i-1],b=p[i]
  const t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])))
  const at=j=>a[j]+t*(b[j]-a[j])
  return {base:w*.5*at(1),width:w*.5*at(2),deck:h+at(3)}
}
export function shipPoint({x,z,a},u,v){
  const c=Math.cos(a),s=Math.sin(a)
  return [x+c*u-s*v,z+s*u+c*v]
}

// Quay bollards and their corresponding fairleads. The longer fan of
// stern lines on the western container berth is visible in BA32 3507.
const moorings=[
  [[-137.91,-109.32],[-128.59,-105.82],[-61.4,-84.56],[57.38,76.413],
    [123.72,106.714],[136.78,111.243]],
  [[-122.78,-89.982],[-115.31,-87.31],[-106.15,-84.51],[-31.95,-62.7],
    [33.387,56.18],[106.89,97.12],[117.48,98.73]],
  [[-103.65,-87.914],[-96.578,-83.63],[-26.384,-46.22],[28.911,49.139],
    [96.24,87.52],[100.42,89.14]]
]
export const ties=hold=>moorings[hold]
export function alongside(x,z){
  if(x<2800||x>3385||z< -1843||z> -1170)return false
  for(const m of ships){
    const dx=x-m.x,dz=z-m.z,c=Math.cos(m.a),s=Math.sin(m.a)
    const u=dx*c+dz*s,v=(dz*c-dx*s)*(m.hold===2?-1:1)
    if(Math.abs(u)<m.l*.5+31&&Math.abs(v-m.w*.5-2.4)<2.31)return true
  }
  return false
}
