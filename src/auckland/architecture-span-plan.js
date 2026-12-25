import {spanPages} from './architecture-span-data.js'
import {countedPlan} from './architecture-counted-floors.js'

const sites=new Map()
for(const page of Object.values(spanPages))for(const site of page.sites)sites.set(site.source[0],site)

export function spanSite(r){
  const site=sites.get(r[0])
  if(site&&JSON.stringify(r)===JSON.stringify(countedPlan(site,r[5])))return site
}

// The garden worker owns foliage by the root location. Re-check
// the updated roof on the same sheet before growing anything on it.
export function spanPlants(b,pot){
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

export function villageAccess(m,x,z,r){
  const site=spanSite(m.r)
  if(site?.terrace){
    const {origin,axis:[c,t],front,piers,recess}=site.terrace
    const a=x-m.s.x-origin[0],b=z-m.s.z-origin[1]
    const u=a*c+b*t,v=b*c-a*t-front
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
