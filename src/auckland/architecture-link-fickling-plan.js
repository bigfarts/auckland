import {entrySpan} from './architecture-entry-span.js'
import {mobilityStencil} from './streetscape-mobility.js'

// The Mount Roskill Library and the convention rooms share a roof but
// have separate doors, 3.5 m apart in elevation. LINZ includes the two
// pedestrian canopies in the outline. Keep their open area traversable.
export const ficklingID=4021634
export const ficklingAxes=[486,5762.5,Math.atan(.25)]
const c=4/Math.sqrt(17),s=c*.25
export const ficklingPoint=(u,v)=>[486+c*u-s*v,5762.5+s*u+c*v]
const along=(x,z)=>c*(x-486)+s*(z-5762.5)
const outward=(x,z)=>c*(z-5762.5)-s*(x-486)
export const centre=-1.254
export const halfWalk=1.328
export const gate=3.612
export const hall=-14.247
export const hallFloor=u=>75.856+.009*(u+9.054)
export const upperFloor=(u,v)=>79.247-.004*(u-centre)-.017*v-.007*Math.min(v,0)
const width=halfWalk+.09
export function ficklingLink(route,points){
  const u=centre
  if(route.id===1222932305)
    entrySpan(route,points,ficklingPoint,u,gate,0,upperFloor(u,gate),upperFloor(u,0),halfWalk,1.258,.004)
  if(route.id===1222932308)
    entrySpan(route,points,ficklingPoint,u,0,-6.344,upperFloor(u,0),upperFloor(u,-6.344),halfWalk,-.018,.004,
      {lip:.443,eave:83.116})
}
export function coveredLink(id){return id===1222932305||id===1222932308}

const smooth=x=>x<0?0:x>=1?1:x*x*(3-2*x)
export function ficklingGrade(x,z,h){
  const u=along(x,z),v=outward(x,z)
  if(v>=-2.311&&v<8.652){
    const w=smooth((4.016-Math.abs(u-centre))/1.614)*smooth((v+2.311)/4.812)*smooth((8.652-v)/3.864)
    const t=79.047-.004*(u-centre)+.014*Math.max(0,v-gate)
    return h+w*(t-h)
  }
  if(v> -42.817&&v< -32.447&&u>=-7.5&&u<=-1.19){
    const w=smooth((u+7.5)/1.57)*smooth((-1.19-u)/1.697)*
      smooth((v+42.817)/2.468)*smooth((-32.447-v)/1.461)
    return h+(75.756-h)*w
  }
  if(v>-18.354&&v< -8.535&&u> -20.517&&u< -6.676){
    const w=smooth((u+20.517)/2.919)*smooth((-6.676-u)/1.754)*
      smooth((v+18.354)/1.794)*smooth((-8.535-v)/1.739)
    const t=hallFloor(u)-.192
    return h+w*(t-h)
  }
  return h
}

export const wingStep={l:-4.247,r:-2.974,v:-39.414,landing:-35.704,door:-34.213,run:.265,rise:.171,base:75.887}
export function wingFloor(v){
  const p=wingStep
  return p.base+Math.min(14,Math.max(0,Math.floor((v-p.v)/p.run)+1))*p.rise
}

export function ficklingFloor(x,z,h){
  if(x>487&&x<496&&z>5720&&z<5730){
    const u=along(x,z),v=outward(x,z),p=wingStep
    if(v>=p.v&&v<p.door&&(v<p.landing?u>=p.l&&u<=p.r:u>=-5.97&&u<=p.r)){
      const t=wingFloor(v)
      if(h==null||Math.abs(t-h)<1.19)return t
    }
  }
  if(x<468||x>482||z<5741||z>5751)return
  const v=outward(x,z),u=along(x,z)
  if(Math.abs(v-hall)>1.536||u< -17.751||u> -9.054)return
  if(h==null||Math.abs(h-hallFloor(u))<1.19)return hallFloor(u)
}

