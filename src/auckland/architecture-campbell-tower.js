// Two-studio frames, earth-toned rainscreens and the cooler perforated
// screens of the Mayoral Drive return. Columns are counted on the floor
// plan; the screen rhythm alternates in pairs of storeys.
import {shade} from '../mesh.js'
import {edges,roof} from './roofs.js'
import {field,line} from './architecture-shop-parts.js'
import {elevation} from './architecture-elevation.js'
import {tower,podium,legacyRoof,plant,apex,brickTop,glTop} from './architecture-campbell-mass.js'

const terracotta=[0xa66038,0xb45a34,0xa0482a,0x813a2c,0xb25c29,0x995130]
const zinc=0xbbc0bd,silver=0xe1e0d7,graphite=0x424446,blue=0x425c6b
const floors=14
const rise=(apex-glTop)/floors
const base=0x65504a
const studios=[2,14,1,5,2,1,12,2,1,1,2,4,1,1,1,1,1,1,1,1,1,8,4]
const curtain=i=>i===0||i===2||i===5||i===22

function cladding(b,e,i){
  const {w}=e
  const l=-w*.5,r=-l
  const white=i===3||i===4
  const cols=studios[i]||Math.max(1,Math.round(w/2.88))
  const step=w/cols
  const salt=131+i*7
  const glass=curtain(i)
  const tone=glass?blue:white?0x5b5f5d:0x544446
  if(b.level===3){
    b.wall(e,0,glTop,apex,{body:glass?blue:white?zinc:0x9b5438,salt},glass?1:6,floors,glTop-.181)
    return
  }
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    // Per-room UVs remain locked at all three viewing distances.
    elevation(b,l,glTop,r,apex,0,glass?0:5,salt,tone,floors,cols,.742)
    if(glass){
      if(i===22){
        // Offset slots in the orange north screen sit alongside the
        // double-height common study room glazing.
        for(let j=0;j<floors;j++){
          for(let k=0;k<4;k++){
            const x=l+k*w/8
            if((k+j)%2===0)field(b,x,x+w/8,glTop+j*rise,glTop+(j+1)*rise,.086,
              terracotta[(j+k)%6])
          }
        }
      }
      b.box(l+.089,(apex+glTop)*.5,.084,.18,apex-glTop,.272,zinc)
      b.box(r-.089,(apex+glTop)*.5,.084,.18,apex-glTop,.272,silver)
      b.box(0,apex+.191,.128,w+.085,.469,.474,silver)
      if(b.level===2)return
      for(let k=1;k<cols;k++)line(b,l+k*step,(apex+glTop)*.5,.097,.048,apex-glTop,graphite)
      for(let j=1;j<floors;j++)line(b,0,glTop+j*rise,.112,w,.063,graphite)
      return
    }
    const key=white?zinc:silver
    b.box(0,apex+.043,.067,w+.021,.144,.366,silver)
    b.box(0,glTop+.029,.066,w+.046,.241,.286,key)
    if(w<1.77||i>=9&&i<21){
      field(b,l,l+.197,glTop,apex,.051,key)
      return
    }
    const groups=floors/2
    const panel=(x,a,h,width,d,c)=>{
      if(b.level<2)b.box(x,(a+h)*.5,d*.5,width,h-a,d,c)
      else line(b,x,(a+h)*.5,d,width,h-a,c)
    }
    for(let j=0;j<groups;j++){
      const a=glTop+j*rise*2,h=a+rise*2
      const count=cols+1
      for(let k=0;k<count;k++){
        const edge=(!k||k===cols),wide=((j+2*k+(k>>1))%3)!==1
        const x=l+k*step
        const width=step*(edge?.094:wide?.359:.203)
        const mid=!k?x+width*.5:k===cols?x-width*.5:x
        const colour=white?shade(zinc,wide?.999:.886):terracotta[(3*j+5*k+i)%6]
        const c=edge?silver:colour
        const d=edge?.293:wide?.241:.162
        panel(mid,a+.037,h-.032,width,d,c)
        if(b.level===0&&wide&&!edge){
          for(const sign of [-1,1])line(b,mid+sign*width*.281,(a+h)*.5,d+.011,.031,h-a-.104,shade(c,.591))
          if(!white)line(b,mid,a+rise,d+.018,width,.031,shade(c,.582))
        }
        if(!b.level&&k!==cols){
          const centre=x+step*.5
          for(let m=0;m<2;m++){
            const y=a+m*rise
            b.box(centre,y+rise*.927,.084,step*.732,.061,.243,graphite)
            line(b,centre+step*.157,y+rise*.526,.041,.038,rise*.758,graphite)
          }
        }
      }
      if(j)b.box(0,a,.11,w,.105,.325,key)
    }
    if(i===6||i===1){
      const t=l+step*(i===6?5.5:7.5)
      panel(t,glTop+.134,apex-.091,.454,.327,0x454849)
      for(const side of [-1,1])panel(t+side*.313,glTop+.134,apex-.091,.123,.389,zinc)
    }
  })
}

export function campbellFlat(b,ring,y,colour){
  const old=b.mode
  if(b.level===3)b.mode=19
  roof(b,ring,[],edges(ring),y,y,0,colour,false)
  if(b.level===3)b.mode=old
}

export function campbellTower(b){
  for(const [i,e]of edges(tower).entries())cladding(b,e,i)
  campbellFlat(b,tower,apex,0xbbbbb4)
  campbellFlat(b,plant,apex+1.991,0x939794)
  for(const e of edges(plant)){
    const {x,z,u,v}=e
    b.face('paint',0x737571,[x,apex,z],[u,apex,v],[u,apex+1.991,v],[x,apex+1.991,z])
    if(b.level>1)continue
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const count=Math.round(e.w/.21)
      for(let j=0;j<count;j++)line(b,e.w*((j+.5)/count-.5),apex+.994,.048,.076,1.964,zinc)
    })
  }
}

export function campbellOutlook(b){
  campbellFlat(b,podium,glTop,0x94968f)
  campbellFlat(b,legacyRoof,brickTop,0x8b847c)
  for(const ring of [podium,legacyRoof]){
    const historic=ring===legacyRoof
    const y=historic?brickTop:glTop
    for(const e of edges(ring))b.wall(e,0,0,y,{body:historic?0x92543d:base,salt:47},historic?8:2,
      historic?4:2,historic?17:25.9)
  }
  campbellTower(b)
}
