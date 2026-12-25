import {within,nearSegment} from './world-math.js'
import {spanPages} from './architecture-span-data.js'
import {countedPlan} from './architecture-counted-floors.js'

const sites=new Map()
for(const page of Object.values(spanPages))for(const site of page.sites)sites.set(site.source[0],site)

export function spanSite(r){
  const site=sites.get(r[0])
  if(site&&JSON.stringify(r)===JSON.stringify(countedPlan(site,r[5])))return site
}

// Two supposed trees are the platform edge with low foliage in
// front. Do not let the planting worker relocate them onto the walk.
export function eastRimReturn(t,world){
  if(t.h!==5.2||!(t.x===7026.5&&t.z===3836.5||t.x===7023.5&&t.z===3848.5))return false
  const row=world.at(t.x,t.z)?.b?.find(r=>sites.get(r[0])?.terrace)
  return !!(row&&spanSite(row)?.terrace?.east)
}

// These low clumps are in the beds below the deck. Use the surveyed
// upper elevations and keep their stems attached to the local grade.
function eastPlants(b,pot){
  const sheet=b.region.at(7010,3852)
  const row=sheet?.b?.find(r=>sites.get(r[0])?.terrace)
  const deck=row&&spanSite(row)?.terrace
  if(!deck?.east)return
  const {origin:[x,z],axis:[c,t]}=deck
  for(const [u,v,top,r] of [
    [44.44,-19.94,3.26,.82],[44.62,-18.28,4.09,1.53],[45.82,-18.43,3.86,1.23],
    [46.04,-20.13,2.73,.95],[47.29,-20.58,.98,.73],[48.58,-20.33,1.02,.72],
    [54.55,-20.45,3.09,.93],[55.49,-20.48,2.71,.68],
    [84.39,-18.51,2.84,.77],[85.42,-19.77,3.68,.97],[86.56,-21.15,4.08,.93],
    [92.43,-25.72,3.37,.8],[93.19,-26.19,3.82,.93]
  ]){
    const a=sheet.x+x+u*c-v*t,d=sheet.z+z+u*t+v*c
    if(!b.covers(a,d))continue
    const soil=b.ground(a,d),h=row[2]*.1+.3+top-soil
    if(h>.35)pot(b,[a,d],soil,h>2.66?'shrub':'hebe',h,r,[.88,.924,.918],u)
  }
}

// The garden worker owns foliage by the root location. Re-check
// the updated roof on the same sheet before growing anything on it.
export function spanPlants(b,pot){
  if(Math.abs(b.cx-7010)<b.size*.5+28&&Math.abs(b.cz-3852)<b.size*.5+25)eastPlants(b,pot)
  if(Math.abs(b.cx+10698)>b.size*.5+30||Math.abs(b.cz-2439)>b.size*.5+30)return
  const sheet=b.region.at(-10698,2439)
  const row=sheet?.b?.find(r=>sites.get(r[0])?.garden)
  const garden=row&&spanSite(row)?.garden
  if(!garden)return
  const [x,z,yaw]=garden.origin,c=Math.cos(yaw),s=Math.sin(yaw)
  const soil=row[2]*.1+12.64
  for(const [u,v,h] of garden.crowns.concat(garden.west)){
    const p=[sheet.x+x+.01*(u*c-v*s),sheet.z+z+.01*(u*s+v*c)]
    // Image-confirmed class 6 clumps supplement the class 5 returns.
    // Group the bed for distance fading so its back half does not
    // disappear while the front row still casts shadows.
    const before=b.crowns.length
    const strap=u%3===1,form=strap?'astelia':'hebe'
    const radius=Math.min(1.03,.19+h*.0075,Math.hypot(u-2750,v-2420)*.01-10.67)
    pot(b,p,soil,form,h*.01,radius,strap?[1.12,1.09,1.13]:[1.14,1.01,1.073],yaw+u*.27)
    if(before<b.crowns.length)b.crowns[before].bank=true
  }
}

// The eastern gallery is raised at its west end and open along
// the court. Check the same pier faces and setback as the mesh.
function eastAccess({posts,inset},u,v,r){
  if(u<58.95+r)return false
  for(const [a,b] of posts){
    const x=u-a,z=v-b
    const d=a>84?Math.max(Math.abs(x+z),Math.abs(x-z))*Math.SQRT1_2:Math.max(Math.abs(x),Math.abs(z))
    if(d<.394+r)return false
  }
  const rear=[46,-15.12,58.604,-15.147,58.548,-1.427,95.146,-1.427,...inset]
  if(within(rear,u,v))return false
  for(let i=2;i<inset.length;i+=2){
    if(nearSegment(u,v,inset[i-2],inset[i-1],inset[i],inset[i+1])<(r+.017)**2)return false
  }
  return true
}

export function villageAccess(m,x,z,r){
  const site=spanSite(m.r)
  if(site?.terrace){
    const {origin,axis:[c,t],front,piers,recess}=site.terrace
    const a=x-m.s.x-origin[0],b=z-m.s.z-origin[1]
    const u=a*c+b*t,v=b*c-a*t-front
    if(u>45.95-r)return eastAccess(site.terrace.east,u,v+front,r)
    return v<recess-r-.08&&!piers.some(p=>Math.max(Math.abs(u-p),Math.abs(v))<.467+r)
  }
  const port=site?.village?.port
  if(!port)return false
  const {o,axis:[c,t],posts}=port
  const a=x-m.s.x-o[0],b=z-m.s.z-o[1]
  const u=a*c+b*t,v=b*c-a*t
  // The main foyer is behind the narrow glazed link. A walker can
  // approach it from either side without clipping a square pier.
  if(v>1.29-r||v< -13.2||u<-.45||u>11.2)return false
  return !posts.some(([l,h])=>Math.max(Math.abs(u-l),Math.abs(v-h))<.416+r)
}
