// Two later warehouse plans on either side of Te Tiki Road. The
// collision outlines stop at the walls. Neither loading canopy owns
// ground. See scripts/auckland/te-tiki.md for the 2024 survey fit.
export const axis=[735.45,14662.6,Math.atan2(60.3,83.3)+.00958]
const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
export const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]

function ring(path){
  return path.flatMap(pair=>{
    const [x,z]=point(...pair)
    return [Math.round(x*10),Math.round((z-14400)*10)]
  })
}

export const western={
  id:-1319189608,l:.85,r:106.39,t:-59.84,d:2.39,
  ridge:-28.965,h:24.28,pitch:.0613,low:11.6,
  office:[-4.27,-69.84,19.83,-59.84],porch:(u,v)=>17.084-.0522*v,
  dock:[30.74,-82.47,97.87,-59.84],cover:(u,v)=>23.749+.05265*v,
  trace:[[-4.27,-69.84],[-4.27,-59.84],[.85,-59.84],[.85,2.39],
    [106.39,2.39],[106.39,-59.84],[19.83,-59.84],[19.83,-69.84]],
  rows:[[-7.56,-79.24,2.65,9,-1],[-2.51,-52.80,2.632,9,0]],
  cuts:[[24.94,-91,24.94,-96.4,4.53],[90.08,-94,90.08,-99.74,4.53]],
  fences:[
    [[-12.91,-82.63],[19.84,-83.78]],
    [[30.41,-83.89],[85.36,-85.93]],
    [[94.79,-86.04],[105.81,-86.12],[111.42,-80.53],[111.42,1.65]]
  ],
  yards:[
    [[-13.17,-.96],[1.23,-.96],[1.23,-59.73],[-4.14,-59.73],[-4.14,-69.72],
      [19.64,-69.72],[19.64,-59.6],[31.52,-59.6],[31.52,-82.67],
      [29.51,-83.92],[29.51,-92.02],[31.27,-95.62],[18.46,-95.41],
      [20.39,-91.84],[20.39,-83.79],[18.76,-82.44],[-13.17,-81.76]],
    [[30.57,-59.64],[97.86,-59.64],[101.6,-61.15],[101.6,-80.53],
      [97.86,-82.78],[94.62,-82.78],[94.62,-93.85],[96.21,-98.91],
      [83.95,-98.51],[85.54,-93.85],[85.54,-82.78],[30.57,-82.78]]
  ]
}
export const eastern={
  id:-1078679588,l:136.74,r:192.42,t:-43.75,d:-9.61,
  ridge:-26.77,h:19.9,pitch:.08668,low:9.5,
  office:[134.52,-25.03,136.74,-9.61],porch:(u,v)=>17.698+.035*v,
  dock:[145.09,-9.61,192.36,.13],cover:(u,v)=>17.293+.08879*v,
  trace:[[134.52,-25.03],[134.52,-9.61],[192.42,-9.61],[192.42,-43.75],
    [136.74,-43.75],[136.74,-25.03]],
  rows:[[135.71,6.06,2.566,14,1]],
  cuts:[[134,-1.50,124.24,-1.50,2.65]],
  fences:[[[131.83,-43.28],[131.83,-4.42]],[[131.83,1.38],[131.83,8.33]]],
  yards:[
    [[132.43,-9.76],[132.43,-4.18],[129.34,-4.18],[125.08,-6.71],
      [125.08,3.88],[129.34,1.18],[134.09,1.18],[134.09,8.66],
      [170.58,8.66],[170.58,7.04],[178.65,7.04],[177.72,9.25],
      [185.98,9.25],[185.4,7.04],[192.52,7.04],[192.52,-9.76]]
  ]
}

for(const wing of [western,eastern]){
  const {id,t,d,h,low,ridge,pitch,trace,yards}=wing
  const height=Math.round((h-low)*10)
  const wall=Math.round((h-pitch*Math.max(ridge-t,d-ridge)-low)*10)
  wing.record=JSON.stringify([id,ring(trace),Math.round(low*10),wall,height,0xedece6,6,1,1])
  wing.pads=yards.map(path=>{
    const points=path.map(q=>point(...q))
    const us=path.map(p=>p[0]),vs=path.map(p=>p[1])
    const left=Math.min(...us),back=Math.min(...vs)
    return {points,entrance:id,cx:x,cz:z,nx:-s,nz:c,left,back,lot:true,
      width:Math.max(...us)-left,depth:Math.max(...vs)-back}
  })
  wing.paving=yards.map(path=>[id,-1,ring([...path,path[0]]),[]])
}
// Keep the measured parking rows subject to the same whole-bay clearance
// and slope checks as the inferred ones. In particular, the eastern service
// road runs along the back of the bays. Keep the truck aprons free.
export function landingCourt(region,wing,clear){
  const stalls=[]
  let index=0
  for(const [u,v,width,n,side] of wing.rows){
    const tx=side?-s*side:c,tz=side?c*side:s
    for(let i=0;i<n;i++,index++){
      const [x,z]=point(side?u+i*width:u,side?v:v+i*width)
      if(clear(region,x,z,-tx,-tz))stalls.push({x,z,tx,tz,width,depth:5,id:wing.id,index})
    }
  }
  return {pads:wing.pads,stalls}
}

// The surveyed concrete already supplies the paving. Only drop the kerb
// at the three crossings. Split wide truck mouths at the profile limit.
export function landingCuts(sheet,cx,cz,r,paths){
  for(const raw of sheet.b){
    const wing=landingPlan(raw)
    if(!wing)continue
    for(const [u,v,l,d,w] of wing.cuts){
      const [x,z]=point(l,d)
      if(Math.abs(x-cx)>r+16||Math.abs(z-cz)>r+16)continue
      const n=w>3?2:1,half=w/n
      const cuts=paths.garageCuts??=[]
      for(let i=0;i<n;i++){
        const t=(i*2+1)*half-w
        const [a,c]=u===l?[t,0]:[0,t]
        const [ax,az]=point(u+a,v+c),[bx,bz]=point(l+a,d+c)
        cuts.push({ax,az,bx,bz,half,drive:true})
      }
    }
  }
}
export const landing={
  records:[western.record,eastern.record],stamp:503890902,
  vertices:9890,indices:12912,checksum:1110868113,
  routes:[[494991516,302555804],[755813725,3320512525],[822777629,1778942379],
    [1078679592,1297161929],[1180905168,3051330381],
    [1180905170,1851237869],[1319189609,1191482056]]
}
export function landingPlan(r){
  const q=r[0]===western.id?western:r[0]===eastern.id?eastern:null
  if(q&&JSON.stringify(r)===q.record)return q
}
export function landingAprons(s,sites){
  if(s.i||s.j!==12)return sites
  for(const r of s.b){
    const plan=landingPlan(r)
    if(plan)sites=sites.concat(plan.paving)
  }
  return sites
}
