// Parallel gables in a common survey frame. Depth grows from the veranda
// towards the back. Heights are absolute NZVD2016 metres. Raw points,
// colour references, confidence and the check split are documented in
// scripts/auckland/ridge-sections.md.
const engineer=[3965685,[4298,11689,4380,11836,4296,11884,4213,11737,4247,11717,4241,11706,4261,11695,4268,11706],143,32,73,14145753,1,1,1,"Engineer's Cottage",[],[]]
const willow=[3965681,[4499,11701,4538,11783,4471,11815,4431,11733],140,29,43,9407617,1,1,1,"Willow Cottage",[],[]]
const sites=[
  {
    prior:engineer,span:[85915,141,1017307805],
    axis:[-1970.4,1188.4,Math.atan2(-.45506701,.8904572)],
    levels:[142,36,58],finish:0xc6c8c7,deck:15.079,
    left:-.54,right:7.94,front:1.84,back:16.51,
    section:[[1.41,17.683],[5.587,20.013],[9.159,17.932],[11.516,19.587],[14.019,17.872],[16.78,16.786]],
    porch:[[.368,17.103],[1.903,17.697]],
    posts:[-.437,2.318,4.872,7.86],edge:.595,
    stacks:[[1.602,6.335,.84,.577,20.712],[1.913,13.704,.796,.538,20.084]],
    rear:[2.578,4.997,18.062],landing:[5.355,16.68,17.909,14.73,3,.136,.292],
    step:[2.367,4.823,0,0,.33]
  },
  {
    prior:willow,more:[[258,-79,14,-40,14,63,-87,15,-42,0,99],[-102,4480,11750,9,7,9]],span:[85617,105,3466826105],
    axis:[-1950.126382,1170.090642,Math.atan2(.43893428,-.89851917)],
    levels:[138,29,47],finish:0x827766,deck:14.277,timber:true,
    left:1.204,right:8.111,front:1.614,back:8.936,
    section:[[1.462,16.697],[3.38,18.525],[5.197,16.746],[6.998,18.542],[9.146,16.474]],
    porch:[[.034,16.443],[1.68,16.735]],
    posts:[1.323,4.012,5.346,8.007],edge:.223,
    stacks:[[8.211,3.121,.431,.856,18.98],[1.126,6.923,.482,.726,19.131]],
    step:[3.946,5.414,2,.101,.32]
  }
]

// Local distances in metres from the left end of each pictured wall.
export function ridgeOpenings(s){
  const {timber,back:c}=s
  const front=timber?[[1.739,1.084,.63,2.049,2,4],[3.464,.838,0,2.071,2,2,true],[5.226,1.084,.63,2.049,2,4]]:
    [[2.32,1.134,.742,2.275,2,2],[4.766,1.032,0,2.331,1,1,true],[6.866,1.018,.761,2.275,2,2]]
  const east=timber?[]:[[3.679,.924,.779,2.224],[6.36,.964,.779,2.224],[9.619,.967,.779,2.263],[11.936,.694,1.175,2.049,1,2]]
  // The front photograph also resolves two complete sash outlines
  // on the return. Width is weakly constrained at this grazing angle.
  const west=timber?[]:[[c-3.86,.99,.716,2.314],[c-6.78,.979,.716,2.314]]
  const back=s.rear?[[1.187,1.04,.577,1.949,2,2]]:[]
  return {front,east,west,back}
}

export function ridgePoint(s,u,v){
  const [x,z]=s.axis
  return [x+u*s.c+v*s.d,z+u*s.d-v*s.c]
}
function local(s,x,z){
  const a=x-s.axis[0],b=z-s.axis[1]
  return [a*s.c+b*s.d,a*s.d-b*s.c]
}

export const ridgeSpans=[228707,301659]
for(const s of sites){
  s.c=Math.cos(s.axis[2])
  s.d=Math.sin(s.axis[2])
  const {left:l,right:r,back:b,edge:e,rear}=s
  const ring=[[r,b],[r,e],[l,e],[l,b]]
  if(rear)ring.push([rear[0],b],[rear[0],rear[2]],[rear[1],rear[2]],[rear[1],b])
  const points=ring.flatMap(([u,v])=>{
    const [x,z]=ridgePoint(s,u,v)
    return [Math.round((x+2400)*10),Math.round(z*10)]
  })
  s.id=s.prior[0]
  s.row=[s.id,points,...s.levels,s.finish,1,1,1,s.prior[9],[],[]]
  s.mark=JSON.stringify(s.row)
  ridgeSpans.push([...s.span,s.row])
}
function site(id){
  return id===3965685?sites[0]:id===3965681?sites[1]:null
}
export function ridgeSite(r){
  const s=site(r?.[0])
  return s&&JSON.stringify(r)===s.mark?s:null
}
export function registerRidges(rows,hasRoof){
  for(let k=0;k<rows.length;k++){
    const r=rows[k],s=site(r[0])
    if(!s)continue
    const old=hasRoof&&s.more?s.prior.concat(s.more):s.prior
    // Never replace a revised ring, name, roof survey or vent register.
    if(JSON.stringify(r)===JSON.stringify(old))rows[k]=s.row.map(x=>Array.isArray(x)?x.slice():x)
  }
}

// The registered plan includes the covered veranda. Occupancy starts at
// the actual front wall. Retain the posts, side railings and stair cheeks.
export function porchPass(s,x,z,r){
  const [u,v]=local(s,x,z),[l,q]=s.step
  if(v>=s.front-r-.042)return false
  if(v<s.edge+r+.063&&(u<=l+r||u>=q-r))return false
  if(u<s.left+r+.06||u>s.right-r-.06)return false
  for(const a of s.posts)if(Math.hypot(u-a,v-s.edge)<r+.071)return false
  return true
}

export function verandaLevel(x,z,world){
  if(x< -1982||x> -1944||z<1164||z>1194)return
  for(const s of sites){
    const [u,v]=local(s,x,z),[l,r,n,rise,tread]=s.step
    if(u<s.left||u>s.right||v<s.edge-tread*n)continue
    if(v>s.front&&!s.landing)continue
    if(v>s.front&&(v<s.landing[1]||v>s.landing[2]))continue
    if(!world?.at?.(s.axis[0],s.axis[1])?.b?.some(row=>ridgeSite(row)===s))continue
    if(v>s.front){
      const [landing,,,top,count,drop,run]=s.landing
      if(u>=s.rear[1]&&u<=landing+count*run)
        return top-drop*Math.max(0,Math.ceil((u-landing)/run))
      continue
    }
    if(v>=s.edge)return s.deck
    if(u>=l&&u<=r)return s.deck-rise*Math.ceil((s.edge-v)/tread)
  }
}
