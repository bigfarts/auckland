import {entrySpan} from './architecture-entry-span.js'

// The two Waikohanga wings have different floor plates and elevations.
// U follows the Symonds Street frontage, V runs downhill to the lane.
export const waikohangaID=3919976
export const waikohangaLink=1196036979
export const flatYaw=.8547164166565313
const c=Math.cos(flatYaw),s=Math.sin(flatYaw)
export const anchor=[1568.317708098896,-143.78368376999214]
export const flatPoint=(u,v)=>[anchor[0]+c*u+s*v,anchor[1]-s*u+c*v]
const localU=(x,z)=>c*(x-anchor[0])-s*(z-anchor[1])
const localV=(x,z)=>s*(x-anchor[0])+c*(z-anchor[1])
export const walkHeight=u=>52.453-.0417*u
export const threshold=52.173,start=-6.429,end=2.024
export const gate=-5.086,half=1.552
export const approachHeight=v=>walkHeight(0)+(threshold-walkHeight(0))*Math.max(0,Math.min(1,(v-start)/(end-start)))
export const frontageArc=u=>.413-.0132*u-.00263*u*u
const smooth=t=>t<0?0:t>=1?1:t*t*(3-2*t)

export function upperFootpath(x,z,h){
  const v=localV(x,z)
  if(v< -10.79||v> -3.297)return h
  const u=localU(x,z)
  if(u< -20.08||u>13.712)return h
  const weight=smooth((v+10.79)/2.52)*smooth((-3.297-v)/1.767)*
    smooth((u+20.08)/3.027)*smooth((13.712-u)/3.766)
  const height=walkHeight(u)-.132-(v+6.429)*.0122
  const join=smooth((v-start+.886)/.812)*smooth((3.026-Math.abs(u))/.992)
  const high=height+(approachHeight(v)-.011*u-.167-height)*join
  return h+(high-h)*weight
}
export function upperBridge(route,points){
  if(route.id===waikohangaLink){
    entrySpan(route,points,flatPoint,0,start,end,walkHeight(0),threshold,half,gate,-.011)
    // Set back the walkable edge at the bank of letterboxes.
    route.niche={from:.242-start,right:1.188,left:half}
  }
}
export function upperAccess(id,x,z,r){
  if(id!==waikohangaID)return false
  const u=localU(x,z),v=localV(x,z)
  if(v>2.184-r)return false
  return Math.abs(u)<half-r||v<frontageArc(u)-.077-r
}

export function flatsPaving(g,b){
  if(Math.abs(b.cx-1581)>b.size*.5+47||Math.abs(b.cz+135)>b.size*.5+43)return
  g.save()
  g.transform(c,-s,s,c,...anchor)
  g.fillStyle='#00c400'
  g.fillRect(-17.68,-8.91,31.15,3.889)
  g.fillStyle='#00edff'
  g.beginPath()
  for(const [u,v] of [[-17.917,11.681],[-8.315,11.78],[-8.331,35.42],[3.06,35.48],
    [3.032,32.01],[12.166,31.833],[12.332,11.777],[17.381,11.888],[17.462,36.392],
    [4.443,39.221],[-15.31,39.21],[-17.33,35.26],[-19.122,17.113]])g.lineTo(u,v)
  g.closePath()
  g.fill()
  g.restore()
}
