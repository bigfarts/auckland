// Symonds Street Northern Underpass. Public approaches and stair
// footprint from OSM 23893920, 36224719 and 918132382. Widths, street
// and exposed landing elevations from BA32 3604. The concealed grades,
// folded stair inside the shelter, wall finishes and lights are inferred.
import {between,passage,guard,barrier,both} from './university-paths.js'

const pt=between([1884.25,-526.4],[1850,-560.9])
const outside={pass:true,cut:true}
const flight=n=>({...outside,n})
const tunnel={pass:true,under:true,soffit:2.493}
const axis=(t,h)=>pt(t,0,h)
const east=passage(axis(-7.096,33.53),axis(1.92,33.237),3.45,outside)
guard(east,1,0,east.l,'bank')
guard(east,-1,0,1.249,'bank')
guard(east,-1,3.613,east.l,'bank')
const turn=passage(pt(-5.847,-2.92,33.467),pt(-3.483,-2.92,33.397),2.39,outside)
guard(turn,-1,0,turn.l,'bank')
barrier(turn,0,-turn.w,0,turn.w,'cheek')
const step=(t,h)=>pt(t,-2.92,h)
both(passage(step(-3.483,33.397),step(-.219,35.106),2.39,flight(10)),'bank')
both(passage(step(-.219,35.106),step(.792,35.106),2.39,outside),'bank')
both(passage(step(.792,35.106),step(3.594,36.617),2.39,flight(9)),'bank')

const half=passage(axis(1.92,33.237),axis(26.73,33.751),3.45,tunnel)
both(half,'wall')
const rise=passage(axis(26.73,33.751),axis(46.61,34.842),3.45,tunnel)
guard(rise,1,0,rise.l,'wall')
guard(rise,-1,0,1.444,'wall')
guard(rise,-1,3.524,rise.l,'wall')

// The centre doorway and the change of direction occupy the red roof
// outline, leaving the street over the main corridor entirely intact.
const lower=passage(pt(29.214,-1.725,33.886),pt(29.214,-3.743,34.914),2.08,flight(6))
both(lower,'bank')
const flat=passage(pt(30.254,-4.689,34.914),pt(28.174,-4.689,34.914),1.892,outside)
guard(flat,1,0,flat.l,'bank')
barrier(flat,0,-flat.w,0,flat.w,'cheek')
const upper=passage(pt(28.174,-4.689,34.914),pt(24.49,-4.689,36.781),1.892,flight(11))
both(upper,'bank')

// The western entrance flares into a turning landing and two short
// flights up towards the main campus. Keep the turn inside the recess.
const portal=passage(axis(46.61,34.842),axis(49.167,35.352),3.45,outside)
guard(portal,-1,0,portal.l-1.636,'bank')
guard(portal,1,0,portal.l,'bank')
const face=passage([1849.85,-561.38,35.35],[1844.72,-561.38,35.422],2.762,outside)
guard(face,-1,1.327,face.l,'bank')
guard(face,1,.924,face.l,'bank')
both(passage([1844.72,-561.38,35.422],[1842.113,-561.38,36.829],2.762,flight(8)),'bank')
const middle=passage([1842.113,-561.814,36.829],[1840.476,-561.814,36.861],3.633,outside)
guard(middle,-1,0,middle.l,'bank')
const last=passage([1840.476,-562.378,36.861],[1838.035,-562.378,37.855],2.505,flight(6))
both(last,'bank')
