// Remove underlying terrain only inside the actual cuts and slabs.
import {walks} from './university-paths.js'
import {glennCut} from './university-glenn-plan.js'
import {houseCut} from './university-house-plan.js'
import {hiwaCut} from './university-science-hiwa-plan.js'

export function openCampus(g){
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#000'
  glennCut(g)
  houseCut(g)
  hiwaCut(g)
  // Stay just within the General Library entrance slab and door sill.
  // Without this cut the surrounding courtyard slopes through the lobby.
  g.save()
  const c=Math.cos(.6934193),s=Math.sin(.6934193)
  g.transform(c,s,-s,c,1714.9,-574)
  g.fillRect(47.69,-24.201,11.83,16.702)
  g.fillRect(59.473,-17.991,.61,6.14)
  g.restore()
  // Student Commons atrium, upper walk and Quad-side gallery. Their
  // physical slabs are part of the building, separate from the court.
  g.save()
  const a=Math.cos(.6977826),b=Math.sin(.6977826)
  g.transform(a,b,-b,a,1707.9,-507.85)
  g.fillRect(7.845,-18.909,10.049,18.847)
  g.fillRect(18.602,.157,13.647,3.679)
  g.fillRect(18.381,25.812,8.147,3.417)
  g.restore()
  // Engineering foyer. Its slab is independent of the two levels of
  // pavement outside the doors.
  g.save()
  const u=Math.cos(.6999),v=Math.sin(.6999)
  g.transform(u,v,-v,u,1659.2,-313.7)
  g.fillRect(30.09,-77.91,12.8,24.40)
  g.restore()
  for(const m of walks){
    if(!m.cut)continue
    const w=m.w+.018
    const p=m.point(-.026,-w)
    g.beginPath()
    g.moveTo(p[0],p[2])
    for(const [t,v] of [[-.026,w],[m.l+.026,w],[m.l+.026,-w]]){
      const q=m.point(t,v)
      g.lineTo(q[0],q[2])
    }
    g.closePath()
    g.fill()
  }
  g.restore()
}
