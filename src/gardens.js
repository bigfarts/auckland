// Small planter shrubs for porches. Each shoot folds lengthwise across
// its midrib and shares corners, continuous normals and a garden atlas.
import {V,PI,rand,rgb,shade,mix} from './mesh.js'
const up=V(0,1,0)
const polar=(a,r,y=0)=>V(Math.sin(a)*r,y,Math.cos(a)*r)
const lerp=(a,b,t)=>a.clone().lerp(b,t)
const atlasUV=[
  [0,.531,.496,.531,.496,.999,0,.999],
  [.503,.531,.998,.531,.998,.999,.503,.999],
  [0,.003,.496,.003,.496,.525,0,.525],
  [.503,.003,.999,.003,.999,.525,.503,.525]
]
function spray(b,p,dir,width,roll,col,type=0,ao=.64){
  const axis=dir.clone().normalize()
  const across=V().crossVectors(axis,Math.abs(axis.y)>.975?V(1,0,0):up).normalize().applyAxisAngle(axis,roll)
  const n=V().crossVectors(across,axis).normalize()
  const v=across.clone().multiplyScalar(width*.5)
  const tip=p.clone().addScaledVector(dir,1)
  const q=tip.clone().addScaledVector(n,rand(-.22,.22)*width)
  const normals=[n.clone().addScaledVector(across,-.6).normalize(),n.clone().addScaledVector(across,.6).normalize(),
    n.clone().addScaledVector(axis,.4).addScaledVector(across,.5).normalize(),n.clone().addScaledVector(axis,.4).addScaledVector(across,-.5).normalize()]
  const uv=atlasUV[type],l=uv[0],t=uv[1],r=uv[2],h=uv[7]
  function point(u,y){
    const a=2*u-1
    return lerp(p,q,y).addScaledVector(v,a)
      .addScaledVector(n,width*(.108*(1-a*a)+.063*Math.sin(PI*y)))
  }
  // Neighbouring patches use identical positions, normals and UVs.
  // Share their corners along each upright, preserving the split normals.
  const cols=type===2?2:3,g=b.batch('garden'),tint=rgb(col)
  for(let i=0;i<=cols;i++){
    const a=i/cols
    const lo=lerp(normals[0],normals[1],a).normalize()
    for(let j=0;j<=2;j++){
      const k=g.p.length/3,f=j*.5
      b.vert(g,point(a,f),lo,tint,mix(l,r,a),mix(t,h,f),mix(ao,1,f))
      if(i&&j)g.i.push(k-4,k-1,k,k-4,k,k-3)
    }
  }
}

export function shrub(b,x,y,z,size,kind=0){
  const start=V(x,y-.04,z)
  const count=kind===1?26:kind===2?6:10
  for(let i=0;i<count;i++){
    const a=i*2.4,y=rand(.46,1.1),r=(1.3-y)*rand(.5,.98)
    const d=polar(a,size*r,size*y)
    spray(b,start,d,size*rand(.83,1.35),rand(-1.1,1.1),shade(0xf5f3de,rand(.64,1.48)),kind,.43)
  }
}
