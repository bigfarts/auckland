// Parnell Baths, the 1950s Tibor Donner changing pavilion. The paired
// butterfly roofs, walkway and service hall use the 2024 laser profiles.
// Palette and abstract swim motifs interpret the James Turkington
// ceramic mural from publicly visible elevations.
// https://publicart.nz/artworks/james-turkington-1957
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {bathLights,bathColumns,baths} from './architecture-public-baths-plan.js'
import {bathsForecourt} from './architecture-public-baths-pool.js'
import {bathLighting} from './night-lamps-portico.js'
import {plateUV} from './architecture-plate.js'

const cream=0xe1e3d6,pearl=0xd7dbd2,mint=0x87b3a7,red=0xb62c23
const charcoal=0x363c3c,brick=0x743e2e
const back=t=>-3.142+.008*t
const wall=t=>-2.73+.008*t
const eave=t=>.366+.008*t
const skylights=[[13.168,29.366],[37.08,53.355]]

function facing(b,mat,tone,a,d,h,t,p,shift=0){
  const at=(x,y)=>[x,y,p(x)+shift]
  b.face(mat,tone,at(a,h),at(d,h),at(d,t),at(a,t),[a,h,d,h,d,t,a,t])
}

// Layered strips form the curved strokes. A common tessera grid follows
// the whole elevation, including across the coloured cut lines.
function artwork(b,left,right,reverse){
  facing(b,'civicMosaic',0xd5d0bc,left,right,4.941,7.531,wall,.044)
  const s=right-left
  const uv=([x,y])=>[left+s*(reverse?1-x/16:x/16),4.962+y]
  const point=(q,d)=>[q[0],q[1],wall(q[0])+.051+.003*d]
  function piece(col,rank,pts){
    const path=pts.map(uv)
    const tris=ShapeUtils.triangulateShape(path.map(a=>new Vector2(...a)),[])
    for(const [a,d,e] of tris){
      b.face('civicMosaic',col,point(path[a],rank),point(path[d],rank),point(path[e],rank),null,
        [...path[a],...path[d],...path[e]])
    }
  }
  function ribbon(col,rank,knots){
    const mid=knots.map(([x,y,w])=>[x,y+w])
    for(let i=knots.length-1;i>=0;i--){
      const [x,y,w]=knots[i]
      mid.push([x,y-w])
    }
    piece(col,rank,mid)
  }
  function oval(col,rank,x,y,w,h,lean){
    const ring=[]
    for(let j=0;j<12;j++){
      const u=Math.cos(j*Math.PI/6)*w
      ring.push([x+u,y+h*Math.sin(j*Math.PI/6)+lean*u])
    }
    piece(col,rank,ring)
  }
  const gold=0xcc9150,ink=0x25383c,lake=0x36756b,deep=0x1a506c
  ribbon(0x779c85,1,[[.21,.703,.04],[1.12,1.221,.36],[2.66,1.14,.49],[4.9,.65,.31],[6.6,.544,.17],[8.19,1.312,.24],[9.056,.937,.15],[10.63,.491,.03]])
  ribbon(ink,2,[[.7,2.062,.046],[1.329,1.907,.299],[2.16,1.672,.367],[3.211,1.057,.298],[4.773,1.293,.162],[5.976,1.544,.122],[7.51,1.298,.039]])
  ribbon(lake,3,[[.741,.392,.02],[1.73,.858,.193],[3.21,1.344,.246],[4.447,1.594,.298],[5.896,1.107,.218],[7.715,1.284,.051]])
  ribbon(deep,3,[[1.216,.69,.06],[2.573,.633,.16],[4.104,.972,.276],[5.174,1.375,.109],[6.097,1.804,.09],[6.617,2.146,.024]])
  ribbon(ink,4,[[3.771,.381,.028],[5.181,.792,.068],[7.003,.996,.317],[8.121,1.379,.324],[8.874,1.794,.431],[9.661,1.689,.261],[10.813,1.217,.047]])
  ribbon(lake,2,[[8.286,.379,.021],[9.787,1.341,.27],[11.089,1.164,.172],[12.125,1.446,.363],[12.881,1.371,.306],[14.717,.649,.046]])
  ribbon(ink,1,[[10.118,.874,.037],[11.072,.574,.218],[12.346,1.268,.162],[13.118,1.777,.424],[14.307,1.601,.132],[15.691,.928,.045]])
  ribbon(0x365352,3,[[10.871,.901,.031],[12.536,.516,.076],[14.267,.903,.311],[15.447,1.281,.163],[15.783,1.754,.036]])
  ribbon(0xb2c3ac,5,[[.413,.311,.017],[1.116,1.032,.256],[1.803,1.633,.199],[2.47,1.654,.034]])
  ribbon(0xebe4cb,5,[[4.334,1.217,.037],[5.638,1.152,.093],[7.315,1.322,.128],[8.773,1.777,.106],[10.112,1.276,.052]])
  if(b.level>1)return
  oval(ink,5,1.437,1.963,.508,.246,-.017)
  oval(gold,5,6.263,1.998,.187,.226,-.49)
  oval(gold,5,6.983,1.389,.276,.092,.06)
  oval(ink,5,12.286,1.746,.391,.199,.254)
  oval(gold,5,14.645,1.589,.262,.148,-.432)
  piece(gold,6,[[8.834,.614],[9.215,1.051],[9.604,1.301],[9.236,.873]])
  piece(0x577272,6,[[10.736,1.304],[11.632,1.949],[11.28,1.416]])
  piece(0xd6d2c7,6,[[11.161,.486],[11.817,.85],[12.536,.868],[11.838,.684]])
  piece(0x9b6d4b,5,[[2.711,1.893],[3.133,1.643],[3.441,1.162]])
  piece(0x6e9a88,4,[[12.436,.448],[14.063,.319],[13.229,.745]])
  for(let j=0;j<3;j++){
    const points=[]
    for(let i=0;i<=38;i++){
      const x=.136+15.41*i/38
      const y=1.189+.36*j+.371*Math.sin(.715*x+.844*j)+.145*Math.sin(2.283*x-1.22*j)
      points.push([x,y,.014])
    }
    ribbon([deep,ink,lake][j],6,points)
  }
}

