// Previous skyline pages contain these blocks as apartments. Match the
// whole former vertex sequence before replacing it. A later skyline
// repack uses the revised envelope directly and skips the replacement.
import {terracePages} from './architecture-attached-data.js'
import {shapeHash} from './architecture-clearance.js'
import {attachedRoof} from './architecture-attached-roofs.js'
import {edgePart,rowDepth} from './architecture-attached.js'
import {corners,edges,fascia} from './roofs.js'

const sites=new Map()
for(const page of Object.values(terracePages)){
  for(let k=2;k<page.length;k++)sites.set(page[k][3],page[k])
}
export function oldTerraces(i,j,p,n,size,existing){
  const page=terracePages[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==size)return existing
  let rows
  for(let k=2;k<page.length;k++){
    const [first,count,hash,id,path,base,wall,top,colour,kind,floors,shape,,,pitch]=page[k]
    if(!count||first+count>n||shapeHash(p,n,first,count)!==hash)continue
    const end=first+count
    if(existing?.some(a=>first<a.end&&end>a.first))continue
    const r=[id,path,base,wall,top,colour,kind,floors,shape,'',[],[],pitch]
    rows??=existing?.slice()||[]
    rows.push({first,end,r})
  }
  return rows?rows.sort((a,b)=>a.first-b.first):existing
}

const trim=0x424948
function balcony(b,e,y,h){
  const {cx,cz,nx,nz,w}=e
  const a=y+(h-y)/3
  const half=Math.min(1.81,w*.5-.232)
  const point=(x,r,d)=>[cx+nz*x+nx*d,a+r,cz-nx*x+nz*d]
  b.face('paint',trim,point(-half,-.14,1.14),point(half,-.14,1.14),point(half,1.09,1.14),point(-half,1.09,1.14))
  b.face('paint',0x9fb4b3,point(.058-half,.128,1.178),point(half-.058,.128,1.178),
    point(half-.058,1.007,1.178),point(.058-half,1.007,1.178))
  b.face('paint',0x969f9b,point(-half,.032,.023),point(-half,.032,1.14),
    point(-half,1.032,1.14),point(-half,1.032,.023))
  b.face('paint',0x969f9b,point(half,.032,1.14),point(half,.032,.023),
    point(half,1.032,.023),point(half,1.032,1.14))
  b.face('paint',0xc7c9c2,point(-half,2.45,0),point(-half,2.334,1.22),
    point(half,2.334,1.22),point(half,2.45,0))
}

export function attachedOutlook(b,m){
  const r=m.r
  if(r[15]===false)return false
  const site=sites.get(m.id)
  if(!site)return false
  const [,,,,path,base,wall,,colour,kind,n,,body,style,,masks]=site
  if(r[2]!==base||r[3]!==wall||r[4]!==site[7]||r[6]!==kind||r[7]!==n||
    r[1].length!==path.length||path.some((v,i)=>v!==r[1][i]))return false
  const polygon=corners(path,m.s),walls=edges(polygon)
  const y=base*.1,h=(base+wall)*.1
  const parts=[]
  for(let j=0;j<walls.length;j++){
    const wall=walls[j]
    const count=masks[j]
    for(let i=0;i<count;i++){
      const left=wall.w*i/count
      const step=wall.w/count
      const depth=rowDepth(walls,wall,left+step*.5)
      if(!Number.isFinite(depth)||depth<4.2||depth>20)continue
      parts.push({wall,left,depth,e:edgePart(wall,left,left+step),h,style:style===2?'metal':''})
    }
  }
  if(!parts.length)return false
  b.mode=19
  const skin=attachedRoof(b,m,polygon,walls,parts,colour)
  b.mode=18
  for(let k=0;k<walls.length;k++){
    const e=walls[k],{x,z,u,v,w}=e
    const bays=Math.max(1,Math.round(w/3.18))
    b.face('paint',body,[x,y-6.86,z],[u,y-6.86,v],[u,y,v],[x,y,z])
    b.panel(body,w<2.9?18:12,bays,n,[x,y,z],[u,y,v],[u,h,v],[x,h,z])
    if(skin.style)fascia(b,e,h,skin,body,trim,false)
    const count=-masks[k]
    for(let i=0;i<count;i++){
      const a=edgePart(e,w*i/count,w*(i+1)/count)
      if(a.w>3.27)balcony(b,a,y,h)
    }
  }
  return true
}
