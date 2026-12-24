// A shallow interlock and an overlapping nose, in millimetres on a
// 273 x 326 mm reference pan. V increases uphill on both roof generators.
// Form the normal and the sheltered contact colours from the same offsets.
// No additional samplers, surface layers or geometry.
export function tileRelief(n,colour,normal){
  const size=n/8
  let state=45277
  const grain=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const rise=new Float32Array(size),roll=new Float32Array(size)
  const lap=new Float32Array(size),joint=new Float32Array(size)
  const curve=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  for(let k=0;k<size;k++){
    const u=(k+.5)/size
    const side=Math.min(u,1-u)
    const rib=curve(1-Math.abs((u-.145)/.136))
    const groove=curve(1-side/.051)
    roll[k]=9.5*rib-2.1*groove+1.23*curve(1-Math.abs((u-.582)/.38))
    joint[k]=.03*rib-.266*groove
    rise[k]=15.2*(1-u)*curve(u/.047)
    lap[k]=.059*(1-u)-.374*curve((u-.856)/.144)-.13*curve(1-u/.026)
  }
  const height=new Float32Array(n*n)
  const offsets=Int8Array.from({length:8},()=>Math.floor(grain()*5)-2)
  // Light aggregate and patina at about 5 cm. Wrap the grain around both
  // edges of the map, independently of the joints.
  const pits=Float32Array.from({length:64*64},()=>grain()-.5)
  const lines=new Float32Array(64*n)
  for(let x=0;x<n;x++){
    const u=64*x/n,a=Math.floor(u),b=(a+1)%64,t=curve(u%1)
    for(let y=0;y<64;y++)lines[y*n+x]=pits[64*y+a]*(1-t)+pits[64*y+b]*t
  }
  // Slight differences in seating and oxide run per unit. Shift an
  // entire joint together so a shaded seam always meets the bevel.
  for(let j=0;j<8;j++){
    const dx=Math.floor(grain()*5)-2
    for(let i=0;i<8;i++){
      const lift=.91+.18*grain(),thickness=.88+.24*grain()
      const bed=1.61*(grain()-.5)
      const tone=.23*(grain()-.5)
      const wear=.689+.622*grain()
      const corner=grain()-.5
      for(let y=0;y<size;y++){
        const v=(y+offsets[i]+size)%size
        const Y=j*size+y,h=64*Y/n
        const lo=n*Math.floor(h),hi=(lo+n)%(64*n),f=curve(h%1)
        for(let x=0;x<size;x++){
          const X=(i*size+x+dx+n)%n,p=Y*n+X
          const grit=grain()-.5,patina=lines[lo+X]*(1-f)+lines[hi+X]*f
          height[p]=bed+roll[x]*lift+rise[v]*thickness+.57*grit+1.6*patina
          const mould=corner*.056*(x/size-.5)*(1.3-y/size)
          const pigment=.883+tone+wear*(joint[x]+lap[v])+mould+.206*grit+.271*patina
          const q=4*p
          const excess=Math.max(0,pigment-.907)
          const toneMapped=Math.max(.06,pigment-excess*excess/(.093+excess))
          colour[q]=colour[q+1]=colour[q+2]=Math.round(toneMapped*255)
          colour[q+3]=255
        }
      }
    }
  }
  // Central differences in mm. The outermost samples share a joint
  // with the opposite edge of the repeating map.
  const invX=size/(2*273),invY=size/(2*326)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=y*n+x,k=4*p
    const gx=(height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n])*invX
    const gy=(height[((y+n-1)%n)*n+x]-height[((y+1)%n)*n+x])*invY
    const a=127/Math.sqrt(1+gx*gx+gy*gy)
    normal[k]=128+a*gx
    normal[k+1]=128+a*gy
    normal[k+2]=128+a
    normal[k+3]=255
  }
}
