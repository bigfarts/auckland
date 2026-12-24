// Resolve shorter, isolated crowns hidden below a taller laser return.
// Heights, widths and profiles are measured. Species are estimates based
// on silhouette. Treat them like other garden planting near a drive, gate,
// footpath or boundary and keep the upper canopy independent of the bed.
import {lowCrowns} from './vegetation-garden-survey.js'
import {hash,clamp} from './world.js'

// Oriented garden beds from classified Auckland 2024 returns. Root
// x,z, NZVD top, model half-axes in metres and yaw in radians. The
// model is an estimate. See scripts/auckland/classified-crowns.md.
const beds={
  '-8_-6':[[-8690.39,-6729.71,25.45,1.82,1.11,.096]],
  '-1_-2':[[-1091.9,-1738.42,22.21,1.43,1.088,.204]],
  '0_3':[[317.24,3960.95,56.92,1.27,1.22,-.289]]
}

const decoded=new WeakMap()
function survey(sheet){
  if(decoded.has(sheet))return decoded.get(sheet)
  const id=(sheet.x/1200)+'_'+(sheet.z/1200)
  const encoded=lowCrowns[id]
  const rows=[]
  if(encoded){
    const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    for(let k=0;k<data.length;k+=8){
      const x=sheet.x+(data[k]+data[k+1]*256)*.1
      const z=sheet.z+(data[k+2]+data[k+3]*256)*.1
      rows.push({x,z,height:data[k+4]*.1,radius:data[k+5]*.1,low:data[k+6]*.1,mid:data[k+7]*.1})
    }
  }
  const data={rows,oriented:beds[id]}
  decoded.set(sheet,data)
  return data
}

function profile(h,r,low,mid,key){
  if(r<h*.208)return 'horoeka'
  if(r<h*.329&&h>3.029){
    if(mid>h*.794)return key%4?'nikauYoung':'dragon'
    if(low>h*.43)return 'ti'
    return key%5?'horoeka':'ti'
  }
  if(h<2.946||r>h*.443)return key%5?'karamu':'topiary'
  if(low>h*.56)return key%4?'nikauYoung':'ti'
  return key%3?'camellia':'citrus'
}

export function lowerCanopy(site,place){
  const {block:b,world}=site
  const s=world.at(b.cx,b.cz)
  if(!s)return
  const {rows,oriented}=survey(s)
  for(const {x,z,height:h,radius,low,mid} of rows){
    if(!b.covers(x,z)||!site.vacant(x,z,Math.max(.793,radius*.897)))continue
    const key=hash(x,z,474823),form=profile(h,radius,low,mid,key)
    const slender=form==='ti'||form==='dragon'||form==='horoeka'||form==='nikauYoung'
    const width=form==='topiary'?1.291:form==='karamu'||form==='nikauYoung'?.931:1.091
    const r=clamp(radius/width,.474,h*.612)
    const spread=slender?.619*r:r
    const light=world.canopy(x,z)>h*1.347?6.586:8.974
    place(site,form,x,z,h,r,{margin:radius*(slender?.783:1.132),wall:radius+.371,spread,
      light,exclusive:true,bed:true})
  }
  if(!oriented)return
  for(const [x,z,top,span,r,yaw] of oriented){
    if(!b.covers(x,z)||!site.vacant(x,z,span))continue
    // This dense form reaches 93% of its nominal height and width
    // across the walking models. Keep a common root and top.
    const h=(top-site.elevation(x,z)-.055)*1.072
    if(!place(site,'griselinia',x,z,h,r,{span,yaw,margin:r,wall:span,spread:span,
      light:8.974,exclusive:true,bed:true}))continue
    // Reserve the strip only after successful placement. Otherwise a
    // narrower inferred plant can still grow where the walk permits.
    const occupied=site.screens??=[]
    occupied.push({x,z,tx:Math.cos(yaw),tz:-Math.sin(yaw),along:span*1.78,across:r})
  }
}
