// Street-height arrivals, Campbell House, 70 Lorne Street. Dimensions
// and finishes are fitted to the completed building and public stairs.
// https://architecturenow.co.nz/articles/student-rooming/
// https://www.unilodge.co.nz/student-accommodation-auckland/unilodge-auckland-central/gallery
// https://en.uhomes.com/nz/auckland/detail-apartments-1687768
import {campbell as p,campbellSteps as stair,stepHeight,lobbyPots} from './architecture-campbell-plan.js'
import {word} from './architecture-frame.js'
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

// The street door is a pair of sliding glass leaves. In the open
// position the secondary panels return behind the two fixed panes.
function pane(b,l,r,y,h,v,colour){
  b.face('balustrade',colour,[l,y,-v],[r,y,-v],[r,h,-v],[l,h,-v],plateUV,[.74,.74,.96,.96])
}
function bays(b,l,r,v,n,rails=false){
  const sill=level+.056,high=top-.39
  for(let j=0;j<n;j++){
    const x=l+(r-l)*j/n,q=l+(r-l)*(j+1)/n
    pane(b,x+.011,q-.012,sill,high,v,0x778e8a)
    if(rails&&b.level===0)for(let k=x+.059;k<q-.034;k+=.101)
      fascia(b,k-.028,k+.029,level+.986,level+1.034,v-.022,0xabbdbc)
    if(rails)fascia(b,x+.025,q-.025,level+1.048,level+1.054,v-.023,silver)
  }
  for(let j=0;j<=n;j++){
    const x=l+(r-l)*j/n
    b.box(x,(sill+high)*.5,-v,.038,high-sill,.084,carbon,'metal')
  }
  b.box((l+r)*.5,sill,-v,r-l,.081,.093,ink,'metal')
  b.box((l+r)*.5,high,-v,r-l,.088,.105,carbon,'metal')
}
function ribs(b,l,r,v,h=top-.382){
  slab(b,l,r,v,v+.104,level+.026,h,carbon)
  if(b.level)return
  const n=Math.round((r-l)/.058)
  for(let j=0;j<n;j++){
    const x=l+(r-l)*(j+.5)/n
    b.box(x,(h+level)*.5+.013,-v+.028,.026,h-level-.026,.063,0x3a3b3d,'metal')
  }
}
function number(b){
  // Raised numerals and much smaller vertical address on the fluted panel.
  const x=53.001,z=-4.056,h=level+1.362
  b.box(x+.127,h+.376,z,.266,.061,.036,ivory)
  b.beam(x+.219,h+.364,x+.065,h+.009,z,.066,.036,ivory)
  const a=x+.424,t=h+.194
  function stroke(d){
    const c=Math.cos(d),s=Math.sin(d)
    return [a+c*.112,t+s*.109+.058*Math.sign(s)]
  }
  const points=[[a+.112,t-.058],[a+.112,t+.058]]
  for(let i=1;i<7;i++)points.push(stroke(Math.PI*i/6))
  points.push([a-.112,t-.058])
  for(let i=7;i<=12;i++)points.push(stroke(Math.PI*i/6))
  for(let j=1;j<points.length;j++){
    const [u,v]=points[j-1],[l,r]=points[j]
    b.beam(u,v,l,r,z,.064,.036,ivory)
  }
  const mark={face:(c,a,d,e,f)=>b.face('paint',c,a,d,e,f)}
  b.at(x+.657,h-.004,z+.02,0,()=>{
    word(mark,'LORNE STREET',[.2,0,0],.036,.404,ivory,[1,0])
  },0,Math.PI*.5)
}
function exterior(b){
  bays(b,50.535,52.588,p.front,2)
  ribs(b,52.59,53.689,4.149)
  bays(b,53.691,p.doorL,p.front,1,true)
  bays(b,p.doorR,57.707,p.front,1,true)
  slab(b,p.doorL-.026,p.doorR+.026,4.203,4.319,level+2.473,level+2.607,ink)
  pane(b,p.doorL,p.doorR,level+2.607,top-.401,p.front,0x627673)
  for(const u of [p.doorL,p.doorR])
    b.box(u,level+1.277,-4.21,.102,2.53,.193,carbon,'metal')
  b.box(55.717,level+2.631,-4.159,.198,.076,.076,ink)
  b.box(54.861,level+1.411,-4.099,.143,.282,.055,steel,'metal')
  b.box(54.861,level+1.466,-4.068,.109,.118,.018,carbon)
  if(!b.level){
    number(b)
    fascia(b,54.82,54.906,level+1.32,level+1.382,4.061,0x57696b)
    fascia(b,54.846,54.886,level+1.39,level+1.402,4.058,0x91d194,'archLantern')
    for(const [l,r] of [[53.957,p.doorL-.12],[p.doorR+.12,57.512]]){
      pane(b,l,r,level+.061,level+2.426,4.389,0x809694)
      b.box(l,level+1.242,-4.386,.043,2.42,.057,carbon)
      b.box(r,level+1.242,-4.386,.043,2.42,.057,carbon)
    }
  }
  ribs(b,57.714,58.186,4.155)
  bays(b,58.189,60.951,p.front,2)
  // Corner returns in the same curtain wall, beyond the low planter.
  b.at(60.966,0,-4.257,Math.PI*.5,()=>bays(b,0,2.742,0,2))
  bays(b,60.966,63.628,6.999,2)
  b.at(63.637,0,-6.999,Math.PI*.5,()=>{
    bays(b,0,1.415,0,1)
    ribs(b,1.423,5.134,-.061)
    bays(b,5.142,6.86,0,1)
    if(!b.level){
      b.label('Uni',2.673,level+2.84,.169,.63,.376,0xda122c,carbon,'vinyl')
      b.label('Lodge',3.381,level+2.84,.169,1.091,.376,0xc5d0dc,carbon,'vinyl')
    }
  })
  // Mayoral Drive rises by 0.30 m against this end of the lobby.
  // The concrete plinth closes the vertical return between the sill,
  // the internal finished floor and the higher exterior pavement.
  for(const [l,r,c,d,h] of [[63.534,63.731,6.89,13.86,27.376],
    [60.928,63.697,6.887,7.095,27.366],[60.866,61.07,4.281,6.96,27.216]]){
    slab(b,l,r,c,d,26.623,h,0x9c9a90,'plaster')
    slab(b,l-.009,r+.009,c-.009,d+.009,h-.013,h+.018,0x726d67,'metal')
    slab(b,l+.009,r-.009,c+.006,d-.006,h+.011,h+.052,carbon,'metal')
  }
  // A silver fascia shadows the recessed entry. A thin reveal leaves
  // the upper tray in relief when seen from the stepped connector.
  for(const [l,r,d] of [[50.414,60.968,4.283],[60.968,63.642,6.99]]){
    slab(b,l,r,2.967,d,top-.399,top-.016,silver,'metal')
    slab(b,l,r,2.995,d,top-.434,top-.388,carbon)
    slab(b,l,r,3.041,d,top-.442,top-.426,0xadaca4,'metal')
  }
  slab(b,63.644,64.829,6.951,13.859,top-.443,top-.013,silver,'metal')
  slab(b,50.409,50.546,2.968,4.345,level,top-.178,silver,'metal')
  if(b.level)return
  for(let i=1;i<=8;i++){
    const u=50.445+i*1.466
    b.box(u,top-.209,-2.959,.012,.374,.019,brushed)
    light(b,u-.62,3.608,top-.447,.034,.035)
  }
  for(let i=0;i<5;i++)light(b,64.036,7.52+i*1.361,top-.446,.034,.035)
}

