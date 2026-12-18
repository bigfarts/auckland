// Symonds Street Southern Underpass, OSM 26805204. Both ends are
// open to daylight. Only cut the ground beyond the street and beneath
// the actual stairwells. A street-level walk keeps its ordinary height.
import {between,passage,guard,barrier,both} from './university-paths.js'

const west=[1755.75,-426.3,37.875],east=[1758.65,-378.9,39.163]
const pt=between(west,east),exit=between(east,[1751.2,-369.85])
const length=Math.hypot(east[0]-west[0],east[1]-west[1])
const point=t=>pt(t,0,west[2]+t/length*(east[2]-west[2]))
const open={pass:true,cut:true}
const inside={pass:true,under:true,soffit:2.495}
const mouth=passage(west,point(1.672),3.45,{...open,under:true})
guard(mouth,-1,1.223,mouth.l,'cheek')
const through=passage(point(1.672),point(42.118),3.45,inside)
both(through,'wall')

// The public opening at Engineering turns left towards the stair on
// OSM 31755796. The lower flight is set back from the portal. The
// second flight returns to the footpath on the east of Symonds Street.
const gate=passage(point(42.118),point(length+.661),3.45,open)
guard(gate,-1,0,.302,'cheek')
guard(gate,1,0,gate.l-2.914,'bank')
const landing=passage(exit(0,0,39.163),exit(6.31,0,39.163),3.12,{...open,warning:'end'})
guard(landing,1,2.243,landing.l,'bank')
guard(landing,-1,1.008,landing.l,'bank')
const lower=passage(exit(6.31,0,39.163),exit(10.118,0,41.137),3.12,{...open,n:12})
both(lower,'bank')
const head=[1745.45,-374.4,43.342]
const top=between([1751.2,-369.85],head)
const turn=passage(top(-1.552,0,41.137),top(1.55,0,41.137),3.142,open)
guard(turn,-1,0,turn.l,'bank')
barrier(turn,0,-turn.w,0,turn.w,'bank')
const upper=passage(top(1.55,0,41.137),top(6.042,0,43.326),3.142,{...open,n:13})
both(upper,'bank')
passage(top(6.042,0,43.326),head,3.142,{...open,warning:'start'})
