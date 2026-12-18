// Street-height arrivals, Campbell House, 70 Lorne Street. Dimensions
// and finishes are fitted to the completed building and public stairs.
// https://architecturenow.co.nz/articles/student-rooming/
// https://www.unilodge.co.nz/student-accommodation-auckland/unilodge-auckland-central/gallery
// https://en.uhomes.com/nz/auckland/detail-apartments-1687768
import {campbell as p,campbellSteps as stair,stepHeight} from './architecture-campbell-plan.js'
import {plateUV} from './architecture-plate.js'

const steel=0x9a9c99,brushed=0x777e7b,granite=0x656663,salt=0xb7b4a8
const carbon=0x212526,ink=0x111717,stone=0x868783,oak=0x9b7755
const ivory=0xd4d3cb,silver=0xb9bdc0,brass=0xc6ab76
const glow=0xffe3a7
const level=p.threshold,top=30.89

// Both local frames use +u up the street and +v towards the building.
// Transform into a right-handed renderer frame by negating v.
function slab(b,l,r,c,d,y,h,col,id='paint'){
  b.box((l+r)*.5,(y+h)*.5,-(c+d)*.5,r-l,h-y,d-c,col,id,.78)
}
function tile(b,l,r,c,d,y,col,id='paint'){
  b.face(id,col,[l,y,-c],[r,y,-c],[r,y,-d],[l,y,-d])
}
function fascia(b,l,r,y,h,v,col,id='paint'){
  b.face(id,col,[l,y,-v],[r,y,-v],[r,h,-v],[l,h,-v],null,[.71,.71,.99,.99])
}
function light(b,x,v,y,w,d,c=glow){
  b.face('archLantern',c,[x-w,y,-v-d],[x+w,y,-v-d],[x+w,y,-v+d],[x-w,y,-v+d])
}

function rail(b,v){
  const h=stair.top,k=stair.bottom,run=stair.span
  const bar=(a,c,t)=>[a,c+t,-v]
  const z=.945,r=.0272
  for(const [x,y] of [[-.294,k],[.635,stepHeight(2)],[run-.51,stepHeight(8)],[run+.277,h]]){
    const cap=k+Math.min(1,Math.max(0,x/run))*(h-k)+z
    b.pipe(bar(x,y,-.012),bar(x,cap,0),r,brushed,'metal',r,7,false)
    if(!b.level)b.pipe(bar(x,y,.002),bar(x,y,.023),.073,steel,'metal',.057,8)
  }
  const hand=[[-.438,k+.76],[-.438,k+.897],[-.393,k+z],[0,k+z],[run,h+z],[run+.393,h+z],
    [run+.436,h+.897],[run+.436,h+.756]]
  for(let i=1;i<hand.length;i++){
    const [x,y]=hand[i-1],[u,t]=hand[i]
    b.pipe(bar(x,y,0),bar(u,t,0),.0298,steel,'metal',.0298,b.level?5:9)
  }
}
function warning(b,x,y){
  const w=stair.half-.047
  tile(b,x-.28,x+.28,-w,w,y+.006,0xc2a143)
  if(b.level)return
  for(let v=-w+.068;v<w;v+=.109)for(let j=0;j<5;j++){
    const a=x+(j-2)*.108
    tile(b,a-.027,a+.027,v-.025,v+.025,y+.009,0x7d632c)
    tile(b,a-.022,a+.018,v-.022,v+.018,y+.012,0xd1b455)
  }
}
function flight(b){
  const {half:w,count:n,span,top:h,bottom:k,apron,landing}=stair
  const run=span/n
  slab(b,apron,0,-w,w,k-.213,k,granite,'path')
  slab(b,span,landing,-w,w,h-.221,h,granite,'path')
  for(let j=0;j<n;j++){
    const a=run*j,c=run*(j+1),t=stepHeight(j+1)
    slab(b,a,c,-w,w,t-.381,t,granite,'path')
    if(!b.level){
      for(let i=-2;i<2;i++){
        const x=i*w*.5,z=x+w*.5
        const colour=(i+j)%3===0?0x7c7e7a:0x737572
        tile(b,a+.014,c-.009,x+.004,z-.004,t+.0027,colour,'path')
      }
      b.box(a-.004,t-.029,0,.026,.052,w*2-.049,0x3b3d39)
    }
    tile(b,a+.006,a+.048,-w,w,t+.006,salt)
  }
  // The landing extends over the graded lip so the tactile strips stay
  // level and the approach has no seam at the last rise.
  warning(b,span+.395,h)
  warning(b,-.541,k)
  for(const v of stair.rails)rail(b,v)
  for(const side of [-1,1]){
    const v=(w+.011)*side
    b.line(-.355,k+.029,-v,span+.24,h+.058,-v,.664,.157,salt,'plaster')
    b.line(-.31,k+.368,-v,span+.227,h+.399,-v,.041,.171,stone)
    const x=span+.355
    b.box(x,h+.085,-v,.338,.66,.183,salt,'plaster')
    b.box(x,h+.436,-v,.366,.046,.21,stone)
  }
}

export function campbellStairs(b){
  b.at(stair.x,0,stair.z,-Math.atan2(1.55,2.55),()=>flight(b))
}

export function campbellEntry(b,m){}
