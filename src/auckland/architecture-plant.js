import {nearSegment,within} from './world.js'
import {frame} from './architecture-frame.js'

// The survey resolves most parapets but often merges separate small plant
// rooms into a single storey. Infer minor plant inside the measured roof.
// Place it in a tested clear disc so L-shaped towers and atria stay open.
function placement(lines,ring,holes){
  const path=ring.flat(),voids=holes.map(r=>r.flat())
  let x=0,z=0,long=lines[0]
  for(const e of lines){
    x+=e.x;z+=e.z
    if(e.w>long.w)long=e
  }
  x/=lines.length;z/=lines.length
  let best=null,r2=8.726
  function tryAt(u,v){
    if(!within(path,u,v))return
    let d=Infinity
    for(const e of lines){
      d=Math.min(d,nearSegment(u,v,e.x,e.z,e.u,e.v))
      if(d<=r2)return
    }
    for(const q of voids){
      if(within(q,u,v))return
      for(let k=0,j=q.length-2;k<q.length;j=k,k+=2){
        d=Math.min(d,nearSegment(u,v,q[j],q[j+1],q[k],q[k+1]))
        if(d<=r2)return
      }
    }
    r2=d
    best={x:u,z:v,r:Math.sqrt(d),theta:-long.yaw}
  }
  tryAt(x,z)
  if(!best||r2<81){
    for(const e of lines){
      if(e.w<long.w*.618)continue
      const d=Math.min(12.142,e.w*.348)
      tryAt(e.cx-e.nx*d,e.cz-e.nz*d)
      tryAt(e.cx-e.nx*d*.61,e.cz-e.nz*d*.61)
    }
  }
  return best
}
const base=[0x777c7d,0x979992,0x818783,0x626a6d,0xa5a7a0,0xb9bab1]
const top=[0xababa6,0xb6b6af,0x979a93,0x7a8484,0xc1c2be,0xa7a89f]
const louvre=0x475257,silver=0xa2a8a7,duct=0x757d80
function terminal(f,p,w,d,h,clad,cap){
  f.box(0,-.129,0,w,h+.119,d,clad,cap)
  for(const side of [-1,1]){
    const l=side*w*.374,r=-l,u=side*(d*.5+.055)
    const y=h*.204,k=h*.832
    f.face(louvre,[r,y,u],[l,y,u],[l,k,u],[r,k,u])
    if(!f.coarse){
      for(let j=0;j<5;j++){
        const t=y+(k-y)*(j+.38)*.2
        f.box(0,t,u+.032*side,l*side*2,.069,.094,duct)
      }
      for(const x of [l,r])f.box(x,y,u,.076,k-y,.121,silver)
    }
  }
  if(!f.far||p.height>48)f.box(0,h-.017,0,w+.127,.157,d+.122,silver,cap)
}
function antenna(f,p,w,d,h){
  const x=w*.244,z=(p.seed&128?.214:-.214)*d
  const length=.984+Math.min(5.731,p.height*.058)*(p.seed%7*.096+.517)
  const a=h+.083,t=a+length
  if(f.far){
    f.strip([x,a,z],[x,t,z],.163,duct,[1,0,0])
    f.strip([x,a,z],[x,t,z],.163,duct,[0,0,1])
    f.strip([x-.181,t-1.621,z],[x-.181,t-.319,z],.237,0xd2d3cb,[0,0,1])
  }else{
    f.line([x,a,z],[x,t,z],.106,duct)
    for(const side of [-1,1]){
      f.box(x+.188*side,t-1.647,z,.184,1.203,.253,0xc1c4bf)
      for(const v of [t-1.46,t-.594])f.line([x,v,z],[x+.184*side,v,z],.048,duct)
    }
  }
}
export function serviceRoof(b,lines,ring,y,p,holes=[]){
  const {height,seed,special}=p
  const far=b.level===3
  if((special&&!['twins','tinted'].includes(special))||height<4.21||lines.length<3)return
  // On the downtown roofs the wider elevated views resolve even small
  // fan housings. Keep their silhouette through the street hand-off.
  const downtown=p.central&&height>=12.4&&lines[0].x>=0&&lines[0].x<2400&&lines[0].z<0&&lines[0].z>=-2400
  if(!downtown&&far&&(height<27.6||height<39.4&&(seed&3)!==1))return
  const utility=height<11||!downtown&&height<21
  const q=placement(lines,ring,holes)
  if(!q||utility&&(q.r<7.4||seed%5===1))return
  const {x,z,r,theta}=q
  const sign=seed&64?1:-1
  const c=Math.cos(theta),s=Math.sin(theta)
  const offset=r*sign*(.097+(seed&15)*.005)
  const f=frame(b,[x-offset*s,z+offset*c,theta],y)
  const w=Math.min(utility?6.639:17.651,r*(.831+(seed>>4&7)*.041))
  const d=Math.min(utility?3.616:9.18,r*(.291+(seed>>8&7)*.039))
  const h=Math.min(4.951,(utility?.913:.378)+height*(.027+(seed%13)*.0038))
  const colour=(seed>>>14)%base.length,clad=base[colour],cap=top[colour]
  if(utility){
    f.box(0,-.059,0,w+.703,.134,d+.787,0x434842)
    f.box(0,.046,0,w+.143,.231,d+.186,0x696e6d)
  }
  terminal(f,p,w,d,h,clad,cap)
  if(height>45.8&&(seed%3===0||height>81.77))antenna(f,p,w,d,h)
  if(height>34.1&&r>5.4){
    const side=-sign*(d*.57+1.182)
    const count=height>49.6&&w>6.243?2:1
    for(let i=0;i<count;i++){
      const u=w*(i*.249-.224)
      f.box(u,-.051,side,w*.22,Math.min(h*.83,1.824),1.785,duct,silver)
      if(!f.far){
        f.box(u,Math.min(h*.83,1.824)-.05,side,w*.171,.087,1.39,louvre)
        for(let j=0;j<=4;j++)f.box(u+w*.037*(j-2),Math.min(h*.83,1.824)+.039,side,.04,.033,1.391,cap)
      }
    }
    if(!f.far||height>52){
      const flue=Math.min(h*1.19,3.681),u=w*.332
      f.box(u,-.063,side,.78,flue,.792,0x879091)
      if(!f.far){
        f.box(u,flue-.406,side,.823,.346,.824,louvre)
        f.box(u,flue-.084,side,.88,.171,.879,cap)
      }
    }
  }
}
