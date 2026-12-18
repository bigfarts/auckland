// At Wellesley Street one LINZ outline includes a shopping complex,
// the old government offices and the glass canopy over Bledisloe Lane.
// Separate the solid fronts along the measured pedestrian cut. Retain
// the original upper-floor offsets, including the projecting roofs.
// Local s runs south towards Aotea Square. t increases to the east.
export const skyWorld=3972988,bledisloeHouse=-397298809
export const laneOrigin=[1223.75,-641.8]
export const sx=-.34378004865,sz=.93905020001
export const lanePoint=(s,t=0)=>[1223.75+sx*s+sz*t,-641.8+sz*s-sx*t]
export const laneS=(x,z)=>(x-1223.75)*sx+(z+641.8)*sz
export const laneT=(x,z)=>(x-1223.75)*sz-(z+641.8)*sx
export const officeLine=s=>-3.64-.00413*(s-13)
export const eastLine=s=>2.094-.0061*(s-58)
const pack=(x,z,coords)=>coords.flatMap(([s,t])=>{
  const [u,v]=lanePoint(s,t)
  return [Math.round((u-x)*10),Math.round((v-z)*10)]
})

export function splitBledisloe(r,x=1200,z=-1200){
  if(r[0]!==skyWorld)return [r]
  const outline=r[1],wing=r.slice(),mall=r.slice()
  if(outline.length!==90)return [r]
  // At the roofed loading court the west wall is behind a three-metre
  // drop. The pedestrian parapet is separate from the building outline.
  const front=pack(x,z,[
    [116.43,1.74],[93.38,eastLine(93.38)],[57.91,eastLine(57.91)],
    [51.24,10.36],[29.27,10.36],[28.94,16.14],[16.25,16.14]
  ])
  mall[1]=[...outline.slice(0,60),...front,...outline.slice(82)]
  wing[0]=bledisloeHouse
  wing[1]=pack(x,z,[
    [12.91,officeLine(12.91)],[108.34,officeLine(108.34)],
    [108.34,-9.41],[110.04,-9.41],[110.04,-16.12],
    [108.68,-16.12],[107.59,-21.86],[12.96,-21.17]
  ])
  wing[5]=0xbabbb6
  wing[9]='Bledisloe House'
  wing[10]=[]
  mall[10]=[]
  for(const level of r[10]||[]){
    const p=level[1]
    const west=laneT(x+p[0]*.1,z+p[1]*.1)<-2
    const target=west?wing:mall
    target[10].push(level)
  }
  // Separate roof returns resolve the old mechanical room and the
  // smaller top section in the centre of the office roof.
  wing[10].push([416,pack(x,z,[
    [50.81,-9.534],[64.89,-9.612],[64.89,-17.12],[50.81,-17.055]
  ])],[449,pack(x,z,[
    [55.48,-10.115],[61.45,-10.146],[61.45,-16.51],[55.48,-16.478]
  ])])
  // The measured air plant lies over the Queen Street half.
  wing[13]=undefined
  return [mall,wing]
}

export function rampOutline(line,i,j){
  const [k,,,p]=line
  return k===6&&p.length===16&&p[0]+i*12000===12312&&p[1]+j*12000===-6238&&
    p[14]+i*12000===12284&&p[15]+j*12000===-6322
}

// The top returns coincide with the square cooling plant, not another
// occupied storey. Keep its drum and fan rim in the skyline silhouette.
export function bledisloePlant(b){
  const point=(s,t,h)=>{
    const [x,z]=lanePoint(s,t)
    return [x,h,z]
  }
  const plane=(q,h)=>q.map(([s,t])=>point(s,t,h))
  const rect=[[55.873,-14.278],[60.116,-14.299],[60.137,-10.637],[55.884,-10.616]]
  const foot=plane(rect,63.157),rim=plane(rect,65.378)
  const tin=0xc7c9bf
  for(let j=0;j<4;j++){
    const k=(j+1)&3
    b.face('paint',j%2?0x696d68:0x95998f,foot[j],foot[k],rim[k],rim[j],null,[.541,.548,.973,.976])
  }
  b.face('paint',tin,...rim)
  const circle=(i,h,r)=>point(58.001+r*Math.cos(i*Math.PI/8),-12.451+r*Math.sin(i*Math.PI/8),h)
  for(let i=0;i<16;i++){
    const a=circle(i,66.311,1.484),c=circle(i+1,66.311,1.484)
    b.face('paint',0x92978e,circle(i,65.362,1.696),circle(i+1,65.362,1.696),c,a)
    b.face('paint',0x313738,circle(0,66.314,0),a,c)
    if(b.level===0){
      b.line(...a,...c,.077,.102,0xd4d6c9)
      b.line(...circle(i,66.42,.262),...circle(i+.44,66.358,1.442),.025,.178,0x61635b)
    }
  }
  b.line(...point(58,-12.45,66.263),...point(58,-12.45,67.12),.487,.487,0xadaba1)
}
