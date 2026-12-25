import {lloydPoint} from './architecture-lloyd-plan.js'

// Clipped intersecting planes, in the pitch frame. Use the same
// eaves, valley intersections and skylight outlines on both tiers.
const crest=22,crown=7.8,pitch=.979,breakLine=(crest-16.108-.163*8.2)/.837
const end=18.92,lip=18.46,wing=7.76,verge=8.04
const skirt=w=>16.108+.163*(8.2-w)
const shoulder=u=>skirt(verge-end+u)
const slope=w=>crest-w
const meet=w=>end-verge+w
const offset=w=>(crest-(w<breakLine?slope(w):skirt(w)))/pitch

const sheet=0xbabfc1,ridge=0xc2c7ca,flashing=0xa6adaf,soffit=0xc9cdcc,
  seam=0x303e4a,blue=0x1b325b,white=0xe1e0d8
const signs=[-1,1]
export function top(f,col,a,b,c,d,mode=18){
  const up=(b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2])
  if(up)f.face(col,a,b,c,d,mode)
  else if(d)f.face(col,b,a,d,c,mode)
  else f.face(col,b,a,c,null,mode)
}

// The glazing is set back from the actual verge. Side returns on
// the four transverse peaks narrow their visible central openings.
function gable(b,f,point,cross,front){
  const g=cross?pitch:1,y=16.402,peak=21.77,w=(peak-y)/g
  const P=(t,h,delta=0)=>point(t,h,delta)
  const strip=(a,b,h,k,col,d=.08)=>f.line(P(a,h,d),P(b,k,d),.078,col)
  // Clip the same curtain glazing to the rake. Preserve horizontal
  // coordinates up the slope and give the triangle one real apex.
  function light(left,right,low,t,high,n){
    const a=P(left,low),p=P(right,low),q=P(t,high),col=0x37495a
    if(f.far){
      f.face(col,a,p,q)
      return
    }
    const at=([u,y,v])=>{
      const [x,z]=lloydPoint(u,v)
      return [x,y,z]
    }
    const x=n*(t-left)/(right-left),y=9*128
    b.face('urbanGlass',col,at(a),at(p),at(q),null,[0,y,n,y,x,y+1],[.892,.892,.983])
  }
  const pane=(l,h,t,r)=>{
    light(l,r,h,t,peak,2)
    if(!f.coarse){
      strip(l,r,h,h,blue)
      strip(t,t,h,peak,blue)
    }
  }
  if(cross){
    const half=2.77,low=peak-g*half
    for(const side of signs){
      const l=side<0?-w:half,r=side<0?-half:w
      f.face(flashing,P(l,y),P(r,y),P(half*side,low),null,25)
      if(!f.coarse)for(let k=half+.13;k<w;k+=.275){
        const a=side*(k-.022),b=side*(k+.022),h=peak-k*g
        f.face(0x84919b,P(Math.min(a,b),y,.022),P(Math.max(a,b),y,.022),
          P(Math.max(a,b),h,.022),P(Math.min(a,b),h,.022))
      }
    }
    f.glass(0x38474b,0,5,1,P(-half,y),P(half,y),P(half,low),P(-half,low))
    pane(-half,low,0,half)
    f.face(white,P(-half,y,.118),P(half,y,.118),P(half,y+.322,.118),P(-half,y+.322,.118))
  }else{
    const h=18.65,half=peak-h
    for(const side of signs){
      const l=side<0?-w:half,r=side<0?-half:w
      light(l,r,y,half*side,h,1)
      strip(side*half,side*half,y,h,blue)
    }
    f.glass(0x626e70,0,4,1,P(-half,y),P(half,y),P(half,h),P(-half,h))
    pane(-half,h,0,half)
    if(front){
      // Blue and white entry marker visible on the south-east end.
      const low=h+.034,high=20.49,k=peak-high
      f.face(blue,P(-half,low,.153),P(-.49,low,.153),P(k,high,.153),P(-k,high,.153))
      f.face(white,P(-.49,low,.153),P(half,low,.153),P(k,high,.153))
    }
  }
  for(const side of signs)strip(0,side*w,peak,y,blue)
  f.face(0x8b989e,P(-w,15.935),P(w,15.935),P(w,y),P(-w,y))
}