function windows(b,a,d,lo,hi,p,amount,door=false){
  const n=Math.max(1,amount)
  const frame=0xced1c7
  for(let i=0;i<n;i++){
    const l=a+(d-a)*i/n,r=a+(d-a)*(i+1)/n
    const face=(x,y)=>[x,y,p(x)+.05]
    b.face('balustrade',0x7c9499,face(l,lo),face(r,lo),face(r,hi),face(l,hi),plateUV)
    if(b.level>1)continue
    b.box(l,(lo+hi)*.5,p(l)+.073,.051,hi-lo,.058,frame,'metal')
    if(!b.level&&door)b.box(l+.138,lo+.987,p(l)+.128,.026,.438,.068,0xa5b4b1,'metal')
  }
  if(b.level<2)for(const y of [lo,hi,lo+(hi-lo)*(door?.815:.33)])
    b.line(a,y,p(a)+.077,d,y,p(d)+.077,.052,.064,cream,'metal')
  b.box(d,(lo+hi)*.5,p(d)+.073,.056,hi-lo+.02,.053,pearl,'metal')
}

function door(b,x,w,colour){
  const low=1.883,high=4.03
  const l=x-w*.5,d=x+w*.5
  facing(b,'paint',colour,l,d,low,high,back,.052)
  if(b.level>1)return
  for(const t of [l,d]){
    b.box(t,(low+high)/2,back(t)+.068,.055,high-low,.069,pearl,'metal')
    if(!b.level)b.box(t+(t<x?.132:-.132),2.93,back(t)+.127,.038,.339,.058,charcoal,'metal')
  }
  b.line(l,high,back(l)+.068,d,high,back(d)+.068,.064,.073,pearl,'metal')
  if(!b.level){
    b.box(x,2.961,back(x)+.062,.024,2.085,.021,0x462c29,'metal')
    for(const s of [-.25,.25])b.box(x+s*w,3.52,back(x+s*w)+.061,.176,.243,.019,0xe2dfd0,'paint')
  }
}

