import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {elevationUV} from './architecture-elevation.js'
import {roomUV} from './architecture-survey-wall.js'

// A panel keeps its measured outer dimensions. The sash sits at the
// back of the opening. Split lights can change count across a transom.
function insert(w,q,f,l,r,sill,head,back,jamb){
  const {b,p,pos,fill,band}=w
  const width=r-l,h=jamb-sill,mid=(l+r)*.5
  const frame=p.frame,dark=shade(frame,.54)
  const tint=f.door?0x373837:f.stock!=null?0x3d4241:0x343d42
  const count=f.below
  // Explicit shop and lobby inventories stay with their own openings.
  const tex=f.stock!=null?elevationUV(16+f.stock,p.salt+f.i,1,count):
    roomUV(p.salt+f.i,width,head-sill,p)
  b.face('urbanGlass',tint,pos(l,sill,back),pos(r,sill,back),pos(r,head,back),pos(l,head,back),
    tex,[.54,.54,.827,.827])
  if(b.level>=2)return
  const close=w.close,depth=back+.039,thick=f.door?.069:q.splayed?.058:.041
  const mullion=(x,lo,hi,t)=>{
    if(hi-lo<.025)return
    const a=x-t*.5,c=x+t*.5
    fill(a,c,lo,hi,depth,frame,'paint')
    if(!close)return
    for(const u of [a,c]){
      const z=u===a?back:depth,s=u===a?depth:back
      w.poly([[u,lo,z],[u,lo,s],[u,hi,s],[u,hi,z]],dark,0,'paint')
    }
  }
  const rail=(y,t)=>band(l,r,y-t*.5,y+t*.5,depth+.009,back,frame,false,close)
  const split=f.transom??(f.door?Math.min(jamb,sill+2.119):sill+f.split*h)
  const hasUpper=split<jamb-.18
  for(let k=0;k<=count;k++){
    const x=l+width*k/count
    mullion(x,sill,hasUpper?split:jamb,thick)
  }
  const above=f.above
  if(hasUpper||head>jamb+.02){
    for(let k=0;k<=above;k++){
      const v=k/above
      const rise=(head-jamb)*Math.sqrt(Math.max(0,1-(2*v-1)**2))
      mullion(l+width*v,hasUpper?split:jamb,jamb+rise,thick)
    }
  }
  rail(sill+.025,.051)
  rail(jamb-.021,.043)
  if(hasUpper)rail(split,f.door?.089:.057)
  if(f.rows>2)rail(sill+h*.31,.043)
  if(f.paired){
    // Nested leaves and their fanlight share one opening in the wall.
    const [,centre,span]=f.paired,step=span*.5
    const x=centre-step,y=centre+step
    fill(x,y,sill,split,depth+.013,0x302825,'paint')
    for(const u of [x,centre,y])fill(u-.03,u+.03,sill,split,depth+.029,p.trim,'paint')
    if(close)for(let k=0;k<2;k++){
      const a=x+k*step+.15,c=a+step-.3
      for(let j=0;j<3;j++){
        const lo=sill+.196+j*(split-sill-.212)/3,hi=lo+(split-sill-.212)/3-.126
        fill(a,c,lo,hi,depth+.03,p.trim,'paint')
        fill(a+.036,c-.036,lo+.036,hi-.036,depth+.044,0x312928,'paint')
      }
    }
  }
  if(f.door&&close){
    if(!f.paired)fill(l,r,sill,sill+.153,depth+.011,frame,'paint')
    const centre=f.paired?.[1]??mid
    for(const s of [-1,1])w.bar(centre+.098*s,sill+.774,centre+.098*s,sill+1.173,depth+.12,.029,0xb8b4a4)
  }
}

