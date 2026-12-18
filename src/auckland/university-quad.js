// LINZ 2024 ground and first returns, BA32 3604 / 3704. The public
// stair on OSM 53725632 reaches the same landing as the Student Commons
// passage. The laser ground class alone runs below that suspended floor.
import {axis,between,passage,guard,barrier,both} from './university-paths.js'

const pt=axis(1707.9,-507.85,.69778362)
const alfred=between(pt(13.1,-18.88),[1742.15,-526])
const open={pass:true,cut:true}
const tread=(n,tint)=>({...open,n,tint})
const enter=(u,h)=>alfred(u,0,h)
const entrance=enter(0,45.60)
const head=enter(2.338,45.60)
const toe=enter(7.892,42.914)
const silt=enter(9.77,42.937)
// Campus Archaeological Assessment (2026), Appendix 14, p. 58. The
// Alfred Street stair has red-brown treads and bright metal handrails.
const brick={...open,tint:0xaa6950,rail:0xc6cccb}
both(passage(entrance,head,3.68,{...brick,warning:'end'}),'bank')
both(passage(head,toe,3.68,{...brick,n:16,railLights:true}),'bank')
both(passage(toe,silt,3.68,{...brick,warning:'start'}),'cheek')

// OSM 1343431863. A separate deck across the lower corridor to the
// Kate Edger terrace. Ground at midspan is neither of the two levels.
const deck=passage(pt(26.45,27.76,45.6),pt(37.61,27.76,45.6),3.684,{...open,depth:.311})
both(deck)
const terrace=passage(pt(37.61,28.93,45.6),pt(58.46,28.93,45.6),7.026,{...open,depth:.311})
guard(terrace,1,0,18.772)
barrier(terrace,0,.91,0,3.515)
barrier(terrace,terrace.l,-3.495,terrace.l,3.384)
const turn=passage(pt(56.35,33.74,45.60),pt(58.46,33.74,45.60),2.601,open)
guard(turn,1)
barrier(turn,0,-1.27,0,1.27)

// OSM 1338983131. The outer stair breaks into short flights, with a
// much lower walkway immediately beside it. Check the lower passage
// first against a walker's previous height so neither catches the other.
const outer=[
  [58.46,45.60],[61.38,44.72,5],[62.43,44.72],[65.79,43.746,6],
  [67.92,43.746],[70.32,43.09,4],[71.44,43.09],[73.85,42.37,4],[76.81,42.37]
]
const front=(u,h)=>pt(u,33.74,h)
for(let i=1;i<outer.length;i++){
  const [a,y]=outer[i-1],[b,h,n]=outer[i]
  const m=passage(front(a,y),front(b,h),2.601,tread(n,0xbcb6a9))
  guard(m,-1,0,m.l,'bank')
  guard(m,1,0,m.l,'cheek')
}

// The lower path follows OSM 1343431864 along the side of the building,
// then turns SE along 1343431870. Retaining cheeks close the cut beneath
// the upper bridge. Their ends leave the full clear width for the turn.
const passageway=(v,h)=>pt(35.33,v,h)
const lane=(u,h)=>pt(u,31.265,h)
const side=passage(passageway(12.375,42.687),passageway(25.846,42.47),2.882,open)
guard(side,-1,0,side.l,'cheek')
guard(side,1,0,side.l,'cheek')
const low=passage(passageway(25.846,42.47),passageway(32.42,42.426),2.882,{...open,under:true})
guard(low,-1,0,4.266,'cheek')
guard(low,1,0,low.l,'cheek')
barrier(low,low.l,-low.w,low.l,low.w,'cheek')
const lobby=passage(lane(36.771,42.426),lane(58.46,42.418),2.31,{...open,under:true,soffit:2.728})
both(lobby,'wall')
const lower=passage(lane(58.46,42.418),lane(76.77,42.305),2.31,{...open,warning:'end'})
guard(lower,-1,0,lower.l,'bank')
guard(lower,1,0,lower.l,'cheek')

// The lower stairwell is divided into two flights separated by a level
// landing. OSM 1343431877 and 31755801, reaching the western mouth of
// the Southern Underpass. The parallel path above remains at street level.
const first=passage(lane(76.77,42.305),lane(81.224,40.023),2.31,tread(13))
const landing=passage(lane(81.224,40.023),lane(83.258,40.023),2.31,open)
const final=passage(lane(83.258,40.023),lane(87.042,37.875),2.31,tread(12))
both(first,'bank')
both(landing,'bank')
both(final,'bank')

// Public walk beneath the Kate Edger frontage, in front of 315 on
// OSM 27595376. Take the pavement just beneath the actual façade at
// u=86.292 to leave the glazed elevation visible behind the columns.
const court=passage(pt(88.555,-51.2,38.03),pt(88.555,-32.13,38.03),2.39,open)
guard(court,-1,0,court.l,'curtain')
const flank=passage(pt(87.942,-32.13,38.03),pt(87.942,30.11,37.875),3.616,open)
guard(flank,-1,0,flank.l,'curtain')
guard(flank,1,1.355,flank.l,'cheek')
const foyer=passage(lane(87.042,37.875),lane(90.99,37.875),2.31,open)
guard(foyer,-1,2.708,foyer.l,'cheek')
barrier(foyer,foyer.l,-foyer.w,foyer.l,foyer.w,'cheek')

// The street path crosses the diagonal entrance at its very first bay.
// Preserve a complete sidewalk from the upper stair to Symonds Street.
const apron=passage(pt(76.81,33.74,42.37),pt(92.53,33.74,42.237),2.601,open)
guard(apron,-1,2.044,13.321)
guard(apron,1,0,13.321,'cheek')
