// At the south end of Newton Road the motorway splits in two while
// still over SH16. Three small sectors between those three decks have
// no longitudinal edge pair. Each fan follows the surrounding meshed
// edges, in local east, south and NZVD height. The first fan also closes
// the curved parapet between the footpath and the motorway barrier.
const newton=[
  {
    centre:[396.81,652.72,53.865],guard:8,
    rim:[
      [394.391,652.056,53.894],[395.92,652.191,53.867],[396.145,650.802,53.814],
      [397.868,649.947,53.742],[398.66,650.846,53.752],[397.91,652.423,53.818],
      [396.785,654.05,53.941],[395.3,655.773,54.106],[393.506,657.552,54.285],
      [394.068,656.57,54.204],[394.454,655.53,54.109],[394.528,654.42,54.048],
      [394.412,653.36,53.964]
    ]
  },{
    centre:[402.94,656.48,53.973],
    rim:[
      [402.735,655.052,53.888],[405.111,657.334,54.026],
      [402.548,657.167,54.007],[401.49,657.9,54.029]
    ]
  },{
    centre:[405.82,663.13,54.168],
    rim:[
      [403.94,663.39,54.253],[404.727,663.04,54.207],[406.869,662.443,54.097],
      [406.55,663.64,54.162],[404.08,663.578,54.256]
    ]
  }
]

// The north abutment of Lincoln Road is staggered over SH16. Continue
// the median surface to the dry bank at the end of the shorter span.
const lincoln=[{
  centre:[-10541.45,-1181.56,19.906],
  rim:[
    [-10544.69,-1184.58,19.894],[-10538.15,-1184.45,19.847],
    [-10538.13,-1179.317,19.861],[-10543.823,-1179.028,20.002],
    [-10543.895,-1180.818,19.978]
  ]
}]

// Index the same faces for collision and drawing. A prior below the
// junction still selects the lower motorway or the original terrain.
export function deckCorners(ways){
  const landing=ways.get(437536456)?.segments.find(s=>s.end)
  if(landing)landing.sharedLeft=landing.d
  const group=(id,sectors)=>sectorFaces(ways.get(id)?.segments[0]?.route,sectors)
  return [...group(628151237,newton),...group(340078762,lincoln)]
}
function sectorFaces(route,sectors){
  if(!route)return []
  return sectors.map(({centre,rim,guard=Infinity})=>{
    const [x,z,y]=centre
    const faces=rim.map((p,i)=>{
      const q=rim[(i+1)%rim.length]
      const ax=p[0]-x,az=p[1]-z,bx=q[0]-x,bz=q[1]-z
      return {p,q,ax,az,bx,bz,area:ax*bz-az*bx,wall:i>=guard}
    })
    return {corner:true,x,z,y,centre,route,faces}
  })
}
export function cornerHeight(c,x,z){
  const dx=x-c.x,dz=z-c.z
  if(Math.abs(dx)>5||Math.abs(dz)>5)return
  for(const {ax,az,bx,bz,p,q,area} of c.faces){
    const u=dx*bz-dz*bx,v=dz*ax-dx*az
    if(u<-.00001||v<-.00001||u+v>area+.00001)continue
    return c.y+((p[2]-c.y)*u+(q[2]-c.y)*v)/area
  }
}
const vertex=([x,z,y],h=0)=>[x,y+h,z]
export function cornerMesh(b,s){
  const c=vertex(s.centre),e=vertex(s.centre,-.872)
  for(const {p,q,wall} of s.faces){
    const a=vertex(p),d=vertex(q),l=vertex(p,-.872),r=vertex(q,-.872)
    const uv=[c,d,a].flatMap(v=>[(v[0]-.94*v[2])*.157,(v[2]+.94*v[0])*.157])
    b.face('road',0xe7e6df,c,d,a,null,uv)
    b.face('plaster',0x686764,e,l,r)
    b.face('pierFace',0x858079,a,d,r,l)
    if(!wall)continue
    b.line(...vertex(p,.29),...vertex(q,.29),.624,.365,0xaca699,'pierFace')
    b.line(...vertex(p,.761),...vertex(q,.761),.339,.241,0xbab6aa,'pierFace')
  }
}
