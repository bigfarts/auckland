// Curved folded metal roof and the exposed glulam support lattice.
// The spine points toward Quail. The three sloping glass pergolas
// outside the leaf follow the separately mapped porch footprints.
import {tip,roofHeight,roofEdge,axis,kowhaiPoint} from './architecture-kowhai-plan.js'

const top=0x827677,dark=0x352923,wood=0xb48a60,rim=0x473530
const beam=0xb08054,post=0x2b2e2f
const at=([x,z],d=0)=>[x,roofHeight(x,z)+d,z]
const xyz=([u,y,v])=>{const [x,z]=kowhaiPoint([u,v]);return [x,y,z]}

function timber(b,col,...points){
  const uv=points.flatMap(([x,y,z])=>[-40*128-12-z,x+y])
  const [a,c,d,e]=points.map(xyz)
  b.face('archAisle',col,a,c,d,e,uv)
}

function leaf(bld,f){
  const soffit=(col,...p)=>f.far?f.face(col,...p):timber(bld,col,...p)
  const n=f.coarse?24:36
  const base=k=>.259-tip+2*tip*k/n
  const side=(k,s)=>[base(k),roofEdge(base(k),s)]
  const rows=f.coarse?4:8
  function v(k,j){
    const x=base(k)
    return [x,.057+(2*j/rows-1)*(roofEdge(x,1)-.057)]
  }
  for(let k=0;k<n;k++){
    for(let j=0;j<rows;j++){
      const a=v(k,j),b=v(k,j+1),c=v(k+1,j+1),d=v(k+1,j)
      if(!k){
        f.face(top,at(a),at(c),at(d),null,25)
        soffit(wood,at(a,-.18),at(d,-.18),at(c,-.18))
      }else if(k===n-1){
        f.face(top,at(a),at(b),at(c),null,25)
        soffit(wood,at(a,-.18),at(c,-.18),at(b,-.18))
      }else{
        f.face(top,at(a),at(b),at(c),at(d),25)
        soffit(wood,at(a,-.18),at(d,-.18),at(c,-.18),at(b,-.18))
      }
    }
    for(const s of [-1,1]){
      const a=side(k,s),d=side(k+1,s)
      const [l,r]=s>0?[a,d]:[d,a]
      f.face(rim,at(l,-.18),at(r,-.18),at(r),at(l))
      f.strip(at(l,.018),at(r,.018),.114,dark,[0,1,0])
    }
    f.strip(at(v(k,rows/2),.038),at(v(k+1,rows/2),.038),.097,rim,[0,1,0])
    if(!k||f.coarse)continue
    // Curved narrow ribs perpendicular to the central spine.
    for(let j=0;j<rows;j++){
      const a=v(k,j),d=v(k,j+1)
      f.strip(at(a,.024),at(d,.024),.034,dark,[0,1,0])
    }
  }
}

// Diagonal laminated beams in short chords against the double-curved
// soffit. Clip to the outer face of the timber shell. Keep the
// intersections in a common plane, as in the reference interior.
function lattice(bld,f,shell){
  function chord(x,z,u,v,depth,width){
    const l=Math.hypot(u-x,v-z),nx=(z-v)/l*width*.5,nz=(u-x)/l*width*.5
    const n=Math.ceil(l/1.41)
    let prior
    for(let k=0;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n
      const p=[a+nx,b+nz],q=[a-nx,b-nz]
      const cut=[at(p,-.145),at(q,-.145),at(q,-depth),at(p,-depth)]
      if(prior){
        timber(bld,beam,prior[3],cut[3],cut[0],prior[0])
        timber(bld,beam,prior[1],cut[1],cut[2],prior[2])
        timber(bld,0xc89c70,cut[2],cut[3],prior[3],prior[2])
      }
      prior=cut
    }
  }
  chord(-7.28,.045,7.63,.045,.475,.16)
  if(f.coarse)return
  for(const s of [-.86,.86]){
    for(let offset=-5.59;offset<6.3;offset+=2.95){
      const hits=[]
      for(const [i,[x,z]] of shell.entries()){
        const [u,v]=shell[(i+1)%shell.length]
        const a=x-offset-s*z,d=u-offset-s*v
        if((a<0)===(d<0))continue
        hits.push([x+(u-x)*a/(a-d),z+(v-z)*a/(a-d)])
      }
      if(hits.length===2)chord(...hits[0],...hits[1],.427,.124)
    }
  }
}

const pergolas=[
  [[-3.761,4.11],[-5.94,2.58],[[-4.51,8.67],[-5.891,7.734],[-7.23,6.371],[-8.41,4.82]]],
  [[3.33,4.12],[6.7,1.826],[[4.54,8.49],[6.05,7.56],[7.52,6.38],[8.84,4.79],[9.81,3.21]]],
  [[-5.93,-2.46],[3.67,-3.887],[[-8.86,-2.99],[-7.89,-4.73],[-6.82,-6.16],[-5.65,-7.3],
    [-3.99,-8.38],[-2.23,-9.3],[-.47,-9.78],[1.33,-9.96],[3.18,-9.88],[5.18,-9.51]]]
]
function canopy(b,f,left,right,edge,screens){
  const n=edge.length-1
  function joist(a,c,h=.109){
    if(f.far)f.strip(a,c,h,post,[0,1,0])
    else f.line(a,c,h,post,.076)
  }
  let prior
  for(const [j,[x,z]] of edge.entries()){
    const u=left[0]+(right[0]-left[0])*j/n,v=left[1]+(right[1]-left[1])*j/n
    const a=[u,27.98,v],p=[x,27.505,z]
    if(!f.far){
      b.hit(...kowhaiPoint([x,z]),.096,.096,-axis[2])
      joist(a,p,j&&j<n?.073:.11)
    }
    f.box(x,24.48,z,.095,3.048,.095,post)
    if(prior){
      const [c,d]=prior
      joist(p,d)
      if(f.far)f.face(0x7a8585,c,d,p,a)
      else{
        b.face('paua',0x859aa1,xyz(c),xyz(d),xyz(p),xyz(a))
        if(screens){
          const [X,Z]=kowhaiPoint([x,z]),[U,V]=kowhaiPoint([d[0],d[2]])
          b.hit((X+U)*.5,(Z+V)*.5,Math.hypot(U-X,V-Z),.055,Math.atan2(Z-V,U-X))
          const lower=[x,25.913,z],end=[d[0],25.913,d[2]]
          f.face(0xa4a7a3,lower,end,d,p)
          f.face(0xb7b9b6,p,d,end,lower)
          joist([x,25.91,z],[d[0],25.91,d[2]],.063)
        }
      }
    }
    prior=[a,p]
  }
}

export function gardenRoof(b,f,shell){
  leaf(b,f)
  if(!f.far)lattice(b,f,shell)
  for(const [i,args] of pergolas.entries())canopy(b,f,...args,i===2)
}