// The clerestory continues behind the canopy. Model the actual
// double-height void so the high lights and reflections have parallax.
const high=33.71
function upper(b){
  const band=(a,c,v,n)=>{
    for(let i=0;i<n;i++){
      const l=a+(c-a)*i/n,r=a+(c-a)*(i+1)/n
      pane(b,l+.042,r-.042,top+.122,high-.149,v,0x63747a)
      slab(b,l,r,v-.039,v+.073,top-.351,top+.125,0x3d4245,'metal')
      b.box(l,32.2,-v,.087,3.09,.126,carbon,'metal')
      b.box(r,32.2,-v,.087,3.09,.126,carbon,'metal')
    }
    slab(b,a,c,v-.054,v+.095,high-.151,high,steel,'metal')
  }
  band(50.411,60.976,4.26,6)
  b.at(60.966,0,-4.257,Math.PI*.5,()=>band(0,2.742,0,2))
  band(60.967,63.646,6.999,2)
  b.at(63.637,0,-6.999,Math.PI*.5,()=>band(0,6.86,0,4))
}

function planter(b,l,r,c,d,y){
  const w=.116
  slab(b,l,r,c,d,level-.134,y-.009,0xb5b1a4,'plaster')
  tile(b,l+w,r-w,c+w,d-w,y,0x534032,'aggregate')
  if(b.level)return
  // Soil is compacted a little beneath the light-coloured precast rim.
  for(const [a,f] of [[l,l+w],[r-w,r]])slab(b,a,f,c,d,y-.011,y+.047,salt)
  for(const [a,f] of [[c,c+w],[d-w,d]])slab(b,l+w,r-w,a,f,y-.011,y+.047,salt)
}
function bench(b,l,r,d,y){
  b.box((l+r)/2,y-.075,-d,r-l,.112,.435,0x64452d,'paint')
  if(b.level)return
  for(let i=0;i<6;i++){
    const v=d-.211+i*.073
    b.box((l+r)/2,y,-v,r-l,.05,.065,i%3?oak:0xad845a)
  }
  for(const x of [l+.137,r-.137]){
    b.box(x,y-.216,-d,.072,.393,.262,carbon,'metal')
    b.box(x,y-.042,-d,.079,.04,.472,steel,'metal')
  }
}

