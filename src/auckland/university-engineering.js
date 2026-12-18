// OSM 730161359 descends beneath the Engineering entrance deck on the
// east of Symonds Street. The ground-class LiDAR blurs this long cut
// into the verge. First returns on either side and beneath the trees
// give the two separate profiles on BA32 3604 and 3704.
import {axis,passage,guard,barrier,both} from './university-paths.js'

const pt=axis(1659.2,-313.7,.6999)
const open={cut:true,pass:true}
const walk=(v,h)=>pt(34.112,v,h)
const lower=passage(walk(-204.708,37.049),walk(-134,38.751),4.532,open)
guard(lower,1,0,lower.l,'parapet')
guard(lower,-1,0,lower.l,'cheek')
const covered=passage(walk(-134,38.751),walk(-116.5,39.108),4.532,
  {...open,under:true,soffit:3.599})
guard(covered,1,0,covered.l-2.259,'wall')
guard(covered,-1,0,covered.l,'wall')
const lobby=passage(walk(-116.5,39.108),walk(-113.932,39.163),4.532,open)
guard(lobby,-1,0,lobby.l,'cheek')

// A short flight goes up from the street to the upper landing, with
// the main entrance beside the overpass. Keep the open side secure.
const entry=passage(pt(30,-125.25,43.36),pt(36.495,-125.25,43.36),17.5,{...open,depth:.366})
guard(entry,-1)
barrier(entry,0,-8.68,0,3.217)
guard(entry,1,2.676,entry.l)
const stair=passage(pt(28.109,-119.211,42.792),pt(30,-119.211,43.36),5.432,{...open,n:4})
both(stair,'bank')
const lip=passage(pt(31.31,-116.5,43.36),pt(31.31,-110.102,43.029),2.62,open)
guard(lip,-1)
guard(lip,1,0,lip.l,'cheek')
