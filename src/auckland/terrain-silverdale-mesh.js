// Surface and edge detail for the two-level forecourt. Frame and walking
// levels are shared with terrain-silverdale.js. Stairs and edge finishes
// follow the north elevation in Mako's photograph of the Container Cafe.
import {centreX,centreZ,yaw,west,east,kerb,end,level,sill,first,head,
  flights,tread,landing,rise,silverdalePoint} from './terrain-silverdale.js'
import {groundAt} from './streetscape-height.js'

const rail=0x3b4042,galvanised=0x9c9f99,paint=0xedece2
const c=Math.cos(yaw),s=Math.sin(yaw)
export function silverdalePaint(g){
  g.save()
  g.transform(c,-s,s,c,centreX,centreZ)
  g.fillStyle='#00c400'
  g.fillRect(-.72,-6.45,20.57,7.02)
  g.fillRect(17.84,-9.11,40.408,3.682)
  g.fillStyle='#00edbf'
  g.fillRect(-3.85,-15.004,21.69,8.554)
  g.fillRect(17.84,-14.977,40.408,5.867)
  g.fillStyle='#005600'
  g.fillRect(-3.85,-6.45,4.027,14.43)
  g.restore()
}

// The deck falls slightly toward its southern exit. Preserve that grade
// on the line markings, the raised pedestrian edge and the crossing.
function skin(b,u0,u1,v0,v1,h,colour,id='stripe'){
  const a=level(v0)+h,d=level(v1)+h
  b.face(id,colour,[u0,d,v1],[u1,d,v1],[u1,a,v0],[u0,a,v0])
}
function bay(b,u,v,dx,dz){
  for(let i=0;i<=5;i++){
    const t=v+dz*i
    skin(b,u,u+dx,t,t+.086,.009,paint)
    if(b.level||i===5)continue
    const z=t+dz*.5,x=u+(u<9?.759:dx-.759)
    b.box(x,level(z)+.076,z,.192,.153,1.631,0xbdbdb6,'aggregate',.63)
    b.box(x,level(z)+.155,z,.143,.026,1.587,0xd9d8cf,'kerb')
    for(const sign of [-1,1]){
      b.box(x,level(z)+.162,z+.441*sign,.133,.017,.105,0xe6cc7b,'paint')
      b.box(x,level(z)+.171,z+.582*sign,.036,.012,.044,0x60605b,'metal')
    }
  }
}

function guard(b,ax,az,bx,bz){
  const ay=level(az),by=level(bz)
  const n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.633)
  const bar=(h,w,d)=>b.line(ax,ay+h,az,bx,by+h,bz,w,d,rail,'metal')
  bar(1.148,.054,.053)
  bar(.207,.038,.054)
  const count=n*(b.level?2:13)
  for(let i=0;i<=count;i++){
    const t=i/count,post=i%(count/n)===0
    const w=post?.053:.019
    b.box(ax+(bx-ax)*t,ay+(by-ay)*t+(post?.569:.678),az+(bz-az)*t,
      w,post?1.139:.927,w,rail,'metal')
  }
}

function deck(b){
  const base=level(0)-.442
  // Overhang above the gravel strip, with a continuous concrete edge.
  skin(b,west,east,0,end,0,0xb3b2a8,'road')
  skin(b,east-.001,kerb,head,end,0,0xbdbcb6,'path')
  b.box((west+east)*.5,base+.148,end*.5,east-west,.296,end,0xd2d1cb,'aggregate',.73)
  b.box((east+kerb)*.5,base-.314,(head+end)*.5,kerb-east,1.291,end-head,0xbcb9b1,'aggregate',.61)
  for(const u of [west+.086,east-.093]){
    const v=u<0?23.82:head
    b.line(u,level(0)-.177,0,u,level(v)-.177,v,.529,.176,0xe3e2dc,'plaster')
    guard(b,u,0,u,v)
  }
  b.box((west+east)*.5,level(0)-.157,.068,east-west,.564,.152,0xe2e1d9,'plaster')
  guard(b,west+.092,.135,east-.115,.135)
  b.box(8.046,level(0)+.111,.425,17.49,.243,.571,0xcdcabb,'aggregate')
  b.box(8.046,level(0)+.221,.425,17.406,.043,.482,0x766552,'rock')
  skin(b,west+.185,1.358,.35,end-.005,.018,0xc7c6bc,'path')
  skin(b,1.361,17.248,13.463,15.218,.016,0xa9a8a0,'aggregate')
  for(const side of [1.537,12.332]){
    bay(b,side,.913,4.668,2.459)
    bay(b,side,15.432,4.668,2.853)
  }
  for(let i=0;i<7;i++)skin(b,6.342+i*.826,6.786+i*.826,13.59,15.078,.022,paint)
  // Expansion joints in the continuous perimeter walk.
  for(let i=1;i<=17;i++){
    const v=i*1.741
    skin(b,west+.185,1.357,v,v+.018,.024,0x8f918b)
    if(v>head)skin(b,east+.062,kerb,v,v+.018,.008,0x93948f)
  }
  b.line(west+.182,level(0)+.055,.19,west+.182,level(23.938)+.055,23.938,
    .166,.135,0xbcbcb6,'kerb')
}

