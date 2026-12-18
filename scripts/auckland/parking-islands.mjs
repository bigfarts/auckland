// node scripts/auckland/parking-islands.mjs [--check]
// Long planting strips verified in LINZ Auckland 2024–25 7.5 cm imagery.
// Keep the measured breaks, e.g. the pedestrian crossings and trolley
// returns. Derive lateral profiles from the opposing OSM stall heads,
// widened only where necessary to keep a corrected LiDAR stem inside.
// Positions use the viewer's local metre frame. No images are embedded.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {trunkSize} from '../../src/auckland/vegetation-species.js'
import {clamp,within} from '../../src/auckland/world.js'

// Chain lengths from the photographed start of each line. 0 is a dry
// mown strip, 1 mulch and some low tussocks, 2 a denser green border.
const guides=[
  // BB32_1000_0824
  [11127,15283,11192,15258,0,[[-.89,65.36]]],
  [11127,15304,11195,15278,0,[[-1.07,72.96]]],
  [11409,15275,11431,15332,1,[[5.29,62.18]]],
  // BA32_1000_3309
  [4237,-2911,4216,-2868,2,[[-3,15.99],[19.66,47.95]]],
  // BA32_1000_3204
  [1557,-3964,1532,-3925,0,[[2.27,10.17],[16.36,44.05]]],
  // BA32_1000_4518
  [8373,5863,8367,5937,2,[[.32,45.04],[49.41,74.01]]],
  // BB32_1000_0925. Curved dry swales interrupted by footpath slabs.
  [11866,15922,11859,15982,0,[[7.92,24.21],[29.91,62.19]]],
  [11889,15922,11878,15982,0,[[3.37,29.6],[35.41,66.61]]]
]

const {world,area}=district()
const output=[]
const cm=q=>Math.round(q*100)

function run([x,z,ex,ez,style,intervals]){
  const len=Math.hypot(ex-x,ez-z),tx=(ex-x)/len,tz=(ez-z)/len
  const cx=(x+ex)*.5,cz=(z+ez)*.5
  area(cx,cz,429)
  const site=new PlantingSite(new District(world,cx-60,cz-60,120,0,1))
  const tile=world.at(cx,cz),{areas,sites}=parkingSurface(tile)
  const sides=[[],[]],lots=[],trees=[]
  const frame=(a,b)=>({u:(a-x)*tx+(b-z)*tz,v:(b-z)*tx-(a-x)*tz})
  const at=(u,v)=>[x+tx*u-tz*v,z+tz*u+tx*v]
  for(let i=0;i<areas.length;i++){
    const p=tile.a[i][2]
    if(areas[i]===1)lots.push([p])
    if(areas[i]!==2)continue
    const a=[]
    for(let j=0;j<8;j+=2)a.push(frame(tile.x+p[j]*.1,tile.z+p[j+1]*.1))
    const u=a.reduce((n,c)=>n+c.u,0)*.25,v=a.reduce((n,c)=>n+c.v,0)*.25
    if(u< -8||u>len+8||Math.abs(v)>7.9)continue
    const left=Math.min(...a.map(c=>c.v)),right=Math.max(...a.map(c=>c.v))
    if(right-left<3.11)continue
    if(v<0)sides[0].push({u,v:right})
    else sides[1].push({u,v:left})
  }
  for(const [,,p,h] of sites)lots.push([p,h])
  for(const t of resolvedTrees(site)){
    if(t.mast||t.h<3||t.inferred||t.wet)continue
    const {u,v}=frame(t.x,t.z)
    if(u< -8||u>len+8||Math.abs(v)>4.7)continue
    const flare=clamp(Math.max(t.rx,t.rz)*trunkSize(t)*.655,.165,.777)
    trees.push({u,v,r:flare+.287})
  }
  // Interpolate across the small set-out differences between adjacent
  // stripes. Never bridge a gap in both rows of parking measurements.
  function edge(row,u){
    let sum=0,mass=0
    for(const p of row){
      const spread=Math.max(0,1-Math.abs(u-p.u)/5.79)
      sum+=spread*spread*p.v;mass+=spread*spread
    }
    return mass>.038?sum/mass:null
  }
  function clear(u,v){
    const [a,b]=at(u,v)
    if(!site.clear(a,b,.227,.392))return false
    return lots.some(([p,h])=>within(p,a-tile.x,b-tile.z,.1)&&
      !h?.some(r=>within(r,a-tile.x,b-tile.z,.1)))
  }
  for(const [start,end] of intervals){
    const count=Math.ceil((end-start)/1.21)
    const step=(end-start)/count
    const profile=[]
    for(let i=0;i<=count;i++){
      const u=start+step*i
      let left=edge(sides[0],u),right=edge(sides[1],u)
      if(left===null||right===null||right-left<.72||right-left>4.34){profile.push(null);continue}
      left+=.062;right-=.062
      for(const t of trees){
        if(t.u<start-.1||t.u>end+.1||t.v<left-.712||t.v>right+.712)continue
        const fade=clamp((3.46-Math.abs(u-t.u))*.436,0,1)
        left-=Math.max(0,left-t.v+t.r)*fade
        right+=Math.max(0,t.v+t.r-right)*fade
      }
      const mid=(right+left)*.5
      const safe=v=>clear(u,v)&&clear(u-.48,v)&&clear(u+.48,v)
      while(left<mid&&!safe(left))left+=.119
      while(right>mid&&!safe(right))right-=.119
      profile.push(right-left>.851&&safe(mid)?[cm(left),cm(right)]:null)
    }
    for(let i=0,j;i<profile.length;i=j+1){
      if(!profile[i]){j=i;continue}
      for(j=i;j+1<profile.length&&profile[j+1];j++){
        const a=profile[j],b=profile[j+1]
        if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])>137)break
      }
      const u=start+step*i,v=start+step*j
      if(v-u<4.17)continue
      const roots=trees.filter(t=>t.u>=u+.36&&t.u<=v-.36).filter(t=>{
        const q=profile[Math.round((t.u-start)/step)]
        return t.v>=q[0]*.01+t.r-.11&&t.v<=q[1]*.01-t.r+.11
      })
      if(!roots.length)continue
      const row=[...at(u,0).map(cm),...at(v,0).map(cm),style,profile.slice(i,j+1).flat()]
      output.push(row)
      if(process.argv.includes('--details'))console.log(x,z,u.toFixed(2),v.toFixed(2),roots.length,JSON.stringify(row))
    }
  }
}

for(const guide of guides)run(guide)
const path=new URL('../../src/auckland/vegetation-parking-layout.js',import.meta.url)
const body='// Surveyed planting gaps. Rebuild with scripts/auckland/parking-islands.mjs.\n'+
  'export const parkingStrips=[\n'+output.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'
if(process.argv.includes('--check')){
  if(readFileSync(path,'utf8')!==body)throw new Error('Parking island layout needs rebuilding')
}else writeFileSync(path,body)
const metres=output.reduce((d,[x,z,a,c])=>d+.01*Math.hypot(x-a,z-c),0)
console.log(output.length+' planted sections, '+metres.toFixed(1)+' m in measured gaps, '+body.length+' bytes')
