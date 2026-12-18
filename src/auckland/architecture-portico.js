// Shared museum lit silhouette and forecourt section. A rigid frame follows
// the actual north portico. Its rooftop was sampled by the survey as two
// jagged contours of identical height, one over the rear Grand Atrium.
export const portico={x:2479,z:434.7,yaw:Math.PI-Math.atan2(.8,30.4)}
const cos=Math.cos(portico.yaw),sin=Math.sin(portico.yaw)
const limestone=0xd7d2c4
export const forecourt=[
  // from, to, half-width, absolute height at each end, tread count
  [-.15,.86,15.26,78.721,78.721,1],
  [.86,6.14,16,78.721,77.221,12],
  [6.14,13.81,29.39,77.221,77.206,0],
  [13.81,22.38,27.12,77.206,75.201,16],
  [22.38,47.14,33.21,75.201,74.453,0],
  [47.14,53.62,14,74.453,73.191,7],
  [53.62,66.05,14,73.191,73.013,0]
]
export function museumCourt(x,z){
  const u=Math.abs((x-portico.x)*cos-(z-portico.z)*sin)
  const v=(x-portico.x)*sin+(z-portico.z)*cos
  for(const [a,c,w,low,high,n] of forecourt){
    if(u>w||v<a||v>=c)continue
    const t=(v-a)/(c-a)
    return low+(high-low)*(n?Math.floor(t*n)/n:t)
  }
  return null
}
export function museumCrown(b,base,detail){
  const pos=(u,h,v)=>[portico.x+cos*u+sin*v,base+h,portico.z-sin*u+cos*v]
  function tier(w,z,d,y,h,col,roof){
    const a=pos(-w,y,z),c=pos(w,y,z),p=pos(w,y,z-d),q=pos(-w,y,z-d)
    const A=pos(-w,h,z),C=pos(w,h,z),P=pos(w,h,z-d),Q=pos(-w,h,z-d)
    b.face('paint',col,a,c,C,A)
    b.face('paint',col,c,p,P,C)
    b.face('paint',col,p,q,Q,P)
    b.face('paint',col,q,a,A,Q)
    b.face('paint',roof,A,C,P,Q)
  }
  tier(18.98,-4.34,17.51,14.78,23.362,limestone,0x66645d)
  tier(19.316,-4.183,17.82,22.783,23.323,0xdcd7c6,0x545755)
  tier(11.137,-5.022,25.63,22.961,25.14,0xd6cfbc,0x5a5b59)
  tier(11.371,-4.835,25.99,24.911,25.38,0xdfd8c8,0x635f56)
  tier(15.367,.004,5.169,12.907,19.788,limestone,0xc4bbac)
  tier(15.57,.216,5.513,19.518,19.943,0xdfdacb,0x696963)
  if(!detail){
    for(let i=0;i<8;i++){
      const x=(i-3.5)*4.004
      b.line(...pos(x,.97,.138),...pos(x,13.22,.138),1.488,1.764,0xe1dbca)
    }
    b.line(...pos(0,25.36,-8.201),...pos(0,31.388,-8.201),.097,.105,0xdcdcd3)
  }
  const sectors=detail?56:20
  const profile=[
    [15.002,23.77],[16.142,23.714,0x7d8786],[17.56,23.087,0x4c6767],
    [19.71,21.104,0x536562],[21.947,17.327,0x596861],[23.876,12.352,0x596660],
    [24.978,6.441,0x58655e],[25.38,0,0x656b63]
  ]
  const p=(i,[h,r])=>{
    const a=-i*Math.PI*2/sectors
    return [2476.81+Math.cos(a)*r,base+h,530.77+Math.sin(a)*r]
  }
  for(let i=0;i<sectors;i++){
    for(let k=1;k<profile.length;k++){
      const a=profile[k-1],c=profile[k]
      const l=p(i,a),r=p(i+1,a),top=p(i+1,c),q=p(i,c)
      b.face('paint',c[2],l,r,top,c[1]?q:null)
      if(detail&&k>1){
        const nudge=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+.043,p[2]+(q[2]-p[2])*k]
        b.face('paint',0x848f83,nudge(l,r,.006),nudge(l,r,.045),nudge(q,top,.045),c[1]?nudge(q,top,.006):null)
        if(c[1])b.face('paint',0x48544b,nudge(q,l,.022),nudge(top,r,.022),nudge(top,r,0),nudge(q,l,0))
      }
    }
  }
}
