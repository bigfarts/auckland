// Project the finished wall into shutter coordinates, then cast parallel
// rays into the opening. A valid apron alone does not prove the door
// above it is visible. In particular a reduced plinth can hide a whole
// row of panels. Ignore transparent contact shadows and stand outside
// the cladding but behind any overhanging eaves.
function aperture(packet,m,g,levels){
  const {x,z,nx,nz}=g
  const base=m.r[2]*.1+g.y
  const probes=[-.37,0,.37].flatMap(t=>levels.map(y=>({x:t*g.w,y,hit:-Infinity})))
  for(const {id,p,i} of packet.parts){
    if(id==='archRecess')continue
    const vertices=new Float32Array(p.length)
    for(let j=0;j<p.length;j+=3){
      const a=p[j]+packet.x-x,b=p[j+2]+packet.z-z
      vertices[j]=a*nz-b*nx
      vertices[j+1]=p[j+1]-base
      vertices[j+2]=a*nx+b*nz
    }
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
      const d=vertices[a+2],e=vertices[b+2],f=vertices[c+2]
      if(Math.max(d,e,f)<-.3||Math.min(d,e,f)>.09)continue
      const u=vertices[a],v=vertices[a+1]
      const ax=vertices[b]-u,ay=vertices[b+1]-v,bx=vertices[c]-u,by=vertices[c+1]-v
      const area=ax*by-ay*bx
      if(Math.abs(area)<1e-7)continue
      for(const q of probes){
        const x=q.x-u,y=q.y-v
        const s=(x*by-y*bx)/area,t=(ax*y-ay*x)/area
        if(s<-.00001||t<-.00001||s+t>1.00001)continue
        const hit=d+s*(e-d)+t*(f-d)
        if(hit<=.09)q.hit=Math.max(q.hit,hit)
      }
    }
  }
  return probes
}

export function clearShutter(packet,m,g){
  return aperture(packet,m,g,[.135,.56,1.36,1.79]).every(q=>q.hit>-.288&&q.hit<-.078)
}

// Once a false vehicle opening is reclaimed, probe the low wall
// across the previous shutter. A missing panel has no visible hit.
export function closedBay(packet,m,g){
  return aperture(packet,m,g,[.33,.52]).every(q=>q.hit>-.078)
}

// The pedestrian leaf is set back 63 mm. Sample below the upper
// ventilation slots and either side of the handle and escutcheon.
export function clearServiceDoor(packet,m,g){
  return aperture(packet,m,g,[.21,.61,1.2,1.53]).every(q=>q.hit>-.076&&q.hit<-.032)
}
