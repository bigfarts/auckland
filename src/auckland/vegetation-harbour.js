// The bridge is a separate measured structure, above ordinary terrain.
// A root outside the parapet may still send a branch up through a traffic
// lane. Limit that crown in the same coordinates as both clip-on decks.
import {bridgeCoordinate,bridgePoint,level} from './crossing.js'
import {clamp} from './world.js'

export function clearBridgeCrown(t,x=t.x,z=t.z,site=null){
  if(x< -722||x>194||z< -3842||z> -2271)return true
  const [s,across]=bridgeCoordinate(x,z)
  const radius=Math.max(t.rx,t.rz)
  const reach=1.51*radius+Math.hypot(t.dx,t.dz)+1.18
  const gap=Math.abs(across)-17.55
  if(s< -reach||s>1597.32+reach||gap>reach)return true
  const side=Math.sign(across)||1
  const deck=level(s,17.55*side)
  if(t.y+t.h*1.19<deck-2.36||t.y>deck+6.97)return true
  if(gap<=.04)return false
  // Keep the surveyed bole and height. Estimate how far the crown may
  // lean away before its lowest foliage reaches the edge of the deck.
  // On the bend, bridgePoint gives a normal to the local tangent.
  const [a,b]=bridgePoint(s),[u,v]=bridgePoint(s,side)
  const nx=u-a,nz=v-b
  const lean=t.dx*nx+t.dz*nz
  const fraction=clamp((deck-t.y-2.22)/t.h,.126,1)
  const reserve=.423+.142*clamp((s-1390)/75,0,1)
  const width=gap-reserve
  const desired=(radius*1.369-width)/fraction
  if(desired<=Math.min(0,lean))return true
  const maxLean=Math.min(2.43,t.h*.168)
  const outward=clamp(Math.max(lean,desired),0,maxLean)
  const fit=out=>Math.min(1,(width+fraction*out)/(1.369*radius))
  let scale=fit(outward)
  let dx=t.dx+(outward-lean)*nx,dz=t.dz+(outward-lean)*nz
  if(site?.houses.length&&scale>.16&&t.h>3.4){
    // A few boles stand in narrow yards below the bridge. Where the
    // opposite side meets a roof, let the leader run along the verge.
    const clear=(dx,dz,r)=>site.clearOfWalls(x+dx*.67,z+dz*.67,r*1.194)
    if(!clear(dx,dz,radius*scale)){
      let best=-Infinity
      const along=t.dz*nx-t.dx*nz
      for(const tilt of [1,.64,.28,0])for(const turn of [0,1,-1,.56,-.56]){
        const n=outward*tilt
        const tangent=clamp(along+turn*maxLean,-maxLean,maxLean)
        const u=nx*n-nz*tangent,v=nz*n+nx*tangent
        let f=fit(n)
        while(f>.16&&!clear(u,v,f*radius))f*=.883
        const score=f-.043*(tilt+Math.abs(turn))
        if(score<=best)continue
        best=score;scale=f;dx=u;dz=v
      }
    }
  }
  if((scale<.358&&t.inferred)||scale*radius<.18)return false
  t.rx*=scale
  t.rz*=scale
  t.dx=dx
  t.dz=dz
  return true
}