function terrace(b){
  const t=level+.014,l=50.414,r=60.988,c=1.269,d=p.front
  slab(b,l,r,c,d,level-.194,t,0xa4a098,'path')
  tile(b,l,r,c,d,t+.004,0xb5b2ab,'entrance')
  // The outside of this strip meets the existing headwall. The
  // southern end returns flush to the footpath beside the low seating.
  slab(b,l,60.084,1.193,1.367,t-.083,t+.114,salt,'plaster')
  slab(b,l,60.084,1.177,1.382,t+.114,t+.139,ivory)
  planter(b,50.418,51.934,1.272,3.79,27.396)
  planter(b,61.25,63.33,4.23,6.91,27.786)
  bench(b,61.261,63.34,3.993,t+.421)
  b.at(52.183,0,-3.759,Math.PI*.5,()=>bench(b,-2.076,-.059,0,t+.423))
  if(b.level)return
  // Shower drain just outside the sliding threshold.
  slab(b,53.69,57.71,3.799,3.942,t+.005,t+.009,0x3b3c3d,'metal')
  for(let j=0;j<4;j++)tile(b,53.696,57.702,3.805+j*.033,3.819+j*.033,t+.012,brushed,'metal')
}

// Street office. In this frame x runs into the lobby and -z points
// through the wall of the historic building, into the reception area.
// The depth is visible through the open hatch and high-level glass.
function reception(b){
  const y=level+.022,a=1.15,c=5.362,d=2.247
  function chalk(l,r,lo,h,v=0,z=.274){
    slab(b,l,r,v,z,y+lo,y+h,0xd9d7d0,'plaster')
  }
  chalk(0,a,0,3.154)
  chalk(a,c,0,.91)
  chalk(a,c,2.651,3.154)
  chalk(c,6.08,0,3.154)
  chalk(7.951,8.668,0,3.154)
  chalk(6.08,7.951,2.773,3.154)
  // A recessed skirting line and a raised seal under the counter.
  slab(b,0,6.08,-.022,.051,y-.051,y+.088,0x999890,'metal')
  slab(b,0,6.08,-.029,.051,y+.082,y+.091,brushed,'metal')
  slab(b,7.951,8.668,-.011,.051,y,y+.089,0xaaa79f,'metal')
  slab(b,0,8.668,-.014,.281,y+3.014,y+3.097,ivory,'plaster')
  // Glazed upper return of the office, complete with blinds and
  // partition ends behind the glass rather than reflected scenery alone.
  chalk(.035,8.668,3.154,3.284)
  chalk(.035,8.668,5.851,high-y-.014)
  chalk(.035,8.668,3.154,6.433,1.683,1.767)
  slab(b,.021,8.664,.012,1.711,y+5.847,y+5.925,0xcccbc5,'acoustic')
  for(let i=0;i<3;i++){
    const u=.16+i*2.815
    chalk(u-.121,u,3.155,5.854)
    slab(b,u,u+2.694,-.044,.144,y+3.206,y+3.308,carbon,'metal')
    slab(b,u,u+2.694,-.044,.144,y+5.777,y+5.885,carbon,'metal')
    for(const x of [u,u+1.347,u+2.694])
      slab(b,x-.027,x+.027,-.044,.107,y+3.301,y+5.78,carbon,'metal')
    for(const x of [u,u+1.347])pane(b,x,x+1.347,y+3.286,y+5.804,.019,0x728488)
    chalk(u,u+.153,3.298,5.82,.414,1.69)
    if(!b.level){
      for(const z of [.543,1.233]){
        slab(b,u+.128,u+2.699,z,z+.049,y+5.632,y+5.888,ivory)
        slab(b,u+.152,u+2.68,z,z+.041,y+5.59,y+5.633,brushed,'metal')
      }
      slab(b,u+.143,u+2.692,.292,.379,y+5.214+i*.159,y+5.741,0xbab8ad)
      slab(b,u+.15,u+2.69,.292,.369,y+5.193+i*.159,y+5.216+i*.159,steel,'metal')
      for(const x of [u+.521,u+2.284]){
        slab(b,x,x+.054,.551,1.144,y+3.243,y+3.748,0x675e50,'metal')
        slab(b,x-.044,x+.092,.539,1.163,y+3.247,y+3.294,brushed,'metal')
      }
      slab(b,u+.467,u+2.362,.922,1.142,y+3.334,y+3.746,0xaa9b84,'oak')
      slab(b,u+.469,u+2.367,.519,1.172,y+3.746,y+3.819,0x9e917b,'oak')
      const monitor=u+.751+[.13,.398,.674][i]
      slab(b,monitor,monitor+.584,.71,.785,y+3.856,y+4.216,0x343a3e)
      slab(b,monitor+.267,monitor+.317,.707,.897,y+3.801,y+3.891,ink)
      slab(b,monitor+.164,monitor+.429,.694,.896,y+3.814,y+3.837,carbon)
      if(i===1)for(let j=0;j<6;j++){
        const q=u+.569+.067*j
        slab(b,q,q+.059,.667,.847,y+3.823,y+4.017+.055*(j%3),j<4?0xa19875:0x6f7f78)
      }
    }
  }
  chalk(8.487,8.664,3.155,5.854)
  // Electronic access door between reception and the lifts.
  const gate=6.08,end=7.951
  chalk(gate,end,-.061,2.783,1.64,1.71)
  chalk(gate-.057,gate+.014,-.062,2.781,.027,1.697)
  chalk(end-.015,end+.113,-.05,2.81,.016,1.72)
  slab(b,gate,end,.033,1.701,y+2.764,y+2.811,ivory,'acoustic')
  slab(b,gate,end,.023,1.709,y-.092,y+.018,0xb8b8b0,'stoneTile')
  for(const x of [gate,7.309,end])slab(b,x-.036,x+.034,-.066,.131,y,y+2.788,ink,'metal')
  for(const h of [.059,2.252,2.756])
    slab(b,gate,end,-.043,.144,y+h-.057,y+h+.057,carbon,'metal')
  pane(b,gate,end,y+.047,y+2.734,.008,0x8e9a95)
  slab(b,gate-.027,end+.013,-.141,.156,y+2.791,y+2.894,ink,'metal')
  slab(b,6.583,6.956,-.161,-.106,y+2.771,y+2.867,ink)
  slab(b,6.363,7.226,.947,1.239,y,y+2.054,0xb0aaa0,'plaster')
  slab(b,6.374,7.204,.926,.955,y+.022,y+2.041,0x94836b,'oak')
  // Shallow work area with a closed rear door, a tall filing return,
  // a suspended ceiling, and a solid surface counter.
  chalk(a-.018,c+.028,.732,2.658,d,d+.136)
  chalk(a-.128,a,.84,2.663,.063,d)
  chalk(c,c+.109,.822,2.653,.091,d)
  slab(b,a,c,.104,d,y+2.582,y+2.676,0xe3e1dc,'acoustic')
  slab(b,a-.024,c+.047,-.083,.609,y+.877,y+.943,0xe1dcd5,'plaster')
  slab(b,a,c,-.081,.042,y+.867,y+.887,0xafada3)
  slab(b,a,c,.411,.997,y+.741,y+.782,0x94897a,'oak')
  slab(b,a,c,.419,d,y+.722,y+.746,0x7e7871)
  slab(b,a+1.317,a+2.246,d-.075,d,y+.736,y+2.127,0xbdb3a1,'oak')
  for(const x of [a+1.289,a+2.241])slab(b,x,x+.042,d-.092,d,y+.74,y+2.149,0x918e83)
  slab(b,a+1.305,a+2.281,d-.097,d,y+2.114,y+2.153,0x929087)
  slab(b,a+2.047,a+2.196,d-.16,d-.068,y+1.017,y+1.047,steel,'metal')
  slab(b,c-.368,c,.744,d,y+.747,y+2.453,0xa79884,'oak')
  for(const v of [5.91,7.5,8.97])light(b,v-4.228,1.017,29.561,.067,.067)
  if(b.level)return
  // Lifted hatch frame and the angled support rams above the opening.
  for(let i=0;i<4;i++){
    const x=a+(c-a)*i/3
    b.box(x,y+2.681,.451,.047,.061,.909,carbon,'metal')
    if(i===0||i===3)b.pipe([x,y+2.330,.041],[x,y+2.672,.632],.012,steel,'metal',.018,7)
  }
  for(const z of [.019,.458,.909])
    b.box((a+c)/2,y+2.681,z,c-a,.061,.054,carbon,'metal')
  b.face('balustrade',0x89908d,[a,y+2.67,.018],[c,y+2.67,.018],
    [c,y+2.67,.888],[a,y+2.67,.888],plateUV)
  for(const v of [.356,.958,1.566,2.172])
    slab(b,a,c,v,v+.014,y+2.575,y+2.584,0x9c9d98)
  for(const x of [a+.457,a+1.057,a+1.657,a+2.257,c-.756,c-.156])
    slab(b,x-.007,x+.007,.112,d,y+2.575,y+2.584,0x999993)
  for(const x of [a+.395,c-.63]){
    // Monitors face the operator. The cable and stand are seen from
    // the public side, with a softly textured rear cover and venting.
    slab(b,x-.251,x+.251,.329,.367,y+.976,y+1.276,0x232527)
    slab(b,x-.194,x+.194,.298,.337,y+1.035,y+1.227,0x2c2d2f)
    slab(b,x-.031,x+.031,.274,.351,y+.942,y+1.158,carbon)
    slab(b,x-.152,x+.152,.218,.486,y+.944,y+.955,ink)
    for(let j=0;j<5;j++)
      fascia(b,x+.081,x+.19,y+1.116+.013*j,y+1.121+.013*j,.293,ink)
    b.pipe([x-.088,y+1.078,-.29],[x-.039,y+.956,-.303],.005,ink,'paint',.005,5)
    // Low operator chair behind, upholstered back on a dark steel post.
    slab(b,x-.184,x+.184,1.379,1.487,y+.762,y+1.023,0x525a60,'upholstery')
  }
  for(let i=0;i<6;i++){
    const v=.811+i*.219
    slab(b,c-.377,c-.364,v,v+.014,y+.755,y+2.45,0x776e61)
  }
  for(let j=0;j<3;j++){
    const x=c-.278+j*.068
    slab(b,x,x+.056,.181,.377,y+.945,y+1.206+j*.024,j?0x818888:0x893641)
    fascia(b,x+.004,x+.049,y+1.113,y+1.162,.177,ivory)
  }
  for(const h of [1.021,1.813]){
    b.box(.681,y+h,.034,.584,.725,.024,steel,'metal')
    b.box(.681,y+h,.049,.541,.69,.017,ivory)
    if(h>1.6)b.label('Reception',.68,y+h+.172,.064,.464,.101,carbon,ivory,'vinyl')
    for(let j=0;j<5;j++)fascia(b,.485,.876-.034*(j%3),y+h+.027-.04*j,y+h+.04-.04*j,-.061,0x7a7970)
  }
  b.box(7.151,y+1.166,.15,.028,.746,.032,brushed,'metal')
  for(const h of [.846,1.491])b.box(7.151,y+h,.085,.032,.046,.147,brushed,'metal')
  b.box(6.573,y+2.066,.096,.346,.143,.051,0x1b7856)
  b.label('EXIT',6.573,y+2.066,.125,.285,.115,ivory,0x1b7856,'vinyl')
  b.box(7.711,y+1.224,.096,.098,.183,.037,carbon)
}