// Nested rings follow the observed elliptical arch and its spring line.
// Build each return only once, with a voussoir above the crown.
function archivolt(w,f,profile){
  const {p,band,poly}=w
  const [width,projection,key]=profile
  const y=f.head-f.rise,u=f.u,r=(f.r-f.l)*.5
  const steps=w.close?16:10
  const edge=(i,d,z)=>{
    const t=Math.PI*i/steps
    return [u-(r+d)*Math.cos(t),y+(f.rise+d)*Math.sin(t),projection*z]
  }
  const shadow=shade(p.body,.58)
  for(const [a,c,d,h,col] of [[.094,.36,.13,.51,p.body],[.36,.46,.51,.8,p.trim],
    [.46,.51,.8,.23,shadow],[.51,.61,.23,.88,p.trim],[.61,.66,.88,.12,shadow],
    [.66,.904,.12,.7,p.body],[.904,1,.7,.08,p.trim]]){
    if(!w.close&&a>.36)break
    for(let i=1;i<=steps;i++)poly([
      edge(i-1,a*width,d),edge(i,a*width,d),edge(i,c*width,h),edge(i-1,c*width,h)
    ],col,0,'paint')
  }
  const b=f.head+.013,t=f.head+key
  poly([[u-.218,b],[u+.218,b],[u+.369,t],[u-.369,t]],p.body,projection,'paint')
  band(u-.166,u+.166,b,t+.076,projection+.069,projection,p.trim)
}

function panel(w,q,f){
  const {b,p,band,fill}=w
  const {l,r,sill,head,rise=0}=f,span=r-l
  if(f.infill){
    const shutter=f.infill==='shutter'
    fill(l,r,sill,head,0,shutter?0x393a3c:f.infill==='green'?0x909e74:0x53899d,'paint')
    if(shutter&&w.close)for(let y=sill+.033;y<head-.016;y+=.092)
      fill(l,r,y,y+.019,.008,0x565856,'paint')
    return
  }
  // A projecting bay has returns and a leaded top and lower sill.
  const nose=f.bay?.306:0
  if(nose){
    for(const u of [l,r]){
      const d=u===l?0:nose,a=nose-d
      w.poly([[u,sill,d],[u,sill,a],[u,head,a],[u,head,d]],p.frame,0,'paint')
    }
    for(const y of [sill,head])band(l,r,y-.031,y+.027,nose,0,p.frame,true,true)
  }
  const [left,depthRatio,right,drop]=q.splayed??[]
  const splay=q.splayed&&f.upper?[span*left,span*right,drop]:null
  const border=rise?.095:0
  const depth=splay?Math.min(1.068,span*depthRatio):f.recess?.539:f.door?.231:f.bay?.11:.154
  w.window(l,r,sill,head,{
    depth,rise,edge:border,splay,offset:nose,
    insert:(...args)=>insert(w,q,f,...args)
  })
  if(b.level>=2)return
  if(!f.door&&!q.ribbed){
    const w0=splay?.033:.074
    band(l-.043,r+.043,sill-w0,sill+.009,nose+w0,nose-depth,p.trim,true,w.close)
  }
  if(rise){
    for(const x of [l-border,r])fill(x,x+border,sill,head-rise,.033,p.trim,'paint')
    const u=(l+r)*.5
    if(q.architrave)archivolt(w,f,q.architrave)
    else if(w.close)band(u-.115,u+.115,head-.047,head+.123,.084,.013,p.trim)
  }
}

// The input sections may meet at a parapet step or triangular gable.
// Split intervals at every jamb and preserve the exact cut lines of the
// roof and the canopy, including across a continuous row of openings.
const lerp=(a,b,t)=>a+t*(b-a)
function heights(s,u){
  const t=clamp((u-s.a)/(s.b-s.a),0,1)
  return [lerp(s.low0,s.low1,t),lerp(s.y0,s.y1,t)]
}

// Split the outer skin at a photographed parapet, leaving the laser
// roof intact behind it. Carry the original soffit through each cut.
function parapet(w,parts,profile){
  if(!profile)return parts
  const result=[],rear=-.337,left=profile[0][0],right=profile.at(-1)[0]
  const crest=u=>{
    for(let i=1;i<profile.length;i++){
      const [a,l]=profile[i-1],[b,r]=profile[i]
      if(u<=b+.01)return lerp(l,r,clamp((u-a)/(b-a),0,1))
    }
  }
  for(const s of parts){
    const cuts=[s.a,...profile.map(t=>t[0]).filter(u=>u>s.a+.01&&u<s.b-.01),s.b]
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i]
      const [low0,l]=heights(s,a),[low1,r]=heights(s,b)
      const on=a>=left-.01&&b<=right+.01
      const y0=on?Math.max(crest(a),l):l,y1=on?Math.max(crest(b),r):r
      result.push({a,b,low0,low1,y0,y1})
      if(y0<=l&&y1<=r)continue
      w.poly([[b,r-.15,rear],[a,l-.15,rear],[a,y0,rear],[b,y1,rear]])
      w.poly([[a,y0],[b,y1],[b,y1,rear],[a,y0,rear]])
      if(Math.abs(a-left)<.011||Math.abs(a-parts[0].a)<.002)
        w.poly([[a,l-.03,rear],[a,l-.03],[a,y0],[a,y0,rear]])
      if(Math.abs(b-right)<.011||Math.abs(b-parts.at(-1).b)<.002)
        w.poly([[b,r-.03],[b,r-.03,rear],[b,y1,rear],[b,y1]])
      if(w.b.level<2){
        w.bar(a,y0,b,y1,.031,.121,w.p.trim)
        w.bar(a,y0-.123,b,y1-.123,.052,.076,w.p.body)
      }
    }
  }
  return result
}

