import {raisedPatio} from './architecture-raised-patio.js'

// A transparent patio cover is supported by a beam and individual
// uprights. The outer frame is common to the stepped banks. The first
// bar on either side of a step continues up the side of that step.
export function patioScreen(b,q,point,datum){
  const {ends,from,to,plane:[a,c,d],bars:[start,pitch,n],seats,metal,glass}=q
  // Rotate the whole frame by a quarter turn for side patios.
  // Always preserve the handedness, including at the opposing eave.
  const local=(u,w,h)=>point(q.turn?[q.turn*w,-q.turn*u]:[u,w],h)
  const high=(u,w,h=0)=>local(u,w,a+c*u+d*w+h)
  if(q.deck)raisedPatio(b,q.deck,local,datum,metal)
  const full=b.level<2
  for(const [i,w] of from.entries()){
    const l=ends[i],r=ends[i+1]
    const p=high(l,w),v=high(r,w),k=high(r,to),j=high(l,to)
    const u=(l-start)/pitch,x=(r-start)/pitch
    // Continuous weathering, one UV cell per bay. Keep the distant
    // roof in the skyline mesh, with the same clipped outer outline.
    if(full)b.face('winterGlass',glass,p,v,k,j,[u,.02,x,.02,x,.98,u,.98])
    else b.face('paint',glass,p,v,k,j)
    if(!full)continue
    b.line(...high(l,w,-.064),...high(r,w,-.064),.146,.075,metal)
    if(i&&from[i-1]!==w)b.line(...high(l,from[i-1],-.057),...high(l,w,-.057),.132,.064,metal)
  }
  if(!full)return
  const end=ends.at(-1)
  for(let i=0;i<=n;i++){
    const u=i?i===n?end:start+i*pitch:ends[0]
    const index=ends.findIndex((x,j)=>j>0&&u<=x)
    const w=from[index-1]
    b.line(...high(u,w,-.039),...high(u,to,-.039),.118,.071,metal)
    if(!b.level)b.line(...high(u,w,.024),...high(u,to,.024),.019,.056,metal)
  }
  const axis=to-.077
  b.line(...high(ends[0],axis,-.155),...high(end,axis,-.155),.167,.118,metal)
  b.line(...high(ends[0],to,-.041),...high(end,to,-.041),.134,.128,metal)
  for(const u of seats){
    const [x,y,z]=high(u,axis,-.206)
    const onDeck=q.deck&&u>=q.deck.flight[1]
    const base=onDeck?datum+q.deck.top:b.ground(x,z)
    const foot=q.turn?base:Math.max(base,datum)
    const angle=high(u+1,axis)
    b.at(x,0,z,Math.atan2(z-angle[2],angle[0]-x),()=>{
      b.box(0,(y+base)*.5-.051,0,.11,y-base+.102,.112,metal,'paint',.76)
      if(!b.level)b.box(0,foot+.044,0,.139,.168,.139,metal,'metal',.76)
      b.hit(0,0,.11,.112)
    })
  }
}