export function lloydRoof(b,f){
  for(const i of signs){
    const G=(t,y,z)=>[i*(16.35+z),y,-i*t]
    gable(b,f,G,false,i===1)
    const l=meet(breakLine)
    for(const j of signs){
      const P=(u,y,w)=>[i*u,y,j*w]
      const Q=(u,w)=>P(u,w<=breakLine?slope(w):skirt(w),w)
      // Keep the first edge along each ridge for the sheet UVs.
      const run=(a,b,l,r,L,R)=>top(f,sheet,Q(l,a),Q(r,a),Q(R,b),Q(L,b),27)
      const x=offset(breakLine),z=offset(wing)
      run(0,breakLine,0,crown,0,crown-x)
      // Split both sides of each join at the same coordinates so
      // quantizing the skyline cannot open a crack along a folded edge.
      run(0,breakLine,crown,l,crown+x,l)
      run(0,breakLine,l,lip,l,lip)
      run(breakLine,wing,0,crown-x,0,crown-z)
      run(breakLine,wing,crown+x,l,crown+z,meet(wing))
      run(wing,verge,0,crown-z,0,crown-z)
      run(wing,verge,crown-z,crown+z,crown-z,crown+z)
      run(wing,verge,crown+z,meet(wing),crown+z,end)
      const side=(u,v)=>P(u,shoulder(u),v)
      top(f,sheet,side(l,0),side(l,breakLine),side(meet(wing),wing),side(meet(wing),0),27)
      top(f,sheet,side(meet(wing),0),side(meet(wing),wing),side(end,verge),side(end,0),27)
      const A=Q(l,breakLine),B=Q(lip,breakLine),C=side(lip,breakLine)
      if(i*j>0)f.face(soffit,A,C,B)
      else f.face(soffit,A,B,C)
      for(const dir of signs){
        const S=(a,v)=>P(crown+dir*a,crest-pitch*a,v)
        top(f,sheet,S(0,0),S(0,wing),S(x,wing),S(x,breakLine),27)
        top(f,sheet,S(x,breakLine),S(x,wing),S(z,wing),null,27)
        if(!f.coarse){
          // Deep white eave lining and folded edge over the gable.
          f.line(S(0,wing),S(z,wing),.178,ridge,.155)
          f.line(S(0,0),S(x,breakLine),.113,flashing,.16)
          f.line(S(x,breakLine),S(z,wing),.09,flashing,.12)
        }
      }
      gable(b,f,(t,y,v)=>[i*crown+j*t,y,j*(6.78+v)],true)
      if(f.coarse)continue
      f.line(Q(lip,0),Q(lip,breakLine),.184,white,.137)
      f.line(side(l,breakLine),side(end,verge),.119,ridge,.18)
      f.line(P(crown,crest,0),P(crown,crest,wing),.113,ridge,.213)
      if(!f.coarse){
        const vergeLining=(a,B,C,D)=>{
          const offset=p=>[p[0],p[1]-.146,p[2]]
          const [p,q,r,t]=[a,B,C,D].map(offset)
          if((q[2]-p[2])*(r[0]-p[0])<(q[0]-p[0])*(r[2]-p[2]))f.face(soffit,p,q,r,t)
          else f.face(soffit,q,p,t,r)
        }
        vergeLining(Q(lip,0),Q(lip,breakLine),Q(l,breakLine),Q(l,0))
        for(const h of signs){
          const S=(t,w)=>P(crown+h*t,crest-pitch*t,w)
          vergeLining(S(0,wing),S(z,wing),S(z,6.7),S(0,6.7))
        }
      }
    }
    f.box(0,15.928,i*8.042,37.927,.229,.136,flashing,ridge,true)
    f.box(i*18.927,15.929,0,.139,.228,16.104,flashing,ridge,true)
  }
  if(!f.far)f.line([-lip,crest,0],[lip,crest,0],.123,ridge,.214)
  skylights(f)
}

function skylights(f){
  // Raised west monitor and the flush, darker translucent east strip.
  const lit=0x606d74
  for(const side of signs){
    const lifted=side>0,z=lifted?3.01:2.91,t=lifted?4.18:4.83
    const y=crest-z+.064,h=lifted?y:crest-t+.064
    const lo=lifted?-2.68:-2.73,hi=lifted?2.54:2.37
    const Q=(u,b,w)=>[u,b,w*side]
    if(!lifted)f.glass(lit,1,6,1,Q(hi,h,t),Q(lo,h,t),Q(lo,y,z),Q(hi,y,z),5)
    else{
      top(f,0xc8cccd,Q(lo,y,z),Q(hi,y,z),Q(hi,h,t),Q(lo,h,t),27)
      for(const a of [lo,hi])f.face(flashing,Q(a,y,z),Q(a,h,t),Q(a,crest-t,t))
      f.glass(lit,0,6,1,Q(lo,crest-t,t),Q(hi,crest-t,t),Q(hi,h,t),Q(lo,h,t))
    }
    if(!f.coarse)for(let i=0;i<=6;i++){
      const a=lo+(hi-lo)*i/6
      f.line(Q(a,y,z),Q(a,h,t),.083,flashing,.077)
    }
  }
  if(!f.far)f.line([3.25,17.11,4.19],[3.25,19.76,4.19],.44,flashing,.44)
}
