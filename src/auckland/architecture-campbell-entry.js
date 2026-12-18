// Street-height arrivals, Campbell House, 70 Lorne Street. Dimensions
// and finishes are fitted to the completed building and public stairs.
// https://architecturenow.co.nz/articles/student-rooming/
// https://www.unilodge.co.nz/student-accommodation-auckland/unilodge-auckland-central/gallery
// https://en.uhomes.com/nz/auckland/detail-apartments-1687768
import {campbell as p,campbellSteps as stair,stepHeight} from './architecture-campbell-plan.js'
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
      b.label('Uni',2.57,level+2.84,.169,.63,.376,0xda122c,carbon,'vinyl')
      b.label('Lodge',3.417,level+2.84,.169,1.091,.376,0xc5d0dc,carbon,'vinyl')
    }
  })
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
  const n=12,m=4
  if(!b.level)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=l+(r-l)*i/n,v=c+(d-c)*j/m
    const col=[0xb2aea6,0xb2b0a5,0xb1afa3,0xaaa89f][(i+5*j+i*j)%4]
    tile(b,u+.004,u+(r-l)/n-.004,v+.004,v+(d-c)/m-.004,t+.004,col,'path')
  }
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

// Public side of the reception hatch. The office, stairs and lift
// lobby beyond the glazed doors are private and only seen in relief.
function reception(b){
  const y=level+.022,v=0,t=2.847,a=1.15,c=5.362
  function wall(l,r,d,h){slab(b,l,r,v,v+.414,y+d,y+h,0xd1cfcb,'plaster')}
  wall(0,a,0,t)
  wall(a,c,0,.911)
  wall(a,c,2.65,t)
  wall(c,6.08,0,t)
  wall(7.951,8.668,0,t)
  wall(6.08,7.951,2.458,t)
  slab(b,0,8.668,-.008,.456,y+t,y+3.016,ivory,'plaster')
  slab(b,.105,8.668,.052,.425,y+3.014,high-.014,0x929795,'plaster')
  for(let i=0;i<3;i++){
    const u=.49+i*2.847
    fascia(b,u,u+2.064,y+3.319,high-.475,.031,0x3b4146,'metal')
    pane(b,u+.063,u+2.001,y+3.405,high-.545,.019,0x65828b)
    slab(b,u+.965,u+1.01,.008,.023,y+3.327,high-.51,carbon)
  }
  // White counter, shallow vision through the raised steel hatch.
  slab(b,a-.033,c+.044,-.081,.439,y+.885,y+.943,ivory,'plaster')
  fascia(b,a,c,y+.942,y+2.688,.425,0x8c8376,'archLantern')
  fascia(b,a+.982,a+1.756,y+.946,y+2.178,.397,0x595149,'archLantern')
  fascia(b,a+1.729,a+1.81,y+.947,y+2.227,.369,ivory)
  slab(b,a,c,.013,.423,y+2.578,y+2.69,0xd9d1c3)
  slab(b,6.08,7.951,.042,.23,y,y+2.481,carbon)
  pane(b,6.135,7.892,y+.092,y+2.352,.002,0x6c7775)
  fascia(b,6.138,7.895,y+1.886,y+2.041,.011,0x9b9e9a)
  slab(b,7.574,7.648,-.056,.018,y,y+2.411,ink)
  if(b.level)return
  for(let i=0;i<4;i++){
    const x=a+(c-a)*i/3
    b.box(x,y+2.681,.449,.047,.041,.89,carbon,'metal')
    if(i<3)light(b,x+.522,.261,y+2.559,.113,.041)
  }
  b.box((a+c)/2,y+2.681,.899,c-a,.061,.054,carbon,'metal')
  b.face('balustrade',0x778181,[a,y+2.67,.018],[c,y+2.67,.018],
    [c,y+2.67,.883],[a,y+2.67,.883],plateUV)
  for(const x of [a+.413,c-.544]){
    slab(b,x-.207,x+.207,.139,.183,y+1.011,y+1.274,ink)
    slab(b,x-.026,x+.026,.137,.199,y+.942,y+1.072,carbon)
    fascia(b,x-.153,x+.133,y+1.152,y+1.17,.135,brushed)
  }
  b.box(.738,y+1.388,.017,.384,.54,.051,brushed)
  b.label('Reception',.735,y+1.49,.047,.348,.082,carbon,ivory,'vinyl')
  for(let j=0;j<4;j++)fascia(b,.584,.871-.032*j,y+1.37-.041*j,y+1.38-.041*j,-.047,ivory)
  b.box(7.435,y+1.113,.055,.033,.63,.043,steel,'metal')
}

