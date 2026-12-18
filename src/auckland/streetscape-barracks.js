// Historic place 12, see heritage.org.nz/list-details/12/Listing and
// commons.wikimedia.org/wiki/File:Albert_barracks_wall.jpg. Basalt in
// lime mortar, a rounded crown, spaced reveals, and a later pedestrian
// opening. Keep this wall continuous across individual terrain chunks.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {barracks,doorwayHalf} from './streetscape-barracks-plan.js'
import {groundAt} from './streetscape-height.js'
import {seat} from './streetscape-seat.js'

const depth=.321,mortar=0x504f46
const stone=[0x706d64,0x6b6d61,0x655e56,0x696963,0x66685b,0x60645d,0x57594e]
const cope=.184
const blend=(a,b,t)=>a+(b-a)*t

// A canted arris and chipped corners cast a narrow shadow into the mortar.
// Vary the projected colour and exposure separately on each face.
function ashlar(b,e,k,x0,x1,y0,y1,h,hand){
  if(x1-x0<.025)return
  const r=(a,s)=>noise(k+a,e.j+hand,s),t=hand===1?x0:x1,u=hand===1?x1:x0
  const col=stone[Math.floor(r(1,630)*stone.length)]
  const tone=shade(col,.766+r(11,77)*.562),z=hand*(depth+.023*r(55,112))
  const ambient=Math.max(.46,Math.min(1,(y1-h+.66)*.651))
  const vw=r(22,43),vh=r(34,981)
  const left=t+.002*hand,right=u-.003*hand
  const low=y0+.001,high=y1-.003
  const outer=[[left,low],[right,low],[right,high],[left,high]]
  const sample=(p,d,j)=>{
    const chip=d?(.006+.029*r(j,114)):.001
    const x=p[0]+(j===0||j===3?1:-1)*chip*hand
    const y=p[1]+(j<2?1:-1)*chip
    return [x,y+e.top(x),d?z:hand*(depth-.018)]
  }
  const bevel=outer.map((p,i)=>sample(p,false,i))
  const face=outer.map((p,i)=>sample(p,true,i))
  const uv=face.flatMap(([x,y])=>[x*.572+vw,y*.572+vh])
  const moss=(y1>-.613&&r(1,83)>.48)||r(3,414)>.913
  const tint=moss?shade(0x71714a,.65+r(0,17)*.51):tone
  b.face('aggregate',tint,...face,uv,[ambient*.821,ambient*.846,ambient,.932*ambient])
  if(b.level)return
  for(let j=0;j<4;j++){
    const n=(j+1)%4
    b.face('aggregate',tone,bevel[j],bevel[n],face[n],face[j],null,
      [.688*ambient,.633*ambient,.94*ambient,.92*ambient])
  }
}

function course(b,e,s,l,r,y0,y1,base,loop){
  const span=r-l,m=(l+r)*.5
  if(span<.031||y1-y0<.043)return
  const substance=(a,d)=>{
    const c=(y0+y1)*.5
    b.line(a,e.top(a)+c,0,d,e.top(d)+c,0,y1-y0+.009,b.level?depth*2:.614,
      b.level?0x535347:mortar,b.level?'rock':'paint')
  }
  if(loop){
    substance(l,m-.167)
    substance(m+.167,r)
  }else substance(l,r)
  if(b.level)return
  for(const side of [-1,1]){
    const half=side>0?.17:.073
    const stoneRun=(a,d,n)=>{
      const columns=Math.max(1,Math.round((d-a)/(.442+.067*noise(n,s,772))))
      let p=a
      for(let j=1;j<=columns;j++){
        const q=j===columns?d:blend(a,d,(j-.26+.52*noise(j+s,n,475))/columns)
        const seed=s*47+n*892+j
        // Some large basalt blocks split from a bed into two uneven
        // stones. Stagger these seams independently on either face.
        if(y1-y0>.295&&q-p>.346&&noise(seed,403)>.72){
          const h=blend(y0,y1,.374+noise(seed,101)*.28)
          ashlar(b,e,seed,p,q,y0,h,base,side)
          ashlar(b,e,seed+271,p,q,h,y1,base,side)
        }else ashlar(b,e,seed,p,q,y0,y1,base,side)
        p=q
      }
    }
    if(!loop){stoneRun(l,r,13);continue}
    stoneRun(l,m-half,1)
    stoneRun(m+half,r,7)
    const edge=(x,t)=>[x,e.top(x)+t,side*depth]
    // Inside the reveals. The slit narrows toward the outer lawn.
    for(const sign of [-1,1]){
      const inner=m+sign*half,outer=m+sign*(side>0?.073:.17)
      const high=y1-(side>0?.008:.139),other=y1-(side>0?.139:.008)
      if(sign<0){
        const corner=[outer,e.top(outer)+y0,-side*depth]
        b.face('rock',0x373532,edge(inner,y0),edge(inner,high),
          [outer,e.top(outer)+other,-side*depth],corner)
      }
      if(side<0&&sign===1)
        b.box(m,e.top(m)+y1-.071,-depth+.082,.17,.135,.171,0x484739,'rock')
    }
  }
}