// The pots flank the staff door and the end of the screen. Each stem
// curves out from a low root cluster. A folded blade with a drooping tip
// keeps its silhouette at seated eye height.
function foliage(b,index,u,v,r,h,tone,height){
  const y=level+.023,n=b.level?10:18
  const ring=(a,d,w,k,c)=>b.pipe([u,y+a,-v],[u,y+d,-v],w,c,'plaster',k,n,false)
  ring(.003,.022,r*.781,r*.802,0x564d41)
  ring(.022,h*.664,r*.806,r*.982,tone)
  ring(h*.664,h-.016,r*.982,r,tone)
  ring(h-.016,h,r,r*.973,tone)
  ring(h,h-.009,r*.973,r*.862,0xc8bda6)
  ring(h-.008,h+.004,r*.89,r*.921,0xb5a891)
  ring(h+.004,h,r*.921,r*.973,tone)
  ring(h-.009,h-.067,r*.862,r*.873,0x665345)
  b.pipe([u,y+h-.068,-v],[u,y+h-.064,-v],r*.874,0x362923,'paint',r*.874,n,true)
  const count=b.level?7:index===2?41:21
  const cols=[0x4d6944,0x516f45,0x6e8351,0x365a40,0x2f5335,0x416139]
  const leaf=(a,d,e,f,col,k)=>{
    b.face('plant',col,a,d,e,f,null,[k,k,.91,.94])
    b.face('plant',col,f,e,d,a,null,[.65,.68,k*.81,k*.79])
  }
  for(let i=0;i<count;i++){
    const angle=i*2.39996+index*1.72,dx=Math.cos(angle),dz=Math.sin(angle)
    const n=(i+.5)/count,heightScale=.211+.777*n+.059*Math.sin(i*4.21)
    const rise=height*heightScale
    const span=r*(1.711-.658*n+.311*Math.cos(i*2.96))
    const width=r*(.211+.167*Math.cos(i*3.113)**2)
    const drop=height*(.641-.293*n)*(index===2?.524:.759)
    const bend=.061*Math.sin(i*4.62)
    const point=(l,z,base,dy=0)=>[u+dx*l+dz*z,y+h+base+dy,-v-dz*l+dx*z]
    const tip=t=>{
      const arch=rise-drop*(t-.223)**2
      const x=span*(.381+t*.689)
      const w=width*Math.pow(Math.max(.001,Math.sin(Math.PI*t)),.751)
      const a=bend*t*t
      return [point(x,a-w,arch,-w*.49),point(x,a,arch),point(x,a+w,arch,-w*.337)]
    }
    let l=tip(.003)
    const stem=point(.074,0,-.063)
    b.pipe(stem,l[1],index===2?.012:.006,0x55703a,'plant',.004,b.level?3:5,false)
    const col=cols[(i+index*3)%cols.length]
    const seg=b.level?2:4
    for(let j=1;j<=seg;j++){
      const f=tip(j/seg)
      leaf(l[0],l[1],f[1],f[0],col,.736)
      leaf(l[1],l[2],f[2],f[1],col,.918)
      l=f
    }
  }
}

