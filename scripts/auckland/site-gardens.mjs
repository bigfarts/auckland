// Convert the offline evidence into ready-to-place plants after the
// existing archive, stair, wall, transport and public-way checks.
// node scripts/auckland/site-gardens.mjs measurements.json output-directory
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {treesIn} from '../../src/auckland/forest.js'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {gardenGap} from '../../src/auckland/vegetation-shrubs.js'
import {schoolWalks} from '../../src/auckland/school-levels.js'
import {within} from '../../src/auckland/world.js'
import {schoolEntries,schoolAprons} from '../../src/auckland/school-grounds-data.js'
import {courtAt} from '../../src/auckland/streetscape-courts.js'

const [measurements,out]=process.argv.slice(2)
if(!out||!measurements)throw Error('Specify measurements JSON and output directory')
const catalog=JSON.parse(readFileSync(measurements,'utf8'))
const {world,area}=district()
const entries=Object.values(schoolEntries).flat()
const bins=new Map(),cache=new Map(),rendered=new Map(),output=[],stats={}
const increment=name=>stats[name]=(stats[name]||0)+1
const at=(x,z,span=60)=>{
  const ox=Math.floor(x/span)*span,oz=Math.floor(z/span)*span
  const cell=`${ox},${oz},${span}`
  if(cache.has(cell))return cache.get(cell)
  const b=new District(world,ox,oz,span,0,1),site=new PlantingSite(b,3)
  const trees=[]
  for(const t of resolvedTrees(site,3))if(!t.mast&&t.h<4.72)trees.push(t)
  const school=schoolWalks.filter(p=>p.xmin<ox+span+3&&p.xmax>ox-3&&p.zmin<oz+span+3&&p.zmax>oz-3)
  const doors=entries.filter(([u,v])=>u>ox-5&&u<ox+span+5&&v>oz-5&&v<oz+span+5)
  const context={site,b,trees,school,doors}
  cache.set(cell,context)
  return context
}

function access(context,x,z,pad){
  for(const p of context.school){
    const a=x-p.x,b=z-p.z,u=a*p.tx+b*p.tz,v=b*p.tx-a*p.tz
    for(const q of p.parts){
      if(u<q.start-pad||u>q.top+pad)continue
      const d=(q.sides?.[0]||0),e=(q.sides?.[1]||0)
      if(v>=Math.min(q.l,q.min)-d-pad&&v<=Math.max(q.r,q.max)+e+pad)return false
    }
  }
  for(const [a,b,nx,nz,w] of context.doors){
    const u=(x-a)*nx+(z-b)*nz,v=(z-b)*nx-(x-a)*nz
    if(u>=-.57-pad&&u<2.772+pad&&Math.abs(v)<w*.5+pad)return false
  }
  return true
}

// Ignore our own patch on a repeat bake. No surveyed or inferred
// foreground shrub is replaced, and a border sees its neighbours too.
function prior(x,z,h,r){
  for(let i=Math.floor((x-2.2)/60);i<=Math.floor((x+2.2)/60);i++)
    for(let j=Math.floor((z-2.2)/60);j<=Math.floor((z+2.2)/60);j++){
      const key=i*65536+j
      let list=rendered.get(key)
      if(!list){
        const b=new District(world,i*60,j*60,60,0,1)
        treesIn(b)
        list=b.crowns.filter(t=>!t.siteBed&&t.h>0&&t.form!=='stone'&&t.form!=='basalt')
        rendered.set(key,list)
      }
      for(const t of list){
        if(t.h>h*1.21+1.47||t.h<Math.max(.339,h*.5))continue
        if(Math.hypot(t.x+i*60-x,t.z+j*60-z)<.76*Math.min(t.rx,t.rz)+r*.445)return true
      }
    }
  return false
}

function obscures(t,x,z,r){
  const d=Math.hypot(x-t.x,z-t.z)
  return d<Math.max(.46,.61*Math.min(t.rx,t.rz))+.43*r
}

function hardstand(x,z){
  for(const [u,v,a,b,rings] of schoolAprons){
    if(x<u||z<v||x>a||z>b)continue
    let inside=false
    for(const ring of rings)if(within(ring,(x-u)*20,(z-v)*20))inside=!inside
    if(inside)return true
  }
  return false
}