// Deck pace clock, bubbler and blue bin at the staff doorway.
function fixtures(b){
  const x=26.414,y=3.493,v=back(x)
  b.at(x,y,v+.084,-.008,()=>{
    b.at(0,0,0,0,()=>b.pipe([0,0,-.079],[0,0,.032],.639,red,'metal',.639,8),0,Math.PI/8)
    b.pipe([0,0,.021],[0,0,.041],.522,0xe5e7de,'paint',.522,28)
    if(b.level>1)return
    for(let i=0;i<60;i++){
      const theta=Math.PI*i/30,dx=Math.sin(theta),dy=Math.cos(theta)
      const h=i%5?.342:.318
      b.line(h*dx,h*dy,.046,.373*dx,.373*dy,.046,i%5?.008:.013,.004,0x1f292d,'metal')
      if(i%5===0&&!b.level)b.label(String(i||60),dx*.427,dy*.427,.057,
        i===5?.053:.109,.081,0x202529,0xe5e7de,'vinyl')
    }
    b.line(-.221,.269,.06,.061,-.08,.06,.021,.011,red,'paint')
    b.pipe([0,0,.057],[0,0,.079],.024,0x343735,'metal',.027,10)
    const u=-2.161
    b.pipe([u,-.797,.213],[u,-.611,.213],.075,0x9ba9a6,'metal',.181,12)
    b.pipe([u,-.617,.213],[u,-.574,.213],.187,0xb9beb6,'metal',.188,12)
    b.box(u,-.591,.216,.255,.032,.26,0x555c5a,'metal')
    b.pipe([u,-.677,.213],[u,-.906,.213],.044,cream,'paint')
    b.pipe([u,-.906,.213],[u,-.906,-.09],.044,cream,'paint')
    b.pipe([u,-.568,.082],[u,-.489,.082],.028,pearl,'metal')
    b.pipe([u,-.488,.082],[u,-.475,.163],.026,pearl,'metal')
    const bin=0x14629a
    b.pipe([-.437,-1.632,.282],[-.437,-1.022,.282],.187,bin,'metal',.211,12)
    b.box(-.437,-.846,.282,.446,.375,.446,bin,'metal')
    b.box(-.437,-.809,.508,.296,.104,.011,charcoal,'paint')
    b.box(-.437,-.658,.284,.469,.048,.472,0x2273a5,'metal')
  })
}

function shell(b){
  // The rear wall stops before the west return of the cliff walk.
  const rear=t=>-11.968+.008*t
  for(const [a,d,lo,hi,front,face,tone] of [
    [5.318,59.465,1.152,4.672,back,'archBrick',brick],
    [5.318,54.2,4.684,7.706,wall,'plaster',pearl]
  ]){
    facing(b,face,tone,a,d,lo,hi,front)
    facing(b,'plaster',pearl,d,a,lo,hi,rear)
    for(const t of [a,d]){
      const left=t===a?rear(t):front(t),right=t===a?front(t):rear(t)
      b.face('plaster',pearl,[t,lo,left],[t,lo,right],[t,hi,right],[t,hi,left],
        [left,lo,right,lo,right,hi,left,hi])
    }
  }
  // Fascia and ceiling of the lower changing hall. Leave the full
  // height of the stair cut open between the two façades.
  const slab=(a,d,p,h)=>b.face('aggregate',cream,
    [a,h,p(a)],[d,h,p(d)],[d,h,rear(d)],[a,h,rear(a)],
    [a,p(a),d,p(d),d,rear(d),a,rear(a)])
  slab(5.318,54.2,wall,4.811)
  slab(54.2,59.465,back,4.811)
  const seam=t=>wall(t)+.173
  // Recessed beam above the transom strip. Keep the stair opening
  // free by staying behind the gallery-side stringer.
  b.line(5.318,4.602,seam(5.318)-.356,54.2,4.602,seam(54.2)-.356,.192,.727,0xa2a39d,'aggregate')
  b.line(5.318,4.731,wall(5.318),54.2,4.731,wall(54.2),.211,.333,pearl,'aggregate')
  b.line(54.2,4.661,back(54.2),59.465,4.661,back(59.465),.297,.133,pearl,'aggregate')
  for(const t of bathColumns){
    const v=-.828+.008*t
    b.pipe([t,1.73,v],[t,4.687,v],.127,mint,'metal',.127,b.level?8:14)
    if(!b.level){
      for(const h of [1.936,4.612])b.pipe([t,h-.038,v],[t,h+.038,v],.139,0x76a599,'metal',.141,12)
    }
  }
  for(const [a,d] of [[5.466,14.618],[14.854,24.497],[24.758,30.194],[35.2,44.14],[44.38,53.78],[54.03,58.918]])
    windows(b,a,d,4.07,4.451,back,Math.ceil((d-a)/.886))
  for(const t of [12.905,17.81,27.93,45.27,52.88])door(b,t,1.667,red)
  for(const [a,d] of [[21.11,25.461],[37.076,42.227]])windows(b,a,d,2.725,3.892,back,4)
  windows(b,30.32,35.066,1.935,4.464,back,6,true)
  fixtures(b)
  windows(b,5.47,13.019,4.917,7.517,wall,11)
  windows(b,29.45,33.531,4.916,7.53,wall,6,true)
  windows(b,33.623,36.908,6.684,7.51,wall,5)
  doorplate(b)
  for(const [a,d] of skylights)artwork(b,a,d,a>30)
  const a=5.21,d=54.563
  b.line(a,7.526,wall(a)+.04,d,7.526,wall(d)+.04,.106,.167,cream,'metal')
  b.line(a,4.913,wall(a)+.056,d,4.913,wall(d)+.056,.118,.139,0xd5d2c4,'aggregate')
}

