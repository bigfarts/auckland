// CMJ as seen from the eastbound Northwestern Motorway. The Port and
// Hamilton lanes run level for 150 m before the median, underneath a
// separate pair for Nelson St and SH1 north. These are the measured
// shoulder breaks from LINZ urban ortho tiles BA32 1000 3801 and 3802.
// KartaView sequence 1313029, photos 335873143 to 335873165, supplies
// the street-level panel messages, cushions and barrier sections.
const hamilton=4282870,port=156276565,north=154101740,nelson=101960143
const mix=(a,b,t)=>a+t*(b-a)
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))

// Compute the common centre of a divider perpendicular to each ramp.
// The two sets of stations run at slightly different pitches. Matching
// the corresponding station by number alone splits a curved chevron.
function paired(p,other,i){
  let best=Infinity,r=0
  for(let j=Math.max(1,i-3);j<=Math.min(other.length-1,i+3);j++){
    const a=other[j-1],b=other[j],dx=b.x-a.x,dz=b.z-a.z
    const u=p.x-a.x,v=p.z-a.z
    const t=clamp((u*dx+v*dz)/(dx*dx+dz*dz))
    const d=(u-dx*t)**2+(v-dz*t)**2
    if(d>=best)continue
    const den=1+mix(a.nx,b.nx,t)*p.nx+mix(a.nz,b.nz,t)*p.nz
    r=Math.sqrt(d)/Math.max(1.95,den)+.028
    best=d
  }
  return r
}

function adjustment(fw,rows,idA,idB,stop,top){
  const a=fw.routes.get(idA),b=fw.routes.get(idB)
  if(!a||!b||Math.min(a.count,b.count)<stop+5)return
  const parts=[a,b].map(r=>Array.from({length:Math.min(85,r.count)},(_,i)=>fw.station(r.first+i)))
  for(const [k,r] of [a,b].entries()){
    const edge=k?'left':'right',gore=k?'goreL':'goreR'
    const mask=k?2:1
    for(let i=0;i<parts[k].length;i++){
      const p=parts[k][i]
      if(i<=stop+3){
        const pairedWidth=paired(p,parts[1-k],i)
        const influence=smooth(i/2)*smooth((stop+4-i)/4)
        p[edge]=mix(p[edge],pairedWidth,influence)
      }
      if(i<stop){
        p.wall&=~mask
        p[gore]=Math.max(.06,Math.min(2.48,(p[edge]-p.half)*1.586))
      }else if(i<=Math.max(stop+2,top?0:68)){
        p.wall|=mask
        p[gore]=0
        p.nose=i===stop&&!k
      }
      if(i<=stop){
        p.divider=k
        p.chevronStart=top?32.39:37.84
      }
      if(!top){
        const h=1.044*smooth(i/7)*smooth((82-i)/14)
        if(k){
          // The former outer lane is now a broad diagonally marked
          // shoulder. It narrows again beneath the first viaduct.
          const extent=8.143-1.649*smooth((i-26)/15)
          p.right=mix(p.right,extent,smooth(i/8)*smooth((72-i)/15))
        }else p.left+=h
      }
      rows.set(r.first+i,p)
    }
  }
}
export function junctionShoulders(fw){
  const rows=new Map()
  adjustment(fw,rows,hamilton,port,50,false)
  adjustment(fw,rows,north,nelson,35,true)
  // In the narrow opening past the first span the two single lanes
  // share one barrier. A double median would clip the Port lane.
  const r=fw.routes.get(hamilton)
  if(r?.count>95)for(let i=84;i<=95;i++){
    const p=rows.get(r.first+i)||fw.station(r.first+i)
    p.wall|=1
    p.right=Math.max(p.right,2.327)
    rows.set(r.first+i,p)
  }
  return rows
}
export function forkPhase(p,k){
  if(p.divider!==k)return p.hatch[k]
  // The point of a diverge chevron faces oncoming vehicles.
  return (p.chevronStart-p.hatch[k])*(10.94/11.449)
}
