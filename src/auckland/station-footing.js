// Keep the concrete texture and nosing in the local frame of each
// measured flight. The elevation of a step comes from the same tread()
// as the walker. A worker boundary can split a pour but never a tread.
const stone=0x797d80,concrete=0x898b8b,skirt=0x727476

export function pourFloor(b,q,a,c,p){
  const w=q.half
  const spacing=q.span/Math.max(1,Math.round(q.span/3.45))
  const x=a*3.45/spacing,t=c*3.45/spacing
  const edge=(rail,d)=>rail?d:1+d
  const A=edge(q.rails&1,.0001),B=edge(q.rails&2,.0001)
  const tone=q.accessBridge||q.panel?stone:concrete
  b.face('stationCast',tone,p(0,-w),p(0,0),p(1,0),p(1,-w),
    [x,A,x,w+A,t,w+A,t,A])
  b.face('stationCast',tone,p(0,0),p(0,w),p(1,w),p(1,0),
    [x,w+B,x,B,t,B,t,w+B])
}


// Mount Albert's two stairways share a round rail. Carry it across the
// resting landings, keeping the terminal returns inside the stair run.
export function centreGrip(b,q,a,c,y,h){
  const rail=0xb0b5b6,base=0x727778
  const A=a+(q.railStart?.098:0),C=c-(q.railEnd?.098:0)
  const height=d=>q.y+d*q.rise/q.span+1.012
  if(b.level){
    b.line(A,height(A),0,C,height(C),0,.048,.048,rail,'metal')
    return
  }
  const tube=(p,t,r=.024,col=rail,sides=8)=>b.pipe(p,t,r,col,'metal',r,sides,false)
  tube([A,height(A),0],[C,height(C),0])
  const n=q.count?Math.ceil((c-a)/1.401):1
  for(let j=0;j<n;j++){
    const d=a+(c-a)*(j+.5)/n
    const top=height(d),p=q.y+(q.count?Math.ceil(q.count*d/q.span)/q.count:d/q.span)*q.rise
    tube([d,p+.001,0],[d,top-.003,0],.021)
    b.pipe([d,p-.001,0],[d,p+.015,0],.067,base,'metal',.064,10)
    tube([d,p+.016,0],[d,p+.059,0],.032)
  }
  for(const at of [q.railStart?A:null,q.railEnd?C:null]){
    if(at==null)continue
    const u=at===A?at+.036:at-.036
    const after=u+(at===A?.016:-.016)
    const t=height(at)
    tube([at,t,0],[u,t-.035,0])
    tube([u,t-.035,0],[after,t-.079,0])
    const step=at===A?q.y+q.rise/q.count:q.y+q.rise
    tube([after,t-.079,0],[after,step+.007,0])
    b.pipe([after,step,0],[after,step+.011,0],.069,base,'metal',.065,10)
  }
}

export function castStep(b,q,x,y,unit,dy){
  const sign=q.rise>0?1:-1
  const w=q.half,z=sign*w
  const front=x-sign*unit*.5,back=x+sign*unit*.5
  const low=y-dy-.012,end=-w-.0001
  const lip=0,edge=-.0001
  const atGrade=(d,h,v)=>[q.miter?d+v*(q.miter[0]+(q.miter[1]-q.miter[0])*d/q.span):d,h,v]
  for(const [a,c,p,r] of [[-z,0,edge,end],[0,z,end,edge]]){
    // The first quad forms the horizontal walking surface.
    b.face('stationCast',concrete,atGrade(front,y,a),atGrade(front,y,c),atGrade(back,y,c),atGrade(back,y,a),
      [lip,p,lip,r,unit,r,unit,p])
    b.face('stationCast',stone,atGrade(front,low,a),atGrade(front,low,c),atGrade(front,y,c),atGrade(front,y,a),
      [-dy,p,-dy,r,-.0001,r,-.0001,p],[.714,.714,.962,.962])
    const at=a||c
    const below=d=>atGrade(d,q.y+d*q.rise/q.span-.221,at)
    const l=at<0?x+unit*.5:x-unit*.5,t=x*2-l
    b.face('pierFace',skirt,below(l),below(t),atGrade(t,y,at),atGrade(l,y,at),null,[.649,.649,.881,.881])
  }
}
