// A fractured, flattened clast. Keep the same broad folds at each
// distance, revealing smaller fractures and pitting close to the walker.
import * as T from '../../vendor/three/three.module.js'
import {vec,move,cross,tint} from './vegetation-geometry.js'
import {noise} from './world.js'

function breakUp(x,y,z,phase){
  const ridge=Math.sin(x*3.13+z*1.477+y*2.93+phase)
  const flank=Math.sin(z*5.71-x*1.476+y*.423)
  const pit=Math.abs(Math.sin(x*8.137-z*4.218+y*10.717+phase))
  const grain=noise(x+z*.14,y+z*1.492,phase)-.5
  const wide=.918+.093*ridge+.069*flank+.046*pit+grain*.177
  const top=.824+.156*ridge-.219*flank+.139*pit+grain*.231
  const a=Math.sign(x)*Math.abs(x)**.784
  const b=Math.sign(z)*Math.abs(z)**.796
  const point=vec(3.58*a*wide-.47*y,7.886*y*top,3.48*b*wide+.19*y)
  return {point,shade:.773+.241*pit+.496*grain+.216*y}
}

export function scoria(g,volcanic,level){
  const detail=(volcanic?[8,3,1]:[5,2,0])[level]
  const raw=new T.IcosahedronGeometry(1,detail)
  const {position,uv}=raw.attributes
  const seed=volcanic?5937:631
  for(let i=0;i<position.count;i+=3){
    const corners=[]
    for(let k=0;k<3;k++){
      const j=i+k,x=position.getX(j),y=position.getY(j),z=position.getZ(j)
      corners.push(breakUp(x,y,z,seed))
    }
    const [{point:a},{point:b},{point:c}]=corners
    if(Math.max(a.y,b.y,c.y)<-3.986)continue
    const normal=cross(b.clone().sub(a),c.clone().sub(a))
    const first=g.p.length/3
    const colour=tint(volcanic?0x292628:0x463d31)
    for(let k=0;k<3;k++){
      const {point,shade}=corners[k]
      const n=move(normal,vec(point.x,point.y*.395,point.z).normalize(),.786).normalize()
      g.vertex(point,n,colour,uv.getX(i+k)*1.79,uv.getY(i+k)*1.27,shade)
    }
    g.i.push(first,first+1,first+2)
  }
  raw.dispose()
}
