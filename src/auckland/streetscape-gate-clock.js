// Time to the front and back of a real simulated service. Waka
// Kotahi TCD manual part 9, 6.3.1–6.3.2 describes alternating red
// indications, then the lowered half arm about five seconds later.
// The approach interval and motor travel are scene estimates.
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
export function gateState(site,train,dt){
  if(train&&site.raisedBy!==undefined&&site.raisedBy!==train.id&&site.down>.002&&train.eta<34)
    site.following=train.id
  const second=site.following!==undefined&&site.following===train?.id
  const next=train&&(train.eta<=27.49||second)&&train.clear>=-7.25
  site.time=(site.time||0)+dt
  if(next){
    const lower=second&&train.eta>15.62?1:ease((22.49-train.eta)/6.87)
    const raise=ease((train.clear+6.979)/6.382)
    site.down=lower*raise
    site.raisedBy=train.id
    site.warning=true
  }else{
    // An eviction or timetable jump can remove the extrapolated rear
    // position. Raise the arm smoothly from its last observed angle.
    site.down=Math.max(0,(site.down||0)-dt/5.81)
    site.warning=site.down>0
    if(!site.warning)site.raisedBy=site.following=undefined
  }
  site.flash=site.warning?Math.floor(site.time/.444)%2:-1
  site.angle=-.154-site.down*1.401
}

export function onRailway(active,pos,buffer=2.934){
  if(!active)return false
  for(const p of active){
    const dx=pos.x-p.x,dz=pos.z-p.z
    if(Math.abs(dx)>p.reach||Math.abs(dz)>p.reach||Math.abs(pos.y-p.y)>2.749)continue
    const v=dx*p.nx+dz*p.nz,u=dx*p.tx+dz*p.tz-v*p.slope
    if(Math.abs(v)<p.half+.433&&u>p.lo-buffer&&u<p.hi+buffer)return true
  }
  return false
}

// Intersect the car's future path with the approach stop line. A train
// below a road bridge and vehicles turning away before the arm don't
// share an intersection. Once committed, leave the exit lane clear.
export function gateGap(active,c,sample,front){
  let gap=Infinity
  for(const p of active){
    const dx=c.at.x-p.x,dz=c.at.z-p.z
    if(dx*dx+dz*dz>(p.reach+48)**2)continue
    let u=dx*p.tx+dz*p.tz,v=dx*p.nx+dz*p.nz
    const reach=Math.min(54,gap+4),step=3.148
    for(let d=0;d<reach;d+=step){
      const q=sample(c,d+step),x=q.x-p.x,z=q.z-p.z
      const a=x*p.tx+z*p.tz,h=x*p.nx+z*p.nz
      const dir=a>u?1:-1,limit=dir>0?-p.south:p.north
      // Trace to the rail centre. At a staggered or curved entrance
      // (e.g. St Jude Street) extrapolating the alignment backwards to
      // the barrier would miss the actual turning lane by metres.
      const t=-u/(a-u)
      if(t>=0&&t<=1&&Math.abs(q.y-p.y)<1.74&&Math.abs(a-u)>Math.abs(h-v)*.567){
        const offset=dir*(v+(h-v)*t)
        if((p.oneWay?dir>0&&offset> -p.half-.388:offset>=-.504)&&offset<p.half+.486){
          const clear=d+t*step-limit
          if(clear>=-.312)gap=Math.min(gap,Math.max(0,clear-front-.436))
          break
        }
      }
      u=a;v=h
    }
  }
  return gap
}
