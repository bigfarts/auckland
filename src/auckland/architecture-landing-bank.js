import {courtPoint,retaining,bankSite} from './architecture-landing-bays.js'
import {groundAt} from './streetscape-height.js'
import {noise} from './world-math.js'

// Both mapped walls trace the inner lips of the sloping plantings.
// Keep their extents and the sightline across the glass. Infer a low
// concrete cap from the bank, without repeating garden piers above it.
export function bankEdge(b,line){
  if(line.k!==5||line.h||line.record||line.spec)return false
  const s=bankSite(b,12)
  if(!s)return false
  for(const p of retaining)for(let i=0;i+3<p.length;i+=2){
    if(Math.abs(s.x+p[i]*.1-line.ax)<.002&&Math.abs(s.z+p[i+1]*.1-line.az)<.002&&
       Math.abs(s.x+p[i+2]*.1-line.bx)<.002&&Math.abs(s.z+p[i+3]*.1-line.bz)<.002)return true
  }
  return false
}
export function bankWall(b,e,l,r){
  const n=Math.max(1,Math.ceil((r-l)/(b.level?3.93:2.27)))
  function crest(t){
    const grade=d=>groundAt(b,e.x+e.tx*t-e.tz*d,e.z+e.tz*t+e.tx*d)
    return .25+Math.max(grade(0),grade(-.62))
  }
  let a=l,y=crest(a)
  for(let i=1;i<=n;i++){
    const c=l+(r-l)*i/n,h=crest(c)
    b.beam(a,y-.624,c,h-.624,0,1.184,.214,0x92918a,'pierFace')
    b.beam(a,y,c,h,0,.088,.253,0xb4b2a9,'kerb')
    b.hit((a+c)*.5,0,c-a,.234)
    y=h;a=c
  }
}

export function bankPlants(b,pot){
  if(!bankSite(b))return
  const warm=[1.178,1.057,.979],pale=[1.117,1.149,.961],dark=[.842,.928,.953]
  const plant=(u,v,h,r,form='sedge')=>{
    const p=courtPoint(u,v)
    if(!b.covers(...p))return
    const k=noise(u,v,3171),w=.82+k*.36
    pot(b,p,groundAt(b,...p),form,h*w,r*w,k<.18?dark:k<.63?warm:pale,k*6.28)
  }
  for(const sign of [-1,1]){
    // The grass banks cover both wings. Only the tufted border along
    // the path, and the paired beds at the crossing are planted here.
    for(let j=0;j<2;j++)for(let i=0;i<65;i++){
      const a=4.16+i*1.109+j*.484
      if(sign<0&&a>62&&a<74)continue
      const u=a*sign,v=-22.02-a*.054+j*.796+.213*Math.sin(a*2.2)
      plant(u,v,.461,.694,i%7?'sedge':'pukio')
    }
    for(let i=0;i<4;i++){
      plant(sign*(2.72+i*.907),-26.66,.46,.475,i===2?'astelia':'hebe')
      plant(sign*(2.82+i*.864),-35.22,.535,.485,i===1?'astelia':'hebe')
    }
  }
  // Individually visible young crowns rooted between parking rows.
  // They do not appear in the archived tall-tree layer.
  for(const [a,v,w] of [
    [-121.35,-69.89,1.91],[-121.17,-58.42,2.08],[-104.32,-91,1.98],
    [-104.19,-75.98,1.92],[-104.07,-58.85,1.82],[-87.21,-95.88,1.87],
    [-87.13,-79.79,1.93],[-87.01,-54.08,2.22],[-86.97,-42.76,1.81],
    [-69.9,-95.33,1.72],[-69.88,-81.42,1.68],[-69.88,-66.1,2.03],
    [-69.84,-48.8,2.25],[-53.06,-99.73,2.15],[-52.97,-79.31,1.88],
    [-52.85,-61.36,1.81],[-52.82,-40.87,1.78],[-35.91,-93.66,2.07],
    [-35.84,-78.73,1.96],[-35.74,-65.76,2.02],[-35.69,-53.27,1.88],
    [-35.68,-39.78,1.89],[-18.65,-77.52,2.21],[-18.59,-59.64,1.99],
    [-18.54,-48.78,2.12],[18.43,-69.62,2.17],[18.47,-57.22,1.96],
    [18.52,-38.97,1.98],[35.53,-63.36,1.97],[35.56,-51.24,2.11],
    [35.58,-43.99,1.92],[52.55,-55.14,2.14],[52.62,-45.87,1.97],
    [69.85,-50.91,1.95],[69.85,-39.93,1.8]
  ])plant(a,v,w,.839,'verge')
  // Low cover only in narrow islands. Leave light poles, mobility
  // transfers and the full walking path between the courts clear.
  for(const [u,v,n] of [[-107.1,-42.91,8],[-90.27,-38.58,7],[-70.28,-35.93,5],
    [-56.36,-36.65,8],[-39.38,-35.72,7],[-48.67,-28.09,2],
    [32.04,-35.65,5],[48.94,-36.65,7],[49.01,-28.25,2],
    [65.89,-36.36,6],[-125.13,-81.65,8],[-90.48,-95.69,6],[-56.38,-99.41,8],
    [-22.56,-91.64,6],[14.211,-77.71,6],[48.51,-60.91,5]]){
    for(let i=0;i<n;i++){
      const x=u+i*.963
      plant(x,v,.362,.455,i%5?'hebe':'sedge')
    }
  }
}
