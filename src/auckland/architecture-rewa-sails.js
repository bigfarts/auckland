// Three adjacent fabric shades in the open court. Each is a quadratic
// fit to laser returns at the indicated origin, in campus coordinates.
// The bowed outlines follow the measured edges and the vertical aerial.
import {frame} from './architecture-frame.js'
import {V} from '../mesh.js'
import {schoolAxes,schoolPoint} from './architecture-rewa-plan.js'

const supports=[[.31,18.44],[8.97,17.72],[8.63,26.29],[2.84,24.19],
  [15.39,20.04],[15.03,28.37],[23.79,18.65],[24.03,26.98]]
const cloths=[
  [0x4e988a,[0,1,2,3],[[.61,18.71],[8.47,17.96],[8.25,25.96],[3.05,23.92]],
    [.392,-.697,-.597,.289],[4.62,21.8,40.285,-.01774,.01543,.03653,.01732,.01059]],
  [0x305849,[1,4,5,2],[[9.62,17.99],[15.04,20.32],[14.74,27.94],[9.09,25.67]],
    [.321,-.652,-.481,.607],[12,23.75,41.158,.21136,-.02482,-.05412,.03275,.00338]],
  [0x457467,[4,6,7,5],[[15.8,20.23],[23.46,19.02],[23.71,26.66],[15.39,27.95]],
    [.787,-.65,-.722,.783],[19.58,23.75,42.027,-.00889,.05171,.07427,.00773,-.00241]]
]

export function schoolShades(b){
  fittedShade(b,schoolAxes,schoolPoint,36,supports,cloths)
}

// Use the tangent at each cloth vertex, including the underside. A
// per-triangle normal makes a continuous canopy look like folded tiles.
export function fabric(b,site,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  return (tone,points,gradients,d)=>{
    const top=points.map(([u,h,v])=>{
      const [x,z]=site(u,v)
      return [x,h,z]
    })
    const ns=gradients.map(([u,v])=>V(v*s-u*c,1,-u*s-v*c).normalize())
    b.face('paint',tone,top[0],top[1],top[2],top[3],null,null,ns)
    const low=top.reverse().map(([x,h,z])=>[x,h-d,z])
    b.face('paint',tone,low[0],low[1],low[2],low[3],null,null,ns.reverse().map(n=>n.negate()))
  }
}

export function paddedSupport(b,x,z,y,top,height,metal,pad){
  // Match the angular phase of vertical pipe walls. Omit buried caps.
  function post(base,h,r,colour,n){
    b.pipe([x,base,z],[x,h,z],r,colour,'paint',r,n,false)
    const rim=t=>[x+r*Math.sin(t),h,z+r*Math.cos(t)]
    const step=2*Math.PI/n
    for(let i=1;i<n-1;i++)b.face('paint',colour,rim(0),rim(step*i),rim(step*(i+1)))
  }
  post(y+height,top,.064,metal,5)
  post(y,y+height,.108,pad,6)
}

// A neighbouring sheet can meet the same support at a different
// height. Only one owner emits the pole and its collision geometry.
export function fittedShade(b,axes,site,low,supports,cloths){
  const f=frame(b,axes,0),n=b.level===0?7:b.level===1?5:4
  const panel=fabric(b,site,axes[2])
  const tops=supports.map(()=>-Infinity)
  for(const [tone,poles,corners,bow,plane] of cloths){
    const [[l,t],[r,u],[a,d],[c,v]]=corners
    const [X,Z,Y,h,k,p,m,w]=plane
    function surface(i,j){
      const x=i/n,z=j/n
      const dx=4*z*(1-z)*(bow[3]*(1-x)+bow[1]*x)
      const dz=4*x*(1-x)*(bow[0]*(1-z)+bow[2]*z)
      const U=((1-x)*l+x*r)*(1-z)+((1-x)*c+x*a)*z+dx
      const V=((1-x)*t+x*u)*(1-z)+((1-x)*v+x*d)*z+dz
      const du=U-X,dv=V-Z
      return [U,Y+du*(h+du*m+dv*p)+dv*(k+dv*w),V]
    }
    const grid=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>surface(i,j)))
    const edge=([x,y,z])=>[x,y+.012,z]
    const rim=(a,c)=>f.strip(edge(a),edge(c),.065,0x345341,[0,1,0])
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const a=grid[i][j],c=grid[i][j+1],d=grid[i+1][j+1],e=grid[i+1][j]
      if(f.far)f.face(tone,a,c,d,e)
      else{
        const points=[a,c,d,e]
        const slopes=points.map(([u,,v])=>{
          const x=u-X,z=v-Z
          return [h+2*m*x+p*z,k+2*w*z+p*x]
        })
        panel(tone,points,slopes,.023)
      }
      if(f.coarse)continue
      if(!i)rim(a,c)
      if(!j)rim(a,e)
      if(i===n-1)rim(e,d)
      if(j===n-1)rim(c,d)
    }
    for(const [i,slot] of poles.entries()){
      const [u,v]=supports[slot],tip=grid[i===1||i===2?n:0][i>1?n:0],h=tip[1]+.122
      f.line(tip,[u,h,v],f.coarse?.046:.028,0xa3a8a3)
      tops[slot]=Math.max(tops[slot],h+.085)
    }
  }
  for(const [i,[u,v,adjacent]] of supports.entries()){
    if(adjacent)continue
    const [x,z]=site(u,v)
    const y=f.far?low:b.ground(x,z)-.046
    if(f.coarse)f.line([u,y,v],[u,tops[i],v],.125,0x43534e)
    else paddedSupport(b,x,z,y,tops[i],.728,0x43534e,0x526b5d)
    if(!f.far)b.hit(x,z,.125,.125)
  }
}