function feasible(context,p){
  const {site}=context
  const {x,z,rx,rz,angle,row,bed}=p
  const c=Math.cos(angle),s=Math.sin(angle)
  const nearest=Math.min(.4,.49*Math.min(rx,rz))
  if(!site.vacant(x,z,nearest)||site.paved(x,z)||hardstand(x,z))return
  if(context.trees.some(t=>obscures(t,x,z,Math.max(rx,rz))))return
  if(prior(x,z,p.h,Math.max(rx,rz)))return
  // The three LODs of the clipped hedge occupy 1.073 times each
  // half-axis. Other plant meshes fit within a radius of 1.265.
  // Use circumscribed disks to cover narrow and oblique rectangles.
  if(row){
    const half=rx*1.078,depth=rz*1.078
    const nx=Math.max(2,Math.ceil(half/.251)),nz=Math.max(2,Math.ceil(depth/.251))
    const r=Math.hypot(half/nx,depth/nz)+.033
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const u=half*((i*2+1)/nx-1),v=depth*((j*2+1)/nz-1)
      const a=x+u*c-v*s,b=z+u*s+v*c
      if(!access(context,a,b,r+.038)||!site.clear(a,b,r+.063,r)||site.paved(a,b))return
    }
    if(!gardenGap(site,x,z,.13))return
  }else{
    const r=(bed?1.134:1.269)*Math.max(rx,rz)+.041
    if(!access(context,x,z,r+.056)||!site.clear(x,z,r+.073,r)||!gardenGap(site,x,z,Math.min(.526,r*.71)))return
  }
  if(courtAt(world,x,z,1.28*Math.max(rx,rz)+.25))return
  const y=site.elevation(x,z)
  const fits=Math.max(rx,rz)*.712
  const q=[site.elevation(x-fits,z),site.elevation(x+fits,z),site.elevation(x,z-fits),site.elevation(x,z+fits)]
  if(Math.max(...q)-Math.min(...q)>.22+.715*fits)return
  if(!bed&&(p.top-y<.38*p.h||p.top-y>p.h*1.29+.213))return
  return true
}

function fit(stem,g){
  const [x,z,h,top,rx,rz,angle,mode]=stem
  const row=!!g.row,bed=!!g.bed
  const c=Math.cos(angle),s=Math.sin(angle)
  const small=mode===2||bed
  const profile=row?1:small?2:h<.78?3:0
  const axes=row?[1,.81,.64,.47]:[1,.806,.637]
  // Trim towards the clear half when a roof edge intersects the
  // measured leaf envelope. Neither limit extends beyond the survey.
  for(const trim of row?[1,.848]:[1]){
    for(const scale of axes){
      const r=+((row?trim:scale)*rx).toFixed(2),d=+(scale*rz).toFixed(2)
      if(d<(bed?.128:row?.176:.198)||r<(bed?.19:.23))continue
      // A narrow, upright crown without a coherent shear line is
      // ambiguous. Leave tall specimens to the primary canopy pass.
      if(!row&&!bed&&(h>2.61||Math.min(d,r)<.267*h))continue
      const delta=row?Math.min(rz-d,.44):0
      for(const v of delta>.05?[0,delta,-delta]:[0]){
        const px=+(x-v*s).toFixed(2),pz=+(z+v*c).toFixed(2)
        const p={x:px,z:pz,rx:r,rz:d,h,top,angle,row,bed,profile}
        if(!feasible(at(px,pz),p))continue
        return p
      }
    }
  }
}

function keep(g){
  if(g.bed||g.row)return true
  if(g.n<25||g.cover<.638||g.multi<.098)return false
  if(g.native<.7&&(g.n<42||g.green<.707||g.multi<.145))return false
  return g.green>.617||g.gold>.542
}

for(const [tile,record] of Object.entries(catalog)){
  const groups=record.groups.filter(keep)
  if(!groups.length)continue
  const xs=groups.flatMap(g=>[g.bounds[0],g.bounds[2]])
  const zs=groups.flatMap(g=>[g.bounds[1],g.bounds[3]])
  area((Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2,528)
  cache.clear();rendered.clear()
  for(const group of groups){
    increment('input')
    const rows=[]
    if(group.bed)increment('yellow')
    if(group.row)increment('hedges')
    for(const stem of group.stems){
      const plant=fit(stem,group)
      if(!plant)continue
      rows.push(plant)
    }
    // The same plant can lie across a laser-strip boundary.
    const min=group.bed?2:group.row?3:2
    if(rows.length<min)continue
    if(!group.bed&&rows.length<.245*group.stems.length)continue
    if(!group.row&&!group.bed&&rows.length>29)continue
    const kept=[]
    for(const p of rows){
      const i=Math.floor(p.x/2),j=Math.floor(p.z/2)
      let clash=false
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        const checked=bins.get(a*65536+b)
        if(checked?.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<.54*(t.rx+p.rx)))clash=true
      }
      if(!clash)kept.push(p)
    }
    if(kept.length<min)continue
    increment('accepted')
    for(const p of kept){
      const key=Math.floor(p.x/2)*65536+Math.floor(p.z/2)
      let list=bins.get(key)
      if(!list)bins.set(key,list=[])
      list.push(p)
      increment('form'+p.profile)
    }
    output.push({tile,group:record.groups.indexOf(group),plants:kept})
  }
}
console.log(stats)
const rows=output.flatMap(g=>g.plants)
const code=rows.map(p=>[Math.round(p.x*100),Math.round(p.z*100),Math.round(p.rx*100),Math.round(p.rz*100),
  Math.round(p.h*100),Math.round(p.top*100),Math.round(p.angle*1000),p.profile])
writeFileSync(join(out,'vegetation-site-gardens.js'),'// Generated by site-gardens.mjs. Survey x,z, radii, height and absolute\n'+
  '// top are in cm. The horizontal angle is in milliradians. Final index\n'+
  '// denotes rounded shrub, clipped span, low yellow border or hebe.\n'+
  'export const beds=[\n'+code.map(v=>'  ['+v.join(',')+']').join(',\n')+'\n]\n')
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(output)+'\n')