// Behind the foyer glazing the published plan shows the return wall
// of the adjoining café. Only the side of the counter and an interior
// door are in view. Keep the glass continuous past the transom.
function cafeReturn(b,y){
  const warm=0xe4ded3
  const a=59.215,d=10.634,r=63.632,k=13.636
  const h=30.919
  slab(b,a,r,d,k,h,h+.061,ivory,'acoustic')
  slab(b,a,r,k-.053,k+.017,y,h,0xc8bdb0,'plaster')
  slab(b,a,r,d,k,h+.051,high-.114,0xa89b88,'plaster')
  slab(b,a-.094,r,d-.072,d+.071,h-.081,h+.152,ink,'metal')
  slab(b,a-.096,a+.057,d,k,h-.081,h+.152,ink,'metal')
  function screen(w){
    const end=w-.015
    for(const x of [0,w*.5,end]){
      b.box(x,(y+h)*.5,0,.062,h-y,.121,carbon,'metal')
      if(!b.level)b.box(x,(y+h)*.5,.061,.039,h-y,.004,0x555c60,'metal')
    }
    for(const height of [y+.062,y+2.336,y+2.602])
      b.box(w*.5,height,0,w,.089,.101,ink,'metal')
    for(const l of [0,w*.5]){
      pane(b,l+.016,l+w*.5-.01,y+.058,h,0,0x929d94)
      if(!b.level)for(let i=0;i<6;i++){
        const p=l+w*(.052+.078*i)
        fascia(b,p-.029,p+.029,y+.986,y+1.032,-.016,ivory)
      }
    }
  }
  b.at(a,0,-d,0,()=>screen(r-a))
  b.at(a,0,-k,-Math.PI*.5,()=>screen(k-d))
  // A quartz face, a setback and a charcoal kick plate support the
  // shallow return. Timber trims run past the two recessed LED strips.
  const u=61.241
  slab(b,u,r-.118,11.736,12.654,y,y+.147,ink)
  slab(b,u-.072,r-.049,11.661,12.681,y+.121,y+1.052,0x9f8062,'oak')
  slab(b,u-.158,r,11.61,12.702,y+.997,y+1.071,warm,'plaster')
  slab(b,a+.061,r-.026,13.17,13.663,y,y+.891,0xd5cbb9)
  slab(b,a+.061,r-.016,13.089,13.61,y+.886,y+.941,0x685952)
  slab(b,a+.079,r-.07,13.291,13.679,y+1.582,y+2.733,0x9a8270,'oak')
  light(b,61.33,11.81,30.91,.094,.082)
  if(b.level)return
  for(let i=0;i<8;i++){
    const u=a+.126+i*.532
    b.box(u,y+2.142,-13.288,.015,1.167,.018,0x4b4034)
    b.box(u+.431,y+1.762,-13.241,.021,.237,.029,brushed,'metal')
  }
  for(let i=0;i<19;i++)b.box(u+.049+i*.124,y+.561,-11.652,.018,.763,.024,0x785e42,'oak')
  // A compact black register on a brushed stand.
  b.box(61.704,y+1.183,-11.824,.086,.264,.132,0x82827a,'metal')
  b.box(61.704,y+1.345,-11.823,.438,.268,.049,ink)
  b.box(61.704,y+1.356,-11.788,.347,.184,.033,carbon)
  for(let i=0;i<4;i++){
    const x=62.477+i*.154
    const t=i%2?.224:.169
    b.pipe([x,y+1.072,-11.833],[x,y+1.072+t,-11.833],.052,ivory,'paint',.067,9)
    b.pipe([x,y+1.066+t,-11.833],[x,y+1.076+t,-11.833],.069,0xc4bbaa,'paint',.068,9)
  }
}
function padded(b,l,r,c,d,y,h,tone){
  // Three rings round the top of a cushion. The narrow change of slope
  // below the crown gives the fabric a visible piping seam.
  if(b.level){slab(b,l,r,c,d,y,h,tone,'upholstery');return}
  function band(t,m){
    const points=[]
    const radius=Math.min(.045,(r-l)*.24)
    for(let i=0;i<4;i++){
      const u=i===0||i===3?r-radius:l+radius
      const v=i===0||i===1?d-radius:c+radius
      for(let j=0;j<3;j++){
        const a=(i+j*.5)*Math.PI*.5
        points.push([u+(radius-m)*Math.cos(a),t,-v-(radius-m)*Math.sin(a)])
      }
    }
    return points
  }
  let q=band(y,.014)
  for(const [t,m] of [[y+.018,0],[h-.022,0],[h-.015,.006],[h-.013,.002],[h,.019]]){
    const p=band(t,m)
    for(let j=0;j<p.length;j++){
      const i=(j+1)%p.length
      b.face('upholstery',tone,q[j],q[i],p[i],p[j],null,[.841,.841,.995,.995])
    }
    q=p
  }
  for(let j=0;j<q.length;j++)
    b.face('upholstery',tone,q[j],q[(j+1)%q.length],[(l+r)/2,h+.009,-(c+d)/2])
}
function nook(b,y){
  const l=59.776,r=60.573,c=7.752,d=10.014
  for(const z of [c+.104,d-.104]){
    b.box((l+r)*.5,y+.037,-z,r-l-.061,.046,.061,brushed,'metal')
    for(const x of [l+.076,r-.073]){
      b.box(x,y+.078,-z,.038,.156,.061,steel,'metal')
      b.box(x,y+.011,-z,.062,.022,.066,ink)
    }
  }
  slab(b,l+.028,r-.018,c+.028,d-.023,y+.13,y+.334,0x5b6962,'upholstery')
  slab(b,l+.013,r+.004,c+.018,d-.01,y+.312,y+.343,0x8c7354,'oak')
  for(let j=0;j<3;j++){
    const a=c+j*(d-c)/3,k=c+(j+1)*(d-c)/3
    padded(b,l,r-.083,a+.006,k-.006,y+.344,y+.479,0x7c9184)
    padded(b,r-.179,r,a+.008,k-.008,y+.397,y+.889,0x678074)
    if(!b.level){
      b.box(r-.011,y+.413,-(a+k)*.5,.026,.267,k-a-.06,0x46554c,'upholstery')
      b.box(r-.18,y+.774,-(a+k)*.5,.002,.006,k-a-.057,0x4f695d,'upholstery')
    }
  }
}