function doorplate(b){
  const u=35.228,v=wall(u)
  b.box(u,5.834,v+.095,1.092,1.946,.171,0xadae9d,'paint')
  b.box(u,5.846,v+.192,.919,1.864,.052,0x775943,'paint')
  b.box(u-.303,5.798,v+.253,.048,.331,.063,charcoal,'metal')
  if(!b.level){
    for(let i=0;i<5;i++)b.box(u-.302+.151*i,6.199,v+.222,.12,.681,.016,0x424e50,'balustrade')
    b.box(36.405,6.151,wall(36.405)+.097,.384,.311,.024,red,'paint')
  }
}

function roof(b,a,d){
  // White profiled cladding falls to a centre trough. The pool-side
  // hip is a tilted glazed lantern, with intermittent opening lights.
  const point=(t,i,lift=0)=>[t,[7.812,9.134,7.963,9.116,7.64][i],[-.363,-2.29,-6.69,-11.112,-11.996][i]+.008*t+lift]
  for(let i=1;i<4;i++)b.face('roof',0xc4c5bd,point(a,i),point(d,i),point(d,i+1),point(a,i+1),
    [a,0,d,0,d,4.4,a,4.4])
  for(const t of [a,d])for(let i=0;i<4;i++){
    const p=point(t,i),q=point(t,i+1)
    const r=[t,7.599,q[2]],s=[t,7.599,p[2]]
    b.face('plaster',pearl,...(t===a?[q,p,s,r]:[p,q,r,s]))
  }
  const n=b.level>1?3:14
  for(let i=0;i<n;i++){
    const t=a+(d-a)*i/n,x=a+(d-a)*(i+1)/n,tilt=!b.level&&(i===3||i===9)?.138:0
    b.face('balustrade',0x72878d,point(t,0,tilt),point(x,0,tilt),point(x,1),point(t,1),plateUV)
    if(tilt)b.line(...point(t,0,tilt),...point(x,0,tilt),.047,.075,pearl,'metal')
  }
  for(let i=0;i<=n;i++){
    const t=a+(d-a)*i/n
    const size=i===0||i===n?.192:.068
    b.line(...point(t,0),...point(t,1),size,.075,cream,'metal')
    if(size>.1||!b.level)for(let j=1;j<4;j++)
      b.line(...point(t,j),...point(t,j+1),size>.1?.122:.024,size>.1?.157:.038,pearl,'metal')
  }
  for(const i of [0,1,3])b.line(...point(a,i),...point(d,i),i?.224:.176,.188,cream,'metal')
}

function canopy(b){
  const rear=t=>-11.975+.008*t
  const a=5.18,d=58.294
  b.face('roof',pearl,[a,7.814,eave(a)],[d,7.814,eave(d)],[d,7.683,rear(d)],[a,7.683,rear(a)],
    [a,0,d,0,d,12,a,12])
  b.face('paint',cream,[a,7.611,rear(a)],[d,7.611,rear(d)],[d,7.611,eave(d)],[a,7.611,eave(a)])
  b.line(a,7.737,eave(a),d,7.737,eave(d),.232,.144,cream,'metal')
  b.line(a,7.647,rear(a),d,7.647,rear(d),.131,.133,pearl,'metal')
  for(const t of [a,d])b.line(t,7.718,eave(t),t,7.642,rear(t),.202,.153,pearl,'metal')
  for(const [a,d] of skylights)roof(b,a,d)
  if(b.level<2)for(let i=0;i<19;i++){
    const t=5.358+i*2.702
    b.line(t,7.564,wall(t),t,7.564,eave(t)-.049,.092,.127,cream,'metal')
  }
  for(const [t,p,y] of bathLights){
    b.box(t,y+.026,p,.341,.071,.148,charcoal,'metal')
    b.box(t,y-.013,p,.301,.026,.124,0xffe8c6,'archLantern')
  }
}

export function parnellBaths(b){
  b.at(baths.x,0,baths.z,baths.yaw,()=>{
    shell(b)
    canopy(b)
    bathsForecourt(b)
  })
  bathLighting(b)
  return true
}

