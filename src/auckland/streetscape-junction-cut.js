import {surfaceAt} from './archive.js'

// The CMJ carries SH1 and three ramps below the northbound viaducts
// and the Lightpath at K Road. The surface survey includes those decks.
// Recover the open lower level from the actual graded carriageways.
// KartaView 345088703, 352477421 and 338668451–338668465 show the
// openings and bridge bearings. See also Engineering New Zealand,
// Auckland Motorways, "Newton Gully and Karangahape Road".
const cache=new WeakMap()
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const lower=[154101751,154101748,154101743,119020523]
const end=286,start=53

export function junctionRamp(id){
  return id===154101751||id===154101748||id===154101743
}

// The east side of each lower ramp varies in width by over a metre
// either side of the changes in crossfall. Interpolate both edges.
function section(fw,route,z){
  const p=cache.get(fw).get(route.id)
  if(!p||z<Math.min(p[0].z,p.at(-1).z)||z>Math.max(p[0].z,p.at(-1).z))return
  const forward=p.at(-1).z>p[0].z
  let i=0
  while(i+2<p.length&&(forward?p[i+1].z<z:p[i+1].z>z))i++
  const a=p[i],c=p[i+1],t=clamp((z-a.z)/(c.z-a.z))
  const nx=mix(a.nx,c.nx,t)
  const x=mix(a.x,c.x,t)
  const l=x-mix(a.right,c.right,t)/nx,r=x+mix(a.left,c.left,t)/nx
  const bank=nx*mix(a.bank,c.bank,t)
  return {x,y:mix(a.y,c.y,t)-.263,bank,lo:Math.min(l,r),hi:Math.max(l,r)}
}
function level(seg,x){
  return seg.y+seg.bank*(x-seg.x)
}

export function junctionBank(fw,s,put){
  if(!fw||!lower.every(id=>fw.routes.has(id)))return
  if(!cache.has(fw)){
    const map=new Map()
    for(const id of lower){
      const r=fw.routes.get(id)
      map.set(id,Array.from({length:r.count},(_,i)=>fw.station(i+r.first)))
    }
    cache.set(fw,map)
  }
  exitBank(fw,put)
  underpassBanks(fw,put)
  const rows=s.junctionRows=[]
  let prev=null
  for(let z=end;z>=start;z--){
    const lanes=lower.map(id=>section(fw,fw.routes.get(id),z)).filter(Boolean)
    if(lanes.length<2)continue
    const west=lanes[0]
    const x=west.lo-1.646-7.43*smooth((97-z)/44)-2.26*smooth((z-262)/24)
    const strength=smooth((z-start)/9)*smooth((end-z)/15)
    const hi=surfaceAt(s,x-2.24,z),lo=level(west,x)
    rows[z]={x,lanes,strength}
    // Keep both equal-height endpoints on the untouched grid so the
    // last cut tapers into each existing approach embankment.
    const p={x:x+.00217,z:z+.00073,strength,hi:Math.max(lo,hi),lo,u:0}
    if(prev){
      const dx=p.x-prev.x,dz=p.z-prev.z,len=Math.hypot(dx,dz)
      p.u=prev.u+len
      put({a:prev,b:p,dx,dz,len,nx:dz/len,nz:-dx/len,spec:'concrete',junction:true})
    }
    prev=p
  }
}

function below(row,x,h){
  if(!row||x<=row.x)return h
  const lanes=row.lanes,east=lanes.at(-1)
  if(x>east.x+1)return h
  let y=level(east,x)
  for(let i=0;i<lanes.length;i++){
    const r=lanes[i]
    if(x>r.hi)continue
    if(x>r.lo||!i)y=level(r,x)
    else{
      const a=lanes[i-1]
      y=mix(level(a,x),level(r,x),smooth((x-a.hi)/(r.lo-a.hi)))
    }
    break
  }
  return mix(h,y,row.strength*smooth((east.x+1-x)/4.1))
}
export function junctionFloor(s,x,z,h){
  if(!s.junctionRows||x<504||x>633||z<start||z>end)return h
  const k=Math.floor(z),rows=s.junctionRows
  return mix(below(rows[k],x,h),below(rows[k+1],x,h),z-k)
}


// The uphill connector sits on a retained strip above the lane towards
// Hamilton. KartaView 335873147–161 and 381084022 show the downstand
// behind the flax planting, starting below the gantry and disappearing
// into the tree cover. The abutting station pair shares the same joint.
function exitBank(fw,put){
  let previous
  for(const [id,start,end] of [[24502263,15,36],[101960143,0,39]]){
    const r=fw.routes.get(id)
    if(!r)return
    for(let i=start;i<=Math.min(end,r.count-1);i++){
      const a=fw.station(r.first+i),offset=a.right+.047
      const x=a.x-a.nx*offset,z=a.z-a.nz*offset
      const hi=a.y-a.bank*offset-.224
      const lo=43.593+.575*smooth((457-x)/23)+2.35*smooth((x-483)/38)
      const strength=smooth((x-392)/18)*smooth((524-x)/19)
      const b={x,z,hi,lo,strength,u:0}
      if(previous){
        const dx=x-previous.x,dz=z-previous.z,len=Math.hypot(dx,dz)
        if(len<.027)continue
        b.u=previous.u+len
        put({a:previous,b,dx,dz,len,nx:dz/len,nz:-dx/len,spec:'ramp'})
      }
      previous=b
    }
  }
}

// Between the Hamilton and Port fork and the southern motorway the
// ramp-to-ramp overbridges sit on square concrete wing walls. The
// survey samples the treetops at the ends as steep grassy ramps.
// Fit both abutments parallel to the lower carriageways and bear the
// wing tops against the actual soffits. KartaView 335873161–171.
function underpassBanks(fw,put){
  for(const [id,begin,end,d,top,rise] of [
    [4282870,77,90,5.324,49.012,.089],
    [1017529092,0,13,-6.981,48.294,.079],
    [4282870,96,103,9.43,51.259,.043],
    [1017529092,29,36,-9.422,50.628,-.051]
  ]){
    const r=fw.routes.get(id)
    if(!r||r.count<=end)continue
    let a
    for(let i=begin;i<=end;i++){
      const p=fw.station(r.first+i),x=p.x+p.nx*d,z=p.z+p.nz*d
      const hi=top+rise*(i-(begin+end)*.5)
      const strength=smooth((i-begin)/2)*smooth((end-i)/2)
      const b={x,z,hi,lo:p.y+d*p.bank-.205,strength,u:0}
      if(a){
        const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
        b.u=a.u+len
        const m=Math.sign(d)/len
        put({a,b,dx,dz,len,nx:m*dz,nz:-m*dx,spec:'abutment'})
      }
      a=b
    }
  }
}