function interior(b){
  const y=level+.022
  // The lobby floor replaces a small piece of the pre-construction
  // terrain and returns only under the recessed corner.
  for(const [l,r,c,d] of [[50.394,61.026,4.107,13.883],[61.026,63.706,6.947,13.883]]){
    slab(b,l,r,c,d,level-.51,y-.003,0x767369)
    tile(b,l,r,c,d,y,0xc4c1ba,'stoneTile')
    slab(b,l,r,c,d,high-.14,high,0xd9d6cf,'acoustic')
  }
  slab(b,54.116,57.337,4.413,5.739,y+.001,y+.012,0x434541,'carpet')
  if(!b.level)for(let i=0;i<24;i++)
    tile(b,54.151,57.299,4.438+i*.053,4.453+i*.053,y+.015,0x60605e)
  // Reception faces across the entrance. Local x runs into the lobby.
  b.at(50.417,0,-4.228,Math.PI*.5,()=>reception(b))
  slab(b,50.379,63.678,13.624,13.904,y,high,0x4c5251)
  slab(b,50.464,59.204,13.474,13.666,y,high,0xc6c4bb,'plaster')
  slab(b,50.403,50.527,12.774,13.513,y,high,0xbfbcb5,'plaster')
  slab(b,50.451,54.045,12.753,13.489,y+2.909,y+3.168,0xa5a397,'plaster')
  slab(b,50.464,53.977,12.782,13.494,y,y+.065,0x2c302e,'metal')
  slab(b,50.534,51.817,13.25,13.487,y+.011,y+2.396,0x847769,'oak')
  slab(b,51.943,53.904,13.133,13.338,y,y+1.022,0xaca596,'plaster')
  slab(b,51.92,53.923,13.073,13.401,y+1.013,y+1.086,ivory,'plaster')
  for(const z of [12.784,13.423]){
    slab(b,53.885,53.982,z,z+.056,y,high-.192,ink,'metal')
    slab(b,50.51,53.936,z,z+.064,y+5.983,y+6.034,carbon,'metal')
  }
  if(!b.level){
    slab(b,52.174,53.602,13.327,13.484,y+1.371,y+2.577,0x827764,'oak')
    for(let i=0;i<4;i++){
      const u=52.212+i*.327
      slab(b,u,u+.302,13.278,13.333,y+1.428,y+2.486,0xafa391,'oak')
    }
    slab(b,50.984,51.012,13.244,13.32,y+1.083,y+1.426,brushed,'metal')
    slab(b,50.557,53.925,13.218,13.393,y+3.774,y+4.951,0x928e82,'oak')
    for(const x of [50.781,51.233,52.884,53.432])
      slab(b,x,x+.131,13.188,13.294,y+3.758,y+4.958,0x726c60,'oak')
  }
  for(let j=0;j<2;j++){
    const a=50.492+j*1.72
    pane(b,a,a+1.675,y+.09,high-.19,12.824,0x7c928f)
    b.box(a,30.271,-12.822,.057,6.408,.101,carbon)
    b.box(a+.855,y+2.447,-12.822,1.71,.117,.102,carbon)
    b.box(a+.855,y+3.003,-12.824,1.71,.417,.102,carbon)
    b.box(a+.855,y+4.94,-12.825,1.71,.062,.116,carbon)
  }
  // Full-height warm timber screen and the shallow lift return.
  slab(b,53.96,59.236,12.809,13.631,y,high,carbon)
  if(!b.level)for(let j=0;j<47;j++){
    const u=54.03+j*.111
    b.box(u,(high+y)*.5,-12.7675,.061,high-y,.091,j%3?0xc1a282:0xb79879,'oak')
  }
  cafeReturn(b,y)
  lobbyPots.forEach((p,i)=>foliage(b,i,...p))
  nook(b,y)
  if(b.level)return
  for(const u of [51.449,54.717,57.786,60.024]){
    for(const v of [5.808,8.697,11.424])light(b,u,v,high-.146,.082,.082)
  }
  for(const v of [7.877,9.082,10.298]){
    b.pipe([56.45,high-.137,-v],[56.45,31.399,-v],.008,brushed,'metal',.008,4,false)
    b.pipe([56.45,31.23,-v],[56.45,31.413,-v],.272,brass,'metal',.129,12)
    b.pipe([56.45,31.211,-v],[56.45,31.239,-v],.255,glow,'archLantern',.251,12)
  }
}

