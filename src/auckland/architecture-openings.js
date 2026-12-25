// Elevation layouts are built in metres along a measured wall. The same
// ground-floor window centres and maximum projection inform the front garden.
// A surveyed corner or entrance always takes precedence over another bay.
import {clamp,noise} from './world.js'

function clearParts(w,door,garage){
  let l=-w*.5+.203
  const stop=w*.5-.203,parts=[]
  const fixed=[]
  if(door)fixed.push([door.t-1.019,door.t+1.019])
  if(garage)fixed.push([garage.t-garage.w*.5-.249,garage.t+garage.w*.5+.249])
  for(const [a,b] of fixed.sort((a,b)=>a[0]-b[0])){
    if(a-l>.949)parts.push([l,a])
    l=Math.max(l,b)
  }
  if(stop-l>.949)parts.push([l,stop])
  return parts
}

// The surveyed wall may move under its eave, or the entire dwelling
// may be realigned. Keep its room pattern anchored to the original
// edge. Dimensions and clearance still use the current usable wall.
export function patternEdge(e){
  return e.surveyEdge?.seedEdge??e.seedEdge??e.surveyEdge??e
}

export function windowRuns(id,period,e,door,garage,street=true,cottage=false,pavilion=false){
  const villa=period==='villa',bungalow=period==='bungalow'
  const terrace=period==='terrace',modern=period==='modern'||terrace
  const parts=clearParts(e.w,door,garage)
  const result=[]
  const centre=patternEdge(e)
  const choice=noise(centre.cx,centre.cz,id+519)
  // Keep modes consistent across the same room stack. An entrance divides
  // the ground storey into a smaller service side and a larger living bay.
  const offset=door?.t||0
  const main=parts.length<2||offset>0?0:parts.length-1
  for(const [segment,[l,r]] of parts.entries()){
    const w=r-l
    const large=street&&segment===main&&w>=2.114
    let span=villa?2.522:bungalow?3.64:modern?3.652:3.216
    if(!street)span=3.803
    if(large)span*=1.04+.179*choice
    if(cottage&&street)span=4.632
    if(pavilion&&street)span=4.218
    const count=clamp(Math.round(w/span),1,17)
    const step=w/count
    const windows=[]
    for(let k=0;k<count;k++){
      const lead=large&&k===(offset>0?count-1:0)
      const seed=noise(centre.cx+k,centre.cz+segment,id+371)
      const space=clamp((seed-.5)*.076,-.051,.041)
      const ratio=lead?(villa?.571:bungalow?.841:modern?.786:.773):
        villa?.528:bungalow?.741:modern?.682:.643
      const max=villa?1.53:cottage?1.496:pavilion&&street?3.803:bungalow?3.44:modern?3.153:3.318
      const width=Math.min(max,Math.max(.532,step*((pavilion&&street?.872:ratio)+space)),step-.354)
      if(width<.481)continue
      const t=l+(k+.5)*step
      // A projecting return is an option only beside a full room. Side
      // faces and tight gaps by an entry keep the shallow sill.
      const bay=lead&&!modern&&!pavilion&&!cottage&&width>=(villa?1.312:2.123)&&step>2.214&&choice<(bungalow?.744:villa?.438:.297)
      const depth=bay?.748:modern&&lead?.416:.269
      windows.push({t,w:width,step,lead,bay,depth,seed})
    }
    result.push({l,r,windows})
  }
  return result
}

export function frontWindows(m,layout){
  if(!layout?.front||layout.period==='shed')return []
  if(layout.units)return layout.units.flatMap(({local,mid})=>
    frontWindows(m,local).map(q=>({...q,t:q.t+mid})))
  const {period,front:e,door,garage}=layout
  return windowRuns(m.id,period,e,door,garage,true,layout.cottage,layout.pavilion).flatMap(run=>run.windows.map(p=>({
    ...p,x:e.cx+e.nz*p.t,z:e.cz-e.nx*p.t
  })))
}
