// North Wharf's old 1067 mm sidings survive flush in the pedestrian
// paving. These are separate from the tram line on Jellicoe Street.
// OSM ways 974235738–43 and 988988729–30. Auckland Council's Wynyard
// industrial heritage inventory identifies the exposed steel rails.
const routes=[
  [[793.25,-1732.4],[732.35,-1753.6],[665.85,-1777.55],[645,-1784.5],[618.2,-1793.85],
    [554,-1816.05],[536.65,-1822.1],[523.75,-1826.55],[487.15,-1839.25],
    [467.8,-1845.95],[446.15,-1853.45],[379.3,-1876.65]],
  [[380.55,-1880],[447.55,-1856.85],[469.1,-1849.55],[488.45,-1842.8],[507.2,-1836.25],
    [537.95,-1825.6],[554.85,-1819.8],[573.6,-1813.35],[619.35,-1797.55],
    [646.3,-1788.3],[667.1,-1781],[685.85,-1774.5],[730.5,-1758.55],
    [751.55,-1751.05],[794.35,-1736.2]],
  [[732.35,-1753.6],[743.85,-1751.9],[751.55,-1751.05],[757.25,-1751.2]],
  [[693.3,-1774.2],[685.85,-1774.5],[677.4,-1775.15],[665.85,-1777.55]],
  [[619.35,-1797.55],[632,-1791.1],[645,-1784.5]],
  [[618.2,-1793.85],[632,-1791.1],[646.3,-1788.3]],
  [[730.5,-1758.55],[737.65,-1757.3],[741.4,-1756.9]],
  [[667.1,-1781],[672.85,-1780.05],[676.35,-1779.9]]
]

// Clip the steel to the same terrain triangles as the pedestrian apron.
// Otherwise a rise of a few millimetres at a seam hides the running face.
function span(b,height,step,x,z,u,v,side,tint,offset){
  const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  const nx=dz/len,nz=-dx/len,d=side*.568
  const cuts=[0,1]
  const split=(a,t)=>{
    if(Math.abs(t)<1e-9)return
    const start=Math.min(a,a+t),end=Math.max(a,a+t)
    for(let k=Math.ceil(start/step);k*step<end;k++){
      const w=(k*step-a)/t
      if(w>.00001&&w<.99999)cuts.push(w)
    }
  }
  split(x+d*nx,dx)
  split(z+d*nz,dz)
  split(x+z+d*(nx+nz),dx+dz)
  cuts.sort((a,c)=>a-c)
  let prior=0
  for(let i=1;i<cuts.length;i++){
    const t=cuts[i]
    if((t-prior)*len<.00036)continue
    const l=prior
    prior=t
    const m=(l+t)*.5
    if(!b.covers(x+d*nx+m*dx,z+d*nz+m*dz))continue
    const point=(f,r,h)=>{
      const X=x+(d+r)*nx+dx*f,Z=z+(d+r)*nz+dz*f
      return [X,height(X,Z)+.132+offset+h,Z]
    }
    function strip(a,c,y,col,mat){
      b.face(mat,col,point(l,a,y),point(t,a,y),point(t,c,y),point(l,c,y))
    }
    const gap=side<0?.098:.057,outer=side>0?.098:.057
    strip(-outer,gap,.0051,0x49423b,'stripe')
    strip(-.036,.036,.0119,tint,'metal')
    if(b.level)continue
    strip(-.025,.025,.0137,0x937766,'lookoutRail')
    strip(-outer-.017,-outer,.005,0x867a69,'paint')
    strip(gap,gap+.017,.005,0x847663,'paint')
  }
}

export function portRails(b,height,step){
  if(b.ox>795||b.oz> -1731||b.ox+b.size<378||b.oz+b.size< -1881)return
  const r=b.size*.5+1.54
  for(let k=0;k<routes.length;k++){
    const path=routes[k]
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      if(Math.min(x,u)>b.cx+r||Math.min(z,v)>b.cz+r||
        Math.max(x,u)<b.cx-r||Math.max(z,v)<b.cz-r)continue
      for(const side of [-1,1]){
        span(b,height,step,x,z,u,v,side,(k+i)%2?0x705243:0x674b3a,k*.00074)
      }
    }
  }
}