// The plan locates the bronze marker below the Lorne steps. Preserve
// its small granite base and vertical silhouette with a pair of
// abstract upward arcs, leaving both pedestrian approaches open.
function marker(b){
  const {x,z}=b.worldPoint(66.88,0,-3.614)
  const y=b.ground(x,z)+.132
  b.at(66.88,y,-3.614,2.128,()=>{
    b.box(0,.444,0,.421,1.088,.422,0x373938,'rock')
    b.box(0,.029,0,.495,.084,.494,0x4b4d49,'rock')
    b.box(0,.996,0,.452,.042,.452,0x454b49)
    b.box(0,.186,.263,.321,.174,.028,brass,'metal')
    if(!b.level)b.label('ASPIRATION',0,.211,.281,.283,.052,ink,brass,'vinyl')
    for(const side of [-1,1]){
      let last
      for(let j=0;j<=12;j++){
        const t=j/12,a=t*3.7-1.3
        const width=Math.sin(Math.PI*t)
        const end=[side*(.08+.142*t)+.115*Math.sin(a*1.57),1.018+t*(1.876+.198*side),.097*Math.cos(4*a/3)]
        if(last)b.pipe(last,end,.064+.027*width,0x594637,'metal',.015+.072*width,b.level?4:7,false)
        last=end
      }
    }
  })
}