function crown(b,e,l,r){
  const n=b.level?1:Math.ceil((r-l)/.414)
  const hands=b.level?3:6
  for(let i=0;i<n;i++){
    const a=blend(l,r,i/n),z=blend(l,r,(i+1)/n)
    const col=shade(0x84836f,.73+.39*noise(a,e.j,22))
    const get=(u,j,edge)=>{
      const t=Math.PI*j/hands
      const d=edge?.004:0
      return [u,e.top(u)-cope+(.186-d)*Math.sin(t)-d,(.325-d)*Math.cos(t)]
    }
    for(let j=0;j<hands;j++){
      const p=get(a,j,true),q=get(z,j,false),v=get(z,j+1,false),w=get(a,j+1,true)
      b.face(b.level?'rock':'aggregate',col,p,q,v,w,null,[.738,.974,1,.813])
      if(!i)b.face('aggregate',col,p,w,[a,e.top(a)-cope-.053,0])
      if(i===n-1)b.face('aggregate',col,v,q,[z,e.top(z)-cope-.053,0])
    }
    if(!b.level)b.line(a,e.top(a)-cope-.027,0,z,e.top(z)-cope-.027,0,.056,.664,
      0x635f51,'aggregate')
  }
}

function marker(b,e,t){
  // The 1915 tablet is no longer present. Describe the construction
  // dates on the small later plate without reviving its earlier text.
  const [x,z]=e.point(t,.507)
  const y=groundAt(b,x,z)+1.671
  b.box(t,y,.341,.771,.432,.062,0x55513c,'metal')
  b.box(t,y,.375,.717,.381,.023,0x31443c,'metal')
  const ink=0xccbe93,bg=0x31443c
  for(const [j,s] of ['ALBERT BARRACKS','1846 – 1852','Basalt from Maungawhau'].entries())
    b.label(s,t,y+.103-.103*j,.389,j===1?.297:.632,j===0?.057:.046,ink,bg,'shop')
  for(const x of [-1,1])for(const sy of [-1,1])b.pipe(
    [t+x*.319,y+sy*.149,.386],[t+x*.319,y+sy*.149,.397],.012,ink,'metal',.008,5)
}

function span(b,e,l,r,upperOnly=false){
  const x=(l+r)*.5,[cx,cz]=e.point(x)
  if(!b.covers(cx,cz))return
  const [origin,south]=e.point(0)
  b.at(origin,0,south,e.yaw,()=>{
    const ground=Math.min(...[l,x,r].map(t=>groundAt(b,...e.point(t,-.411))))
    const high=e.top(x),base=ground-high
    const courses=e.j===0?[-.184,-.506,-.776,-1.086,-1.395,-1.751,-1.982,-2.333,-2.62,-2.944,-3.24,-3.608,-3.984]:
      [-.184,-.495,-.837,-1.073,-1.384,-1.728,-2.097,-2.349,-2.668,-2.938,-3.226,-3.534,-3.987]
    crown(b,e,l,r)
    if(b.level){
      const bottom=upperOnly?-.955:base-.552
      course(b,e,0,l,r,bottom,-cope,base,false)
    }else if(upperOnly){
      course(b,e,457,l,r,-.528,-cope,base,false)
      course(b,e,211,l,r,-.964,-.526,base,false)
      b.line(l,e.top(l)-.957,0,r,e.top(r)-.957,0,.121,.683,0x716c5b,'rock')
    }else{
      for(let j=1;j<courses.length;j++){
        const y=courses[j],h=courses[j-1]
        if(h<base-.315)break
        course(b,e,Math.round(x*118)+j*955,l,r,y,h,base,j===4)
      }
      if(e.j===2&&r>20)marker(b,e,r-1.126)
      // Return the dark facing stones around the corners and door.
      const atDoor=e.j===2&&r>20?1:e.j===3&&l<1?-1:0
      const end=atDoor||((e.j===0||e.j===2)&&l<=0?-1:e.j<2&&r>e.len?1:0)
      if(end){
        const t=end>0?r:l
        for(let j=1;j<courses.length;j++){
          const y=courses[j],h=courses[j-1]
          if(h<base-.264)break
          const off=atDoor?.032:.153
          b.box(t+end*(off-.017)*.5,e.top(t)+(y+h)*.5,0,off+.027,h-y-.006,.642,
            stone[j%stone.length],'aggregate')
        }
      }
    }
    if(!upperOnly)b.hit(x,0,r-l,.671)
  })
}

export function barrackWall(b){
  const pad=b.size*.5
  if(b.cx<1747-pad||b.cx>1837+pad||b.cz< -643-pad||b.cz> -517+pad)return
  for(const e of barracks){
    const n=[7,5,4,4][e.j],l=e.j===3?doorwayHalf:e.j===0?0:-.12
    const r=e.j===2?e.len-doorwayHalf:e.len+(e.j===3?0:.157)
    for(let i=0;i<n;i++)span(b,e,blend(l,r,i/n),blend(l,r,(i+1)/n))
    if(e.j===3)span(b,e,-doorwayHalf,doorwayHalf,true)
    if(e.j===2&&!b.level){
      // Three surviving slatted seats face the lawn, not the library.
      for(const u of [2.678,5.157,7.878]){
        const [x,z]=e.point(u,-.891)
        if(b.covers(x,z))b.at(x,groundAt(b,x,z)+.132,z,e.yaw+Math.PI,()=>seat(b,1.941,false))
      }
    }
  }
}