function stairs(b){
  const mid=(east+kerb)*.5,w=kerb-east
  // The west stringer joins the concrete wall of the car park. On the
  // opposite side the guard is wall-mounted for the entire flight.
  b.box(east-.162,(sill+level(head))*.5,head*.5,.322,level(head)-sill,head,0xb8ab99,'plaster')
  const grip=(x,y,a,top,end,open)=>{
    b.pipe([x,y+.977,a],[x,top+.977,end],.024,galvanised,'metal')
    const count=Math.ceil((end-a)/1.346)
    if(open){
      b.line(x,y-.067,a,x,top-.067,end,.332,.143,0xc9c7bd,'kerb')
      b.line(x,y+.187,a,x,top+.187,end,.043,.034,rail,'metal')
      const n=count*(b.level?3:12)
      for(let i=0;i<=n;i++){
        const f=i/n,r=i%(n/count)===0?.042:.016
        b.box(x,y+(top-y)*f+.507,a+(end-a)*f,r,.901,r,rail,'metal')
      }
    }else if(!b.level){
      const outer=x<mid?east:kerb
      for(let i=0;i<count;i++){
        const f=(i+.5)/count,z=a+(end-a)*f,h=y+(top-y)*f+.897
        b.pipe([x,h,z],[x,h+.082,z],.012,galvanised,'metal')
        b.pipe([x,h,z],[outer,h,z],.013,galvanised,'metal')
        b.box(outer,h,z,.042,.092,.067,galvanised,'metal')
      }
    }
  }
  for(let k=0;k<flights.length;k++){
    const [base,n]=flights[k],a=first+base*tread+k*landing,l=n*tread
    const y=sill+rise*base,top=y+n*rise,finish=k===2?0:landing
    for(let i=0;i<n;i++){
      const z=a+tread*i,h=y+(i+1)*rise
      b.box(mid,h-.514,z+tread*.5,w,1.028,tread+.003,0xbdbbb0,'path',.728)
      b.box(mid,h-.023,z+.027,w,.049,.059,0xd6d5c9,'metal')
      if(!b.level){
        b.box(mid,h+.003,z+.041,w-.072,.008,.029,0x666964,'stripe')
        b.box(mid,h-.047,z-.004,w-.057,.011,.012,0x959382,'path')
      }
    }
    if(finish)b.box(mid,top-.532,a+l+finish*.5,w,1.064,finish+.007,0xb7b6af,'path')
    // Concrete cheek on the open side of the first flight. The stair
    // reaches the building line several metres after its first step.
    if(a<0){
      const bottom=sill-.17
      b.face('aggregate',0xb6b2a6,[east-.006,top,a+l],[east-.006,y,a],
        [east-.006,bottom,a],[east-.006,bottom,a+l],null,[1,.94,.65,.77])
      if(finish)b.box(east+.068,(top+bottom)*.5,a+l+finish*.5,
        .146,top-bottom,finish+.023,0xb6b2a6,'aggregate',.71)
    }
    for(const sign of [-1,1]){
      const x=mid+(w*.5-.126)*sign,open=sign<0&&k===0
      grip(x,y,a,top,a+l,open)
      if(finish)grip(x,top,a+l,top,a+l+finish,open)
      for(const d of [-1,1]){
        if(d<0?k!==0:finish)continue
        const h=(d<0?y:top)+.977,v=d<0?a:a+l
        b.pipe([x,h,v],[x,h,v+.258*d],.024,galvanised,'metal')
        b.pipe([x,h,v+.254*d],[x,h-.044,v+.318*d],.024,galvanised,'metal')
        b.pipe([x,h-.044,v+.318*d],[x,h-.116,v+.318*d],.024,galvanised,'metal')
      }
    }
  }
}

function forecourt(b){
  // Cast kerb along the front of the lower footway and recessed gravel
  // trough at the two freestanding posts. The entry cut stays flush.
  for(const [a,d] of [[-.653,9.384],[11.668,17.602]]){
    b.box((a+d)*.5,sill+.018,-6.433,d-a,.119,.129,0xcecbc2,'kerb')
  }
  // These bays use the raised concrete plane. A road-mask stripe would
  // paint the recessed carriageway instead and leave a step in each bay.
  const mark=(u,v)=>[u,groundAt(b,...silverdalePoint(u,v))+.144,v]
  // Leave the full width of OSM crossing 1535167471 clear, opposite
  // the bakery. The line lies on the grade of each triangle below it.
  for(const [x,spacing,n,v0] of [[-.694,2.617,7,-11.37],[18.354,2.695,2,-14.07],[26.124,2.661,12,-14.07]]){
    for(let i=0;i<=n;i++)for(let j=0;j<11;j++){
      const u=x+i*spacing,v=v0+.438*j
      b.face('stripe',0xe9e5d7,mark(u,v),mark(u,v+.438),mark(u+.096,v+.438),mark(u+.096,v))
    }
  }
  for(let i=0;i<=6;i++){
    const v=-14.563+i*.813
    for(let j=0;j<6;j++){
      const u=23.932+j*.341
      b.face('stripe',paint,mark(u,v),mark(u,v+.391),mark(u+.341,v+.391),mark(u+.341,v))
    }
  }
  for(const u of [2.481,9.272])b.box(u,sill+.005,-3.425,.071,.09,.914,0xaeaca2,'kerb')
  b.box(5.875,sill-.018,-3.425,6.768,.08,.892,0x927e66,'rock')
  b.box(15.79,sill+.104,-2.163,2.121,.282,2.429,0xc0b7a4,'aggregate')
  b.box(15.79,sill+.241,-2.163,2.027,.036,2.337,0x73614f,'rock')
  b.hit(15.79,-2.163,2.121,2.429)
  b.hit(5.875,-3.425,6.82,.902)
}

export function silverdaleMesh(b){
  if(!b.covers(...silverdalePoint(9,14)))return
  b.at(centreX,0,centreZ,yaw,()=>{
    deck(b)
    stairs(b)
    forecourt(b)
  })
}
