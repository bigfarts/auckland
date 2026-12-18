// Centreline fits from the 60 cm LINZ image tiles. Average colour in
// five strips along the long axis of a mapped rectangle, then look for
// repeated dark troughs across at least four of them. Retain only clear
// sets of five or more parallel marks, matched by exact contour stamp.
// The first three entries give lane number as a function of offset from
// the box centre in survey metres. A bit marks each visible floor stripe.
// In particular, do not fill missing marks in a wide central opening.
const laneFits={
  834493178:[-0.074891,0.538293,2.252717,63], // -10_1 · 25
  3643011316:[0.020754,0.492172,1.751232,31], // -8_-1 · 11
  47792529:[-0.454004,-0.289053,3.41873,255], // -1_5 · 14
  1618827767:[-0.45475,-0.18301,3.158333,63], // 2_2 · 19
  3649132762:[-0.460054,-0.162899,2.434846,61], // 3_0 · 15
  477994385:[-0.605422,-0.110289,2.936,127], // 3_0 · 18
  4000208379:[0.119671,0.45512,3.004235,127], // 7_4 · 10
  900091403:[-0.189919,0.439914,4.05654,495], // 4_10 · 14
  2929112685:[-0.264639,-0.230393,2.94386,127], // 8_9 · 8
  119625662:[-0.375194,0.306536,2.443314,127], // 10_32 · 9
  3218297941:[0.199643,0.357922,1.977459,31], // 14_19 · 1
}

// A scalar wall distance on the triangulated water plane gives the
// shader the actual outline, even at a concave return. Subdivide along
// the longest unresolved edge. Shared edges get the same midpoints
// regardless of the triangle's winding. The water itself stays level.
export function basinFloor(b,plan,tint){
  const {ring,stamp,water,x,z}=plan
  const lane=laneFits[stamp]
  const edges=ring.map(([x,z],k)=>{
    const next=ring[(k+1)%ring.length]
    const a=next[0]-x,c=next[1]-z
    return {x,z,a,c,inverse:1/(a*a+c*c)}
  })
  const midpoint=(a,c)=>{
    const x=(a[0]+c[0])*.5,z=(a[1]+c[1])*.5
    let best=2.36*2.36
    for(const edge of edges){
      const dx=x-edge.x,dz=z-edge.z
      const t=Math.max(0,Math.min(1,(dx*edge.a+dz*edge.c)*edge.inverse))
      const u=dx-t*edge.a,v=dz-t*edge.c
      best=Math.min(best,u*u+v*v)
    }
    return [x,z,Math.sqrt(best)]
  }
  const maxSpan=[3.6,6.2,12][Math.min(2,b.level)]
  const tolerance=[.052,.105,.234][Math.min(2,b.level)]
  function split(a,c){
    const length=(c[0]-a[0])**2+(c[1]-a[1])**2
    if(length<.258)return
    const mid=midpoint(a,c)
    if(length>maxSpan*maxSpan||Math.abs(mid[2]-.5*(a[2]+c[2]))>tolerance)return {length,mid}
  }
  // Reserve a separate UV island from the surveyed Parnell Baths.
  // Packing the mask per triangle keeps each basin in the original batch.
  const coord=p=>[-256-(p[2]||0),lane?32*lane[3]+(p[0]-x)*lane[0]+(p[1]-z)*lane[1]+lane[2]:0]
  const vertex=p=>[p[0],water,p[1]]
  function face(a,c,d,depth=0){
    // Very thin ears on a rounded lip become degenerate when the
    // packed Float32 positions differ by less than a few microns.
    const twice=(c[1]-a[1])*(d[0]-a[0])-(c[0]-a[0])*(d[1]-a[1])
    if(depth<15&&twice>.001){
      const ac=split(a,c),cd=split(c,d),da=split(d,a)
      const len=Math.max(ac?.length||0,cd?.length||0,da?.length||0)
      if(len>0){
        if(len===cd?.length){face(c,cd.mid,a,depth+1);face(cd.mid,d,a,depth+1)}
        else if(len===da?.length){face(d,da.mid,c,depth+1);face(da.mid,a,c,depth+1)}
        else {face(a,ac.mid,d,depth+1);face(ac.mid,c,d,depth+1)}
        return
      }
    }
    b.face('cityPool',tint,vertex(a),vertex(c),vertex(d),null,[...coord(a),...coord(c),...coord(d)])
  }
  return (p,q,r)=>face([...p,0],[...q,0],[...r,0])
}
