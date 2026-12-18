import {tihiDecks} from './maungawhau-level.js'

// The gravel court and paved ātea sit directly on the ground.
// Stop pasture growing up through the two skins. Retain the grass
// below the elevated steel mesh and the open-riser timber flights.
export function tihiGround(g,b,stone){
  if(b.ox>1270||b.oz>2413||b.ox+b.size<1176||b.oz+b.size<2371)return
  g.fillStyle=stone
  for(const {a,b:q,c,d,finish} of tihiDecks){
    if(finish<2)continue
    g.beginPath()
    g.moveTo(a[0],a[2])
    g.lineTo(q[0],q[2])
    g.lineTo(c[0],c[2])
    g.lineTo(d[0],d[2])
    g.closePath()
    g.fill()
  }
}
