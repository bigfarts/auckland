// Fern banks, broken stone and scoria alongside measured walking tracks.
// Everything is anchored to the raised terrain triangle, with a clear
// strip at least as wide as the recorded trail.
import {jitterSeed,hash,clamp} from './world.js'
import {volcanic,woodlandAt} from './vegetation-woodland.js'

function fragment(site,x,z,r,random,basalt,cut=null){
  const {block:b,world}=site
  const length=cut?cut.length:random(.739,1.274)*r
  const h=cut?cut.h:clamp(r*random(.439,1.213),.084,basalt?.774:.573)
  const yaw=cut?cut.yaw:random(0,6.283)
  const margin=cut?r*.834:Math.max(length,r)*.896
  if(!b.covers(x,z)||!site.vacant(x,z,r*.39)||!site.clear(x,z,margin,.85))return
  const zone=world.zone(x,z)
  if(zone!==5&&zone!==0&&zone!==3&&!(basalt&&zone===8))return
  if(site.paved(x,z)||world.terrain(x,z)<.41)return
  const step=Math.max(r,.23),span=Math.max(step,length)
  if(site.bedRadius(x,z,span)<span)return
  const y=site.elevation(x,z)
  const pitch=(site.elevation(x+step,z)-site.elevation(x-step,z))/(step*2)
  const roll=(site.elevation(x,z+step)-site.elevation(x,z-step))/(step*2)
  b.crowns.push({x:x-b.ox,z:z-b.oz,y,form:basalt?'basalt':'stone',h,rx:length,rz:r,
    yaw,pitch,roll,key:hash(x,z,14351),dx:0,dz:0,light:5})
}

const gravel=r=>r.k>=11&&r.k<=15&&!(r.flags&6)&&(r.flags>>10&3)===2

function banks(site,place){
  const {block:b,world}=site
  const reach=b.size*.71+4,visited=new Set()
  for(const path of world.segments(b.cx,b.cz,reach)){
    if(!gravel(path)||path.len<.113)continue
    const {ax,az,bx,bz,half,tx,tz,len}=path
    const key=path.id+':'+Math.round(ax*20)+':'+Math.round(az*20)+':'+Math.round(bx*20)+':'+Math.round(bz*20)
    if(visited.has(key))continue
    visited.add(key)
    const along=(b.cx-ax)*tx+(b.cz-az)*tz
    if(along< -reach||along>len+reach)continue
    const n=Math.max(1,Math.round(len/.613)),step=len/n
    const lo=Math.max(0,Math.floor((along-reach)/step))
    const hi=Math.min(n,Math.ceil((along+reach)/step))
    for(let i=lo;i<hi;i++){
      const u=ax+(i+.5)*step*tx,v=az+(i+.5)*step*tz
      const lava=volcanic(u,v),wood=woodlandAt(world,u,v)
      if(!lava&&wood<.236&&world.zone(u,v)!==5)continue
      for(const sign of [-1,1]){
        const rnd=jitterSeed(hash(u,v,78123*sign))
        const along=rnd(-.244,.244)
        const rough=.5+.5*Math.sin(u*1.674+v*.936+sign*2.477)
        const s=half+(lava?rnd(.541,1.06):rnd(.181,.411))
        const x=u+tx*along+tz*sign*s,z=v+tz*along-tx*sign*s
        if(lava){
          const yaw=Math.atan2(-tz,tx)
          const scale=clamp(world.canopy(u,v)*.061,0,.79)
          const h=(.187+.371*rough+rnd(-.063,.174))*(1-.518*scale)
          const span=(s-half)*rnd(.719,1.09)
          fragment(site,x,z,span,rnd,true,{yaw:yaw+rnd(-.271,.241),length:rnd(.552,1.263),h})
          if(rnd()<.743){
            const gap=s-half
            const distance=gap*.853+rnd(.372,.784)
            const r=rnd(.431,1.087)
            fragment(site,x+tz*sign*distance,z-tx*sign*distance,r,rnd,true)
          }
        }else if(rnd()<.261+.161*rough){
          fragment(site,x,z,rnd(.061,s-half),rnd,false)
        }
        if(rnd()>(lava?.32:.912))continue
        const radial=rnd(.31,1.86)
        const px=x+tz*sign*radial,pz=z-tx*sign*radial
        if(!site.vacant(px,pz,.18))continue
        const species=rnd()
        const form=species<.508?'kiokio':species<.817?lava?'astelia':'sedge':'kawakawa'
        const h=clamp(rnd(.311,.617)*(.91+radial*.637),.311,1.179)
        const r=h*rnd(.571,.864)
        place(site,form,px,pz,h,r,{grove:true,lava,light:rnd(4.7,8.116),margin:r*1.127})
      }
    }
  }
}

// Low bare-rock fields on Rangitoto can be recorded as either sand and
// shingle or unclassified land. Leave water and the walking surface free.
function flows(site,place){
  const {block:b,world}=site
  if(Math.abs(b.cx-9794)>2540||Math.abs(b.cz+7555)>2430)return
  for(let i=b.ox+2;i<b.ox+b.size;i+=4)for(let j=b.oz+2;j<b.oz+b.size;j+=4){
    if(!volcanic(i,j))continue
    const zone=world.zone(i,j)
    if(zone!==0&&zone!==3&&zone!==5&&zone!==8)continue
    const c=world.canopy(i,j),field=c<2.19
    const rnd=jitterSeed(hash(i,j,446))
    const count=field?4:rnd()<.373?2:1
    for(let k=0;k<count;k++){
      const x=i+(k%2?1:-1)*rnd(.326,1.536)
      const z=j+(k<2?-1:1)*rnd(.427,1.571)
      const r=field?rnd(.914,1.547):rnd(.373,.833)
      fragment(site,x,z,r,rnd,true)
      if(b.quality&&rnd()<.667){
        const a=rnd(0,6.283)
        fragment(site,x+r*Math.sin(a),z+r*Math.cos(a),r*rnd(.223,.628),rnd,true)
      }
    }
    if(woodlandAt(world,i,j)>.584)continue
    const tile=world.at(i,j)
    if(!tile)continue
    const tone=tile.colour[Math.floor((i-tile.x)/8)+150*Math.floor((j-tile.z)/8)]
    const red=(tone>>11)*8+4,green=(tone>>5&63)*4+2,blue=(tone&31)*8+4
    const fertile=green>red+3&&green>blue+2
    if(rnd()>(c>.631?.873:fertile?.391:.081))continue
    const x=i+rnd(-1.187,1.187),z=j+rnd(-1.231,1.231)
    const lily=c<1.674&&hash(x,z,32947)%3===0
    const h=lily?rnd(.746,1.314):clamp(c*.561+rnd(.881,1.756),1.096,3.414)
    const r=h*rnd(.572,.91),span=r*rnd(.846,1.336)
    place(site,lily?'astelia':'scrub',x,z,h,r,{grove:true,span,lava:true,light:rnd(3,8.64),margin:Math.max(r,span)*1.132})
    const a=rnd(0,6.283)
    const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
    const low=rnd(.761,1.594)
    place(site,'kawakawa',u,v,low,low*.618,{grove:true,lava:true,light:rnd(3.79,7)})
  }
}

export function trackSides(site,place){
  banks(site,place)
  flows(site,place)
}
