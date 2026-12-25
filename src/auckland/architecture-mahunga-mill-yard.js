import {axis,edges,mill} from './architecture-mahunga-mill-plan.js'
import {mobilityStencil} from './streetscape-mobility.js'

// The footway broadens outside the entrance. The striped aisle reaches
// this apron between two marked spaces. Share the same paint under
// vehicles and in the distant mask instead of adding guessed wheel stops.
export function millPaint(g,ink,b,pad=0,s=null){
  if(!s){
    const h=b.size*.5+pad
    if(Math.abs(b.cx-3776)>h+8||Math.abs(b.cz-9768)>h+15)return
  }
  const q=s||b.region?.at?.(3776,9766)
  if(!q||q.i!==3||q.j!==8||!q.b?.some(mill.unit))return
  const [x,z,a]=axis,c=Math.cos(a),d=Math.sin(a)
  g.save()
  g.transform(c,d,-d,c,x-(s?.x??0),z-(s?.z??0))
  g.fillStyle=ink.tar
  g.fillRect(61.15,37.02,6.62,26.92)
  g.fillStyle=s?'#00ba00':'#00c400'
  g.fillRect(61.15,37.02,2.11,8.96)
  g.fillRect(61.15,45.98,3.07,5.24)
  g.lineWidth=s?.131:.092
  g.lineCap='butt'
  g.beginPath()
  const line=(x,z,u,v)=>{g.moveTo(x,z);g.lineTo(u,v)}
  for(const i of [0,1,6,7,8,9]){
    const v=edges[i]
    line(i<2?63.26:62.58,v,67.08,v)
  }
  line(63.26,edges[0],63.26,edges[2])
  line(62.58,edges[5],62.58,edges[9])
  g.strokeStyle=ink.roadWhite
  g.stroke()
  g.beginPath()
  const l=64.22,r=66.79,t=edges[3],h=edges[4]
  for(const i of [2,3,4,5])line(i===2?63.26:i===5?62.58:l,edges[i],67.08,edges[i])
  line(r,t,r,h)
  for(const sum of [112.95,114.21,115.47,116.73]){
    const a=Math.max(l,sum-h),c=Math.min(r,sum-t)
    line(a,sum-a,c,sum-c)
  }
  g.strokeStyle=ink.roadAmber
  g.stroke()
  mobilityStencil(g,66.37,46.73,0,1,ink.roadAmber)
  mobilityStencil(g,65.97,52.5,0,1,ink.roadAmber)
  g.restore()
}