// Preserve the original metric UVs when routing this room's opaque
// surfaces into one draw call. Transparent glazing and the emitters
// retain the same passes as other street windows and downlights.
const finishes={paint:0,plaster:1,metal:2,stoneTile:3,acoustic:4,oak:5,
  upholstery:6,carpet:7,brass:8,entrance:9,plant:10}
function fittings(b){
  const g=b.batch('campbell')
  function draw(id,emit){
    const kind=finishes[id]
    if(kind==null)return emit(id)
    const start=g.u.length
    emit('campbell')
    if(kind)for(let j=start;j<g.u.length;j+=2)g.u[j]+=64*kind
  }
  return {
    level:b.level,at:b.at.bind(b),label:b.label.bind(b),
    worldPoint:b.worldPoint.bind(b),
    face:(id,...v)=>draw(id,m=>b.face(m,...v)),
    box:(x,y,z,w,h,d,c,id='paint',ao)=>draw(id,m=>b.box(x,y,z,w,h,d,c,m,ao)),
    beam:(a,v,c,d,z,h,t,k,id='paint')=>draw(id,m=>b.beam(a,v,c,d,z,h,t,k,m)),
    pipe:(a,d,r,c,id='paint',...v)=>draw(id,m=>b.pipe(a,d,r,c,m,...v))
  }
}

export function campbellEntry(b){
  if(b.level>=2)return
  b.at(p.x,0,p.z,-Math.atan2(p.s,p.c),()=>{
    marker(b)
    const shell=fittings(b)
    terrace(shell)
    exterior(shell)
    upper(shell)
    interior(shell)
  })
}