function interior(b){
  const y=level+.022
  // The lobby floor replaces a small piece of the pre-construction
  // terrain and returns only under the recessed corner.
  for(const [l,r,c,d] of [[50.394,61.026,4.107,13.883],[61.026,63.706,6.947,13.883]]){
    slab(b,l,r,c,d,level-.51,y-.003,0x767369)
    const n=b.level?1:Math.round((r-l)/.955),m=b.level?1:Math.round((d-c)/.955)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=l+i*(r-l)/n,v=c+j*(d-c)/m
      const hue=[0xb8b4ac,0xc2beb6,0xbab8b1,0xbab8af][(i*3+j*7+i*j)%4]
      tile(b,x+.002,x+(r-l)/n-.002,v+.002,v+(d-c)/m-.002,y,hue,'archSign')
    }
    slab(b,l,r,c,d,high-.14,high,0xb7b5ae,'archSign')
  }
  slab(b,54.116,57.337,4.413,5.739,y+.001,y+.012,0x3d4143,'aggregate')
  if(!b.level)for(let i=0;i<24;i++)
    tile(b,54.151,57.299,4.438+i*.053,4.453+i*.053,y+.015,0x60605e)
  // Reception faces across the entrance. Local x runs into the lobby.
  b.at(50.417,0,-4.228,Math.PI*.5,()=>reception(b))
  slab(b,50.379,63.678,13.624,13.904,y,high,0x4c5251)
  slab(b,50.464,59.204,12.865,13.666,y,high,0x848780,'archSign')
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
    b.box(u,(high+y)*.5,-12.739,.061,high-y,.148,j%3?0xc1a282:0xb79879,'archSign')
  }
  slab(b,59.2,63.658,10.743,13.856,y,high,0x8d908d,'plaster')
  slab(b,59.316,63.606,10.63,10.748,y,level+2.699,0x444c50)
  for(let j=0;j<2;j++){
    const u=59.572+j*2.074
    for(let k=0;k<2;k++)slab(b,u+k*.762,u+.743+k*.762,10.594,10.651,y+.04,y+2.265,steel,'metal')
    b.box(u+.753,y+2.398,-10.604,.261,.142,.052,carbon)
    if(!b.level)fascia(b,u+.681,u+.81,y+2.369,y+2.418,10.571,glow,'archLantern')
  }
  // Seat backs beside the two main circulation lines.
  for(const [u,v,len] of [[53.605,6.822,2.906],[60.18,7.756,2.254]]){
    const a=u===60.18?1:-1
    slab(b,u-.398,u+.392,v,v+len,y+.061,y+.367,0x5f655c)
    slab(b,u-.421,u+.417,v-.018,v+len+.018,y+.369,y+.493,0x798880,'archSign')
    slab(b,u+.317*a-.073,u+.317*a+.073,v,v+len,y+.405,y+.882,0x596d67)
    if(!b.level)for(let i=0;i<2;i++){
      const z=v+len*(i+1)/3
      slab(b,u-.418,u+.412,z-.006,z+.005,y+.491,y+.497,0x434844)
    }
  }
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

export function campbellEntry(b){
  if(b.level>=2)return
  b.at(p.x,0,p.z,-Math.atan2(p.s,p.c),()=>{
    marker(b)
    terrace(b)
    exterior(b)
    upper(b)
    interior(b)
  })
}