// Separate west pavilion. LAS shows an open central well inside the
// square white parapet and a single shallow rake over the glazed room.
// Keep the gap to the gallery and the public walk at the rear clear.
export function bathsWest(b){
  b.at(baths.x,0,baths.z,baths.yaw,()=>{
    const plaster=0xd6d7cd,trim=0xdfe2d9
    b.box(71.626,4.723,-.279,12.392,5.972,11.182,plaster,'plaster')
    // The rear remains a solid wall in the LiDAR return profile.
    // Use a low plinth and flush construction joints by the ramp.
    b.box(71.626,2.141,-5.887,12.416,.541,.061,0x9c9b90,'aggregate')
    b.box(65.411,2.14,-.279,.059,.543,11.182,0xa6a499,'aggregate')
    if(b.level<2){
      for(const t of [66.314,69.161,72.022,74.866,77.709])
        b.box(t,5.639,-5.873,.016,6.417,.013,0x969791,'metal')
      for(const v of [-5.702,-2.998,-.293,2.411,5.115])
        b.box(65.424,5.639,v,.014,6.417,.016,0x9da09a,'metal')
      b.box(71.628,7.716,-5.879,12.383,.022,.022,0x9d9e98,'metal')
      b.box(65.416,7.716,-.279,.022,.022,11.174,0x9d9e98,'metal')
      b.pipe([65.59,1.981,-5.974],[65.59,8.971,-5.974],.058,0xb4b5ad,'metal',.058,8)
      for(const y of [2.693,4.862,7.034,8.719])
        b.box(65.59,y,-5.951,.128,.055,.182,0x808781,'metal')
    }
    b.box(79.481,3.241,-.295,3.433,3.052,9.526,0xc0bfb6,'plaster')
    b.box(79.486,4.765,-.249,3.582,.153,9.74,trim,'roof')
    b.box(71.627,7.736,-.28,12.281,.164,11.087,0x818380,'roof')
    // Solid rim on all four returns with a small projecting cap.
    for(const s of [-1,1]){
      const t=71.626+s*6.065,v=-.279+s*5.466
      b.box(t,8.28,-.279,.261,1.493,11.178,trim,'plaster')
      b.box(71.626,8.281,v,12.111,1.499,.254,plaster,'plaster')
      b.box(t,9.014,-.279,.311,.073,11.203,pearl,'metal')
      b.box(71.626,9.015,v,12.306,.071,.291,pearl,'metal')
    }
    const top=t=>5.321
    windows(b,70.217,76.864,7.854,8.537,top,9)
    b.box(73.619,7.821,5.402,6.989,.103,.169,trim,'metal')
    b.box(73.611,8.573,5.411,6.967,.109,.174,trim,'metal')
    // Red slatted doors face the pool with a narrow concrete threshold.
    b.box(68.544,3.608,5.375,3.337,3.079,.128,red,'metal')
    b.box(68.546,5.179,5.478,3.486,.123,.336,0xcaced0,'metal')
    b.box(68.547,5.428,5.413,3.417,.286,.122,0x454b48,'metal')
    if(b.level<2){
      for(let i=0;i<19;i++)b.box(68.553,2.224+i*.149,5.447,3.261,.025,.021,0x8d2a23,'metal')
      for(let i=0;i<4;i++)b.box(68.547,5.312+i*.077,5.483,3.441,.032,.056,0x979d98,'metal')
      for(const u of [66.857,70.231])b.box(u,3.592,5.453,.075,3.093,.102,0x7d3b2a,'metal')
      b.box(66.346,3.664,5.401,.313,.368,.146,red,'metal')
      b.box(66.346,3.664,5.482,.215,.241,.021,cream,'paint')
      b.pipe([65.353,1.863,3.681],[65.353,8.852,3.681],.059,0xb4b5ad,'metal',.059,7)
    }
    // Glazed social room and its flat canopy sit below the raised vent.
    b.box(76.939,3.936,9.18,12.069,4.027,7.738,0x9b9e97,'plaster')
    b.box(76.981,5.98,9.162,12.486,.208,8.684,trim,'roof')
    b.box(76.938,6.087,9.147,12.437,.061,8.529,0x999d9a,'roof')
    windows(b,71.144,82.692,2.436,5.837,()=>13.043,12,true)
    b.box(76.923,5.837,13.463,12.507,.226,.164,trim,'metal')
    b.box(76.936,2.319,13.166,12.259,.136,.259,0xb9bcb1,'aggregate')
    b.at(70.897,0,13.026,-Math.PI*.5,()=>{
      windows(b,-7.521,-.22,2.448,5.78,()=>0,7,true)
      b.box(-3.891,5.837,.134,7.954,.233,.163,trim,'metal')
      b.box(-3.878,2.299,.079,7.682,.117,.247,0xa6aa9f,'aggregate')
    })
    for(let i=0;i<=4;i++)b.box(70.931+i*3.015,4.053,13.273,.139,3.791,.14,trim,'paint')
  })
  return true
}