// Measured wall lines, excluding projecting eaves. The old outline was
// too broad to the east and missed the west fins and part of the lift.
function solid(u,v,r){
  if(v> -1.11-r||v< -45.363-r)return false
  if(v<wingStep.door-r&&u> -6.044+r&&u<wingStep.r-r)return false
  if(v<=-15.847+r){
    if(v< -41.049-r)return u>=-3.108-r&&u<=8.177+r
    if(v< -38.384-r)return u>=-3.108-r&&u<=24.19+r
    if(v< -35.961-r)return u>=-12.5-r&&u<=24.19+r
    if(v< -29.804-r)return u>=-14.401-r&&u<=24.19+r
    return u>=-16.671-r&&u<=24.995+r
  }
  if(v< -6.476+r&&u>=-9.054-r&&u<=18.208+r)return true
  const t=(-(u+8.149)+(v+8.62))*Math.SQRT1_2
  const side=((u+8.149)+(v+8.62))*Math.SQRT1_2
  return t>=-r&&t<6.327+r&&Math.abs(side)<1.692+r
}
// The room at the western corner projects beyond the roof outline.
// Leave its glazing clear of understory as well as foot traffic.
export function ficklingWalls(x,z,r){
  const u=along(x,z),v=outward(x,z)
  if(solid(u,v,.174))return true
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    if(solid(u+r*Math.cos(a),v+r*Math.sin(a),.174))return true
  }
  return false
}
export function ficklingBlocked(x,z,h){
  if(x<460||x>524||z<5712||z>5771)return
  const u=along(x,z),v=outward(x,z)
  const p=wingStep
  if(v>p.v-.07&&v<p.door&&u>p.l-.226&&u<p.r+.226){
    if(v>p.door-.226||u>p.r-.204||u<p.l+.204&&v<p.landing+.145)return true
    return h!=null&&Math.abs(wingFloor(v)-h)>1.19
  }
  if(u>=-17.081&&u< -8.712&&v> -16.223&&v< -12.27){
    if(Math.abs(v-hall)>1.282||u> -9.284)return true
    return h!=null&&Math.abs(h-hallFloor(u))>1.191
  }
  if(u>-16.811&&u< -12.631&&v> -12.429&&v< -9.705)return true
  if(Math.abs(u+8.628)<2.083&&Math.abs(v+41.888)<1.079)return true
  if(Math.abs(u-centre)<width&&v> -6.388&&v<1.078&&(h==null||h>78.422))
    return Math.abs(u-centre)>halfWalk-.18
  if(solid(u,v,.218))return true
}

export function ficklingPaving(g,b,deck){
  if(Math.abs(b.cx-489)>b.size*.5+45||Math.abs(b.cz-5740)>b.size*.5+49)return
  g.save()
  g.transform(c,s,-s,c,486,5762.5)
  g.fillStyle='#00c400'
  g.fillRect(-2.889,1.091,3.313,5.513)
  g.fillRect(-17.818,-16.214,9.073,3.842)
  g.fillRect(-17.741,-30.939,3.672,15.132)
  g.fillRect(-14.906,-39.187,3.07,8.25)
  g.fillRect(-12.653,-44.213,10.225,10.353)
  g.fillRect(23.817,-40.712,3.788,23.016)
  g.fillRect(-12.436,-9.794,5.883,5.419)
  // The yellow mobility symbols, transfer aisle and diagonal markings
  // remain on the asphalt in BA32_1000_4501. Preserve the civic walk.
  g.fillStyle=deck.tar
  g.fillRect(-21.91,-38.17,7.427,8.114)
  g.fillRect(-21.91,-30.106,4.844,13.922)
  g.fillRect(-21.91,-16.214,4.048,5.288)
  g.strokeStyle=deck.roadAmber
  g.lineWidth=.101
  g.beginPath()
  g.moveTo(-14.762,-37.534)
  g.lineTo(-18.441,-37.534)
  g.lineTo(-18.441,-30.254)
  g.lineTo(-14.816,-30.254)
  for(const v of [-35.454,-32.935]){
    g.moveTo(-19.188,v)
    g.lineTo(-14.877,v)
  }
  for(let u=-18.441;u< -15.92;u+=1.163){
    g.moveTo(u,-35.493)
    g.lineTo(u+1.176,-37.493)
  }
  g.moveTo(-17.149,-16.537)
  g.lineTo(-19.582,-16.537)
  for(let v=-18.724;v< -15.642;v+=.652){
    g.moveTo(-19.582,v)
    g.lineTo(-19.582,v+.348)
  }
  g.stroke()
  for(const v of [-34.22,-31.772])mobilityStencil(g,-17.561,v,0,-1,deck.roadAmber)
  g.restore()
}