function supported(parts,f){
  let lo=-Infinity,hi=Infinity
  for(const s of parts){
    const left=Math.max(f.l,s.a),right=Math.min(f.r,s.b)
    if(right-left<.00001)continue
    for(const u of [left,right]){
      const [a,b]=heights(s,u)
      lo=Math.max(a,lo)
      hi=Math.min(b,hi)
    }
  }
  if(!Number.isFinite(lo)||!Number.isFinite(hi))return false
  if(f.head>hi+.32||f.sill<lo-.24)return false
  f.head=Math.min(f.head,hi-.04)
  f.sill=Math.max(f.sill,lo+.01)
  if(f.rise)f.rise=Math.min(f.rise,f.head-f.sill-.08)
  return f.head-f.sill>.17
}

function masonry(w,parts,frames,plinth){
  for(const s of parts){
    const cuts=frames.filter(f=>f.r>s.a+.00001&&f.l<s.b-.00001)
    const ends=[s.a,s.b]
    for(const f of cuts)ends.push(Math.max(s.a,f.l),Math.min(s.b,f.r))
    if(plinth)for(const v of [plinth[0],plinth[1]])if(v>s.a&&v<s.b)ends.push(v)
    ends.sort((a,b)=>a-b)
    for(let k=1;k<ends.length;k++){
      const a=ends[k-1],c=ends[k]
      if(c-a<.00001)continue
      const [lo,hi]=heights(s,a),[low,high]=heights(s,c)
      let y=lo,t=low
      const paint=(x,z,tone)=>{
        const l=x-y>.00001,r=z-t>.00001
        if(l&&r)w.poly([[a,y],[c,t],[c,z],[a,x]],tone)
        else if(l)w.poly([[a,y],[c,t],[a,x]],tone)
        else if(r)w.poly([[a,y],[c,t],[c,z]],tone)
      }
      const face=(x,z)=>{
        if(plinth&&a>=plinth[0]&&c<=plinth[1]&&Math.max(y,t)<plinth[2]){
          const h=plinth[2]
          paint(Math.min(x,h),Math.min(z,h),plinth[3])
          y=Math.min(x,h);t=Math.min(z,h)
        }
        paint(x,z)
      }
      for(const f of cuts){
        if(f.r<=a+.00001||f.l>=c-.00001)continue
        face(f.sill,f.sill)
        y=t=f.head
      }
      face(hi,high)
    }
  }
}

export function cutPanels(w,q,parts,openings,crest=false){
  if(crest)parts=parapet(w,parts,q.parapet)
  const left=parts[0].a,right=parts.at(-1).b
  const frames=[]
  for(const frame of openings){
    // A splayed jamb can project just past the canopy return in a
    // photograph. Trim the splay to the surveyed wall, never the glass.
    const allowance=q.splayed?Math.min(.135,(frame.r-frame.l)*.1):.026
    if(frame.l<left-allowance||frame.r>right+allowance)continue
    const f={below:1,above:1,split:1,i:frames.length,...frame}
    f.l=Math.max(left,f.l)
    f.r=Math.min(right,f.r)
    if(f.r-f.l<.16||!supported(parts,f))continue
    if(frames.some(x=>f.r>x.l+.0001&&x.r>f.l+.0001&&f.head>x.sill+.0001&&x.head>f.sill+.0001))continue
    frames.push(f)
  }
  frames.sort((a,c)=>a.sill-c.sill)
  masonry(w,parts,frames,q.plinth)
  for(const f of frames)panel(w,q,f)
  return frames
}
