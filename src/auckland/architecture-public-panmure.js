// Panmure Library and hall, 7–13 Pilkington Road. The red portico in
// the survey is a canopy over the entrance, with a sloped approach from
// the south-west and steps down the side of the hall to the car park.
// https://commons.wikimedia.org/wiki/Category:Panmure_Library
import {shade} from '../mesh.js'
import {roof} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {stationStrip} from './night-lamps-strips.js'
import {groundAt} from './streetscape-height.js'
import {panmure as a,panmureRamp} from './architecture-public-walk.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'

const coral=0xc5413d,steel=0x777e83,coal=0x272b32,navy=0x3c475d,cream=0xebe9d8
const green=0xb9b53a,grey=0x96969a,brick=0xa07c69,lead=0x41474e
const deck=a.deck,beam=30.365,sillY=31.512,top=34.228,high=35.881
const shadow=[.638,.639,.886,.886]
function wall(b,l,r,y,h,c=grey,z=.005){
  field(b,l,r,y,h,z,c,b.level>1?'far':'plaster',shadow)
}
function strip(b,l,r,y,h,seed){
  const n=Math.max(1,Math.round((r-l)/1.441))
  field(b,l,r,y,h,.021,coal)
  elevation(b,l+.039,y+.043,r-.041,h-.044,.053,1,seed,lead,1,n,.614)
  if(b.level>1)return
  for(let j=0;j<=n;j++)sill(b,l+(r-l)*j/n,(y+h)*.5,.056,h-y,.133,coal,.047)
  for(const v of [y,h-.378,h])sill(b,(l+r)*.5,v,r-l,.072,.161,coal,.062)
}
function boundary(b,e,i){
  const w=e.w,l=-w*.5,r=-l
  // The tall south façade stands on a low plinth. The far end of the
  // hall is set into the grade at the north boundary.
  if(i<37&&i!==1)wall(b,l,r,23.621,top)
  if(i===37){
    wall(b,l,r,deck-.719,beam,green)
    wall(b,l,r,beam,high,coral)
    return
  }
  if(i===38||i===39){
    wall(b,l,r,beam,high,coral)
    if(b.level<2)for(let j=0;j<3;j++)sill(b,0,beam+.11+j*.153,w,.029,.051,shadowColour,.029)
  }else wall(b,l,r,top,high,navy)
  sill(b,0,high,w+.019,.116,.127,lead)
  if(i>=37)return
  if(w>5.13){
    const x0=l+.546,x1=i===1?r-2.893:r-.493
    strip(b,x0,x1,32.665,33.981,82+i)
  }
  if(i===1){
    wall(b,l,r,sillY,top)
    wall(b,l,r,23.655,deck-.411,grey,.032)
    wall(b,l,r,deck-.411,deck+.317,green,.021)
    wall(b,l,r,beam,sillY,green,.021)
    wall(b,l,-7.461,deck+.317,beam,green,.021)
    wall(b,12.323,r,deck+.317,beam,green,.021)
    wall(b,l,l+7.217,deck+.118,beam,grey,.044)
    wall(b,l,l+4.192,deck+.335,beam-.608,coral,.054)
    b.face('paint',coral,[l,deck-.304,.067],[l+4.247,beam-.611,.067],
      [l+4.247,beam-.004,.067],[l,deck+.399,.067])
    return
  }
  if(i===0||i===36){
    wall(b,l,r,deck-.096,beam+.191,green,.024)
    if(i===0){
      const edge=l+2.677
      field(b,l+.266,edge,deck+.312,deck+2.055,.046,cream)
      field(b,l+.414,edge-.143,deck+.437,deck+1.924,.062,navy)
      if(!b.level)b.label('Panmure Hall',l+1.461,deck+1.417,.077,1.666,.253,cream,navy,'vinyl')
    }
  }else if(w>7.123&&i!==30&&i!==25){
    strip(b,l+1.514,r-1.213,29.746,30.949,72+i)
  }
}
const shadowColour=0x9b3834
function flight(b){
  const mid=(a.lo+a.hi)*.5,width=a.hi-a.lo
  const end=a.side+a.stairs*a.going
  for(let i=1;i<=a.stairs;i++){
    const y=deck-i*a.rise,x=a.side+(i-.5)*a.going
    b.box(x,y-.883,mid,a.going+.002,1.766,width,0xb1ada1,'plaster')
    if(!b.level)b.box(x+.136,y+.003,mid,.036,.008,width-.128,lead)
  }
  if(b.level>1)return
  for(const z of [a.lo,a.hi]){
    const start=deck+.926
    b.pipe([a.side-.319,start,z],[a.side,start,z],.028,steel,'metal',.028,8,true)
    b.pipe([a.side,start,z],[end,start-a.rise*a.stairs,z],.028,steel,'metal',.028,8,true)
    for(let j=0;j<a.stairs;j+=3){
      const x=a.side+(j+.5)*a.going,h=deck-(j+.5)*a.rise
      b.pipe([x,h-.137,z],[x,h+.924,z],.029,steel,'metal',.029,7,false)
    }
  }
}
function pavers(b,l,r,v,z){
  const n=Math.ceil((z-v)/.512),m=Math.ceil((r-l)/1.121)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=l+(r-l)*j/m,u=l+(r-l)*(j+1)/m
    const near=v+(z-v)*i/n,far=v+(z-v)*(i+1)/n
    const pt=(u,v)=>[u,panmureRamp(u,v),v]
    b.face('archBrick',brick,pt(x,far),pt(u,far),pt(u,near),pt(x,near),
      [x,far,u,far,u,near,x,near],[.774,.774,.779,.779])
  }
}
function slopedPath(b){
  const {left,right,front,end,side,back}=a
  b.box((left+side)*.5,deck-.863,(front+back)*.5,side-left,1.714,front-back,brick,'plaster')
  pavers(b,left,side,back,front)
  pavers(b,left,right,front,end)
  // Cover the ramp edges and the exposed end of the deck as the
  // ground falls towards the parking area.
  for(const u of [left,right]){
    const y=panmureRamp(u,end)
    b.line(u,deck-.528,front,u,y-.524,end,.979,.128,brick,'plaster')
    b.line(u,deck+.043,front,u,y+.043,end,.114,.175,lead,'plaster')
  }
  b.box((right+side)*.5,deck+.193,front,side-right,.475,.203,brick,'plaster')
  b.box((right+side)*.5,deck+.443,front,side-right+.009,.051,.224,lead)
  for(const [lo,hi] of [[back,a.lo],[a.hi,front]]){
    b.box(side,deck+.195,(lo+hi)*.5,.185,.506,hi-lo,brick,'plaster')
  }
  flight(b)
  if(b.level>1)return
  // Twin stainless centre rail, uprights land on the same analytic
  // surface used by the walker and the paving mesh.
  const rail=(v,h)=>[a.rail,panmureRamp(a.rail,v)+h,v]
  const start=front-.294,last=end-.181
  for(let j=0;j<=4;j++){
    const v=start+(last-start)*j*.25
    b.pipe(rail(v,-.014),rail(v,.913),.024,steel,'metal',.024,8,false)
  }
  for(const h of [.686,.931]){
    b.pipe(rail(start,h),rail(front,h),.026,steel,'metal',.026,9,true)
    b.pipe(rail(front,h),rail(last,h),.026,steel,'metal',.026,9,true)
  }
}
function threshold(b,m,e,p){
  const back=a.back
  b.at(0,0,back,0,()=>{
    wall(b,-4.066,-2.056,deck-.824,beam,green)
    wall(b,2.056,4.181,deck-.767,beam,green)
    wall(b,-2.056,2.056,deck-.678,deck,coal)
    lobby(b,m,e,p,-2.056,2.056,deck,beam,true)
    if(b.level<2){
      for(const side of [-1,1]){
        const u=side*2.709
        b.box(u,deck+1.451,.043,1.006,.634,.047,navy)
        for(let j=0;j<4;j++)field(b,u-.396,u+.315-j*.061,deck+1.302+j*.06,deck+1.316+j*.06,.073,steel)
        b.label(p.name,u,deck+1.646,.079,.948,.088,cream,navy,'vinyl')
      }
    }
  })
  const l=-3.139,r=3.139
  b.face('paint',lead,[l,beam,0],[-4.171,beam,-3.751],[4.08,beam,-3.744],[r,beam,0])
  for(const side of [-1,1]){
    const u=side*a.post
    b.pipe([u,deck,-.271],[u,beam,-.271],.142,coral,'paint',.142,b.level?8:16,true)
  }
  if(b.level>1)return
  for(let j=0;j<7;j++){
    b.label('LIBRARY'[j],(j-3)*.409,beam+1.221,.057,.404,.484,0xc1ccda,coral,'vinyl')
  }
  for(const z of [-.626,-1.731,-2.836]){
    stationStrip(b,0,beam-.042,z,.917,.032,.11,0xffebcc,deck)
    if(!b.level)for(let j=-7;j<=7;j++)b.box(j*.409,beam-.011,z,.019,.034,1.121,coal)
  }
  const [u,v]=a.sign,y=27.368
  b.at(u,y,v,.171,()=>{
    b.box(0,1.327,0,1.17,2.692,.193,0x176fa3)
    b.box(-.085,1.213,.064,1.006,2.532,.119,0x183f70)
    const rows=['Panmure','Library','& Hall']
    for(let j=0;j<3;j++)b.label(rows[j],-.134,2.313-j*.167,.136,.871,.162,cream,navy,'vinyl')
    b.label('7–13',.302,2.599,.109,.337,.09,cream,navy,'vinyl')
    field(b,-.579,.427,.281,.58,.129,cream)
    b.label('Auckland Council',-.093,.421,.139,.951,.101,navy,cream,'vinyl')
    if(!b.level)for(let j=0;j<3;j++)field(b,-.446,.193-j*.077,1.358-j*.119,1.381-j*.119,.137,steel)
  })
}
function south(b,m,e,p){
  const start=-7.461,end=12.323
  readingBay(b,m,e,p,start,end,deck+.317,beam,coal,4)
  if(b.level>1)return
  b.box(2.063,deck-.004,.914,21.718,.177,1.877,0x999585,'plaster')
  for(let i=0;i<=14;i++){
    const x=-8.714+i*1.54
    b.box(x,deck+.528,1.765,.042,1.072,.052,grey)
  }
  b.box(2.063,deck+1.077,1.773,21.736,.062,.061,cream)
  field(b,-8.699,12.807,deck+.133,deck+.871,1.762,0x919741)
  for(const x of [-8.635,12.791])b.box(x,deck-1.342,1.171,.331,2.718,.376,grey,'plaster')
  // Two facing rows between the north-south aisles. Sample the actual
  // ground triangles here since the lot falls towards the bus station.
  const pt=(u,v)=>{
    const x=e.cx+u*e.nz+v*e.nx,z=e.cz-u*e.nx+v*e.nz
    return [u,groundAt(b,x,z)+.142,v]
  }
  for(const left of [-12.112,-7.303,4.393]){
    const pieces=b.level?3:8
    for(let i=0;i<=7;i++){
      const t=11.324+i*2.568
      for(let j=0;j<pieces;j++){
        const u=left+4.809*j/pieces,v=u+4.809/pieces
        b.face('stripe',0xe1dece,pt(u,t+.043),pt(v,t+.043),pt(v,t-.043),pt(u,t-.043))
      }
    }
  }
}
function roofLights(b){
  for(const v of [-22.87,-28.873]){
    b.box(5.944,high+.226,v,15.321,.453,2.545,steel,'metal')
    b.box(5.944,high+.466,v,15.286,.043,2.498,lead,'metal')
    if(!b.level)for(let i=0;i<=15;i++)b.box(-1.58+i,high+.504,v,.048,.054,2.544,grey,'metal')
  }
  b.box(-4.627,high+.752,-14.769,4.341,1.526,3.121,grey,'metal')
  if(b.level>1)return
  for(let i=0;i<9;i++)b.box(-4.625,high+.183+i*.139,-13.142,4.21,.066,.142,steel,'metal')
}
export function panmureLibrary(b,m,p,lines,outline){
  roof(b,outline,[],lines,high,high,0,0xc6c6c3,b.level<2,'archDeck')
  for(const [i,e] of lines.entries()){
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      boundary(b,e,i)
      if(i===38){threshold(b,m,e,p);slopedPath(b)}
      if(i===1){south(b,m,e,p);roofLights(b)}
    })
  }
  return true
}
