// Mahunga Drive, immediately north of the warehouse at number 13.
// Independent return planes, not a hip across the entire industrial lot.
// Shape, colours and closure assumptions in scripts/auckland/mahunga-mill.md.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {sheet} from './architecture-te-tiki.js'
import {axis,mill,point} from './architecture-mahunga-mill-plan.js'

const bright=0xd8dbd9,sheeting=0xb6bdc1,metal=0x969b9b,ink=0x44484b
const wall=0xbbbab3,shadow=0x72787d,base=3.6
const rooflight=0x8a969d,old=0xa67057,flashing=0x744535
const ridge=7.29,top=15.511,low=14.006
const planes=[
  [15.08,24.61,6.969,.24676],[24.61,34.29,4.569,.24746],
  [34.29,43.96,2.295,.24407],[43.96,53.57,.124,.2397],
  [53.57,61.36,.694,.24522],[61.36,64.16,16.48,-.04738]
]
const west=x=>13.62+.04581*x
const office=(u,v)=>8.4497+.05132*u-.00099*v
const red=(u,v)=>17.4025+.00154*u-.10424*v
const dock=(u,v)=>12.208-.08711*v

function side(b,l,t,r,d,tone=wall,material='plaster'){
  const [x,z]=point(l,t),[a,c]=point(r,d),w=Math.hypot(a-x,c-z)
  return facade(b,{x,z,nx:(z-c)/w,nz:(a-x)/w,w},{
    kind:6,frame:ink,trim:shadow,body:tone,material,base:5.2,salt:197
  })
}

function roof(f){
  // The back half of the old north roof has been re-sheeted. Stop at
  // the visible change of material, keeping the light strips continuous.
  const flat=(a,t,r,d,fn,colour,lights=[],width=.84)=>{
    const p=(u,v)=>[u,fn(u,v),v]
    const surface=(l,r,col)=>f.face(col,p(l,t),p(l,d),p(r,d),p(r,t),27)
    let l=a
    for(const x of lights){
      const u=x-width/2,v=x+width/2
      if(u<=l||v>=r)continue
      surface(l,u,colour)
      surface(u,v,rooflight)
      l=v
    }
    surface(l,r,colour)
  }
  const ribs=(start,n,pitch)=>Array.from({length:n},(_,i)=>start+pitch*i)
  for(const [t,d,a,h] of [[-.41,ridge,low,top],[ridge,15.08,top,low]]){
    const fn=(u,v)=>a+(v-t)*(h-a)/(d-t)
    flat(.22,t,33.55,d,fn,bright,ribs(3.07,6,5.17))
    flat(33.55,t,65.79,d,fn,0xb58e78,ribs(38.16,6,5.1))
    const point=v=>[65.79,fn(65.79,v),v]
    const tip=v=>[71.39,low,v]
    if(t===ridge)f.face(0xb58e78,point(t),point(d),tip(d),null,27)
    else f.face(0xb58e78,point(t),point(d),tip(t),null,27)
  }
  f.face(0xb28c73,[65.79,top,ridge],[71.39,low,15.08],[71.39,low,-.41],null,27)
  f.box(33.01,top-.049,ridge,65.56,.089,.24,metal)
  if(!f.far)for(const z of [-.41,15.08])f.line([65.79,top,ridge],[71.39,low,z],.135,metal)
  flat(.48,15.08,10.89,64.39,west,sheeting)
  f.box(6.93,13.85,21.62,3.23,2.28,3.1,metal,sheeting)
  if(!f.coarse)for(const y of [14.12,16.01])f.box(6.93,y,21.62,3.33,.063,3.19,shadow)
  for(const [i,[t,d,a,k]] of planes.entries()){
    const fn=(u,v)=>a+v*k
    if(i<4)flat(10.89,t,61.21,d,fn,i===2?old:i===1?0xc3c4be:0xcececb,
      ribs(i===3?13.22:12.51,i===3?9:10,5.151),i===2?.968:.721)
    else flat(10.89,t,56.22,d,fn,i===4?bright:sheeting)
    if(i===3)continue
    const y=fn(0,d)
    if(i===5)break
    const next=planes[i+1],below=next[2]+d*next[3]
    const r=i===4?56.22:61.21
    f.face(metal,[10.89,below,d],[r,below,d],[r,y,d],[10.89,y,d])
    if(!f.coarse){
      for(const x of ribs(12.51,9,5.151))
        f.line([x,below,d],[x,y,d],.078,shadow)
    }
  }
  // Folded ridge and junction flashings are shared by both meshes.
  // They cover the T joints of the separately packed rooflight strips.
  f.box(35.78,13.901,15.08,71.11,.143,.121,metal)
  f.box(10.89,14.03,39.67,.132,.116,49.24,metal)
  f.box(61.21,12.671,26.08,.152,.264,22,metal,bright)
  for(const [i,[,d,a,k]] of planes.slice(0,5).entries()){
    const z=i===3?13.821:a+k*d
    const r=i===4?56.22:61.21
    f.box((r+10.89)/2,z-.074,d,r-10.89,.099,.123,i===2?flashing:metal)
  }
  // Smaller eastern hip on the taller rear shed. Both wing roofs are
  // lower than this clerestory and the long northern portal.
  const a=[56.22,14.765,58.69],b=[56.22,13.55,53.57],c=[56.22,13.55,64.16]
  const d=[61.21,13.55,53.57],e=[61.21,13.55,64.16]
  f.face(0xc0b9aa,b,a,d,null,27)
  f.face(0xb8bab6,a,e,d,null,27)
  f.face(0xc5c3be,a,c,e,null,27)
  f.face(shadow,c,a,b)
  f.face(shadow,b,a,[56.22,15.024,58.69],[56.22,13.83,53.57])
  f.face(shadow,a,[56.22,13.55,61.36],[56.22,15.74,61.36],[56.22,15.024,58.69])
  if(!f.far)for(const p of [b,c,d,e])f.line(a,p,.167,flashing)
  flat(61.21,15.08,70.92,37.08,office,bright)
  flat(45.7,64.16,57.87,71.12,red,0xae5940)
  sheet(f,[45.26,-6.064,62,-.13],dock,[],.842,true)
}

// A clear inset in the low returns lies west of the large canopy.
// The survey resolves the shutter plane but misses the top of the
// opening. Infer the head and framing without opening the wall below
// the canopy itself, where the laser cannot see the wall at all.
function north(b,f){
  const n=side(b,70.92,-.13,.48,-.13,sheeting,'batten')
  const l=70.92-40.88,r=70.92-36.09,h=9.09,face=.092,back=-.372
  const y=f.far?5.17:groundAtWall(b,38.47,-.24)
  for(const [a,z,bottom] of [[0,l,base],[l,r,h],[r,n.e.w,base]])
    n.fill(a,z,bottom,9.33,face,wall,'plaster')
  for(const u of [0,n.e.w])n.poly([[u,base,0],[u,base,face],[u,9.33,face],[u,9.33,0]],wall)
  for(const u of [l,r])n.poly([[u,base,back],[u,base,face],[u,h,face],[u,h,back]],shadow)
  n.poly([[l,h,back],[l,h,face],[r,h,face],[r,h,back]],shadow)
  n.fill(l,r,base,h,back,0x93999b,'paint',[.59,.59,.72,.72])
  n.fill(0,n.e.w,9.33,low)
  n.band(0,n.e.w,low-.157,low,.307,0,ink)
  n.band(0,n.e.w,9.28,9.38,.157,-.04,shadow)
  if(f.coarse)return
  n.fill(l,r,y-.15,y+.047,back+.023,ink,'paint')
  for(let k=y+.121;k<h-.035;k+=.131)n.fill(l,r,k,k+.026,back+.012,shadow,'paint')
  for(const t of [l,r])n.band(t-.071,t+.071,base,h,.14,back,metal)
  n.band(l-.119,r+.119,h-.023,h+.124,.217,back,shadow)
  for(let k=4.63;k<70;k+=4.88)if(k<l-.4||k>r+.4)
    n.fill(k-.012,k+.012,base,9.28,.096,0x737677,'paint')
  // The projection spans almost six metres. Keep the inferred rafters
  // and brackets above the yard and the parked vehicles below it.
  for(const x of [45.43,50.91,56.38,61.86]){
    f.line([x,dock(x,-5.94)-.237,-5.94],[x,dock(x,-.09)-.237,-.09],.168,shadow,.217)
    f.line([x,10.46,-.116],[x,12.101,-2.69],.123,metal)
  }
  for(const z of [-5.88,-3.92,-1.96])
    f.box(53.63,dock(0,z)-.376,z,16.68,.063,.088,shadow)
  for(const x of [45.21,62.12]){
    f.line([x,y-.254,-.36],[x,9.31,-.36],.132,shadow)
    f.line([x,9.31,-.36],[x,10.07,-.23],.132,shadow)
    f.line([x,10.07,-.23],[x,13.94,-.23],.132,shadow)
  }
}

function longSheds(b,f){
  // Main portal, short west lean-to and the stepped south faces.
  north(b,f)
  const rear=side(b,.48,-.13,.48,64.16,sheeting,'batten')
  rear.fill(0,rear.e.w,base,9.38,0,wall,'plaster')
  rear.poly([[0,9.38],[7.42,9.38],[7.42,top],[0,low]])
  rear.poly([[7.42,9.38],[15.21,9.38],[15.21,low],[7.42,top]])
  rear.fill(15.21,rear.e.w,9.38,west(.48))
  const south=side(b,.48,64.16,61.21,64.16,sheeting,'batten')
  south.fill(0,south.e.w,base,9.78,0,wall,'plaster')
  south.fill(0,south.e.w,9.78,13.46)
  south.poly([[0,13.46],[10.41,13.46],[10.41,west(10.89)],[0,west(.48)]])
  south.band(0,south.e.w,13.31,13.46,.17,-.01,ink)
  for(const [u,v,x,z] of [[45.7,64.16,45.7,71.12],[45.7,71.12,57.87,71.12],[57.87,71.12,57.87,64.16]]){
    const a=side(b,u,v,x,z,sheeting,'batten')
    a.poly([[0,base],[a.e.w,base],[a.e.w,red(x,z)],[0,red(u,v)]])
  }
  const gable=side(b,.48,15.08,71.39,15.08,sheeting,'batten')
  gable.fill(0,gable.e.w,10.59,low)
  // The roof steps rise above one another. Faces hidden below the
  // lowest slope are harmless inside the closed plant, out of view.
  const join=side(b,10.89,64.16,10.89,15.08,sheeting,'batten')
  join.fill(0,join.e.w,10.6,west(10.89))
  const e=side(b,61.21,53.57,10.89,53.57,sheeting,'batten')
  e.fill(0,e.e.w,12.96,13.86)
  const last=side(b,10.89,53.57,10.89,61.36,sheeting,'batten')
  last.poly([[0,13.76],[7.79,13.76],[7.79,15.744],[0,13.832]])
  const edge=side(b,61.21,64.16,61.21,15.08,bright,'batten')
  edge.fill(0,edge.e.w,base,10.81,0,ink,'plaster')
  edge.fill(0,10.59,10.81,13.55)
  for(const [t,d,a,k] of planes.slice(0,4)){
    const l=64.16-d,r=64.16-t
    edge.poly([[l,10.61],[r,10.61],[r,a+k*t],[l,a+k*d]])
  }
  // Continuous fascia along the portion seen from Mahunga Drive.
  edge.fill(0,27.08,10.66,13.55,.037,sheeting,'batten')
  edge.band(0,27.08,13.4,13.57,.089,-.06,bright)
  // Low projecting hood in the scanner returns above the two marked
  // access spaces. An inferred recessed entry sits directly beneath.
  f.box(61.936,7.841,48.87,1.525,.182,3.968,ink,metal,true)
  if(f.coarse)return
  for(const z of [38.07,43.96,53.57,61.36,63.77]){
    const y=groundAtWall(b,61.21,z)
    f.line([61.41,y,z],[61.41,13.48,z],.121,metal)
  }
  for(let i=0;i<8;i++){
    const u=1.68+3.103*i
    if(i===4||i===5)continue
    edge.fill(u,u+2.86,7.12,7.84,.082,shadow,'paint')
    for(let j=0;j<4;j++)edge.fill(u+.021+j*.706,u+.69+j*.706,7.151,7.78,.089,0x45525a,'paint')
  }
  edge.fill(13.98,16.6,5.05,7.65,.041,0x2b3436,'paint')
  for(const t of [13.98,15.29,16.6])edge.band(t-.039,t+.039,5.11,7.69,.092,.036,shadow)
}
const groundAtWall=(b,x,z)=>b.ground(...point(x,z))+.135

function portals(b,f){
  const end=side(b,70.92,15.08,70.92,-.13,sheeting,'batten')
  end.fill(0,end.e.w,base,9.84,0,ink,'plaster')
  end.fill(0,end.e.w,9.84,low)
  end.band(0,end.e.w,13.822,low,.48,-.02,metal)
  // The end of the mapped service drive points at the main loading
  // opening. Take the horizontal position from that end of the drive.
  const l=4.02,r=10.29
  const y=f.far?5.15:groundAtWall(b,70.92,8.12)
  end.fill(l-.11,r+.11,y-.112,9.46,.031,0x292929,'paint')
  end.fill(l,r,y,9.29,.039,0x9da2a3,'paint')
  if(!f.coarse){
    for(let i=1;i<38;i++)end.fill(l,r,y+i*.109,y+i*.109+.029,.045,0x777d7f,'paint')
    for(const t of [l,r])end.band(t-.083,t+.083,y,9.51,.13,.023,shadow)
    end.band(l-.156,r+.156,9.37,9.57,.26,.021,metal)
  }
  entrance(b,f)
}

// The company's eastern elevation photograph shows a metal sign bay
// and narrow high lights beside the taller windows and projecting porch.
// Plain lettering, with no reproduction of the company artwork.
function entrance(b,f){
  const x=70.92,v=37.08
  const w=side(b,x,v,x,15.08,shadow,'metal')
  const panel=0x888e91,returnWall=0xbdbab0,joint=0x373b40
  const cap=t=>13.36-.098*Math.min(t,7.18)
  const q=7.18
  w.fill(0,.21,base,11.08,0,panel,'metal')
  w.fill(.21,2.59,base,5.14,0,ink,'paint')
  w.fill(.21,2.59,5.14,8.395,.002,sheeting,'paint')
  w.fill(2.59,2.74,base,8.395,0,ink,'paint')
  w.window(2.74,6.98,base,8.395,{sill:5.25,lights:5,meeting:.934,depth:.108,room:true})
  w.fill(6.98,q,base,8.395,0,panel,'metal')
  w.fill(.21,q,8.395,11.08,0,panel,'metal')
  w.fill(0,1.51,11.08,12.19,0,panel,'metal')
  w.window(1.51,5.58,11.08,12.19,{lights:6,depth:.105,meeting:.459,room:true})
  w.fill(5.58,q,11.08,12.19,0,panel,'metal')
  w.poly([[0,12.19],[q,12.19],[q,cap(q)],[0,cap(0)]],panel,0,'metal')
  // The height change above the return is a short length of parapet.
  w.fill(q,22,base,5.08,0,ink)
  const run=(a,l,r,n,lower)=>{
    const gap=.194
    const material=lower?ink:returnWall
    const foot=lower?5.08:8.53,h=lower?8.53:12.385
    a.fill(l,l+gap,foot,h,0,material,'plaster')
    a.fill(r-gap,r,foot,h,0,material,'plaster')
    a.window(l+gap,r-gap,foot,lower?7.91:11.79,{
      top:h,sill:lower?6.163:9.41,lights:n,seed:Math.floor(l*19),room:true,depth:.135
    })
  }
  for(const lower of [false,true]){
    for(const [l,r] of [[q,10.71],[10.71,14.67]])run(w,l,r,4,lower)
    if(!lower)run(w,14.67,22,8,false)
    else{
      w.fill(14.67,15.21,5.08,8.53,0,ink,'plaster')
      w.window(15.21,21.28,5.08,8.326,{top:8.53,sill:5.194,lights:6,
        seed:191,door:true,room:true,depth:.286})
      w.fill(21.28,22,5.08,8.53,0,ink,'plaster')
    }
  }
  const left=side(b,61.21,v,x,v,returnWall)
  left.fill(0,9.71,base,5.08,0,ink)
  for(const low of [false,true])for(let i=0;i<2;i++)run(left,i*4.855,(i+1)*4.855,5,low)
  left.fill(0,9.71,12.385,cap(0),0,panel,'metal')
  w.band(q,22,12.329,12.46,.101,-.139,bright)
  left.band(0,9.71,cap(0)-.018,cap(0)+.025,.081,-.179,bright)
  for(const [l,t,r,d,y,h] of [[x,15.08,x,29.9,12.37,12.37],
    [x,29.9,x,v,cap(q),cap(0)],[x,v,61.21,v,cap(0),cap(0)]]){
    const back=side(b,l,t,r,d,metal,'batten')
    back.poly([[0,office(l,t)],[back.e.w,office(r,d)],[back.e.w,h],[0,y]])
  }
  // The separate high and low hoods are both present in the survey.
  f.box(72.41,9.449,19.13,3.077,.182,6.183,ink,shadow,true)
  if(f.coarse)return
  for(const v of [16.19,22.04])f.line([70.94,9.307,v],[73.92,9.307,v],.136,shadow)
  for(let y=5.214;y<8.375;y+=.111)w.fill(.21,2.59,y,y+.041,.023,0x858788,'paint')
  w.band(.192,q,8.39,8.457,.102,-.041,joint)
  w.bar(0,cap(0),q,cap(q),.024,.071,ink)
  for(const t of [1.482,3.61,5.611,7.14]){
    w.fill(t-.008,t+.008,8.427,11.071,.008,joint,'paint')
    w.fill(t-.008,t+.008,12.21,cap(t),.008,joint,'paint')
  }
  for(const h of [9.675,10.981])w.fill(.02,q,h-.009,h+.009,.009,joint,'paint')
  for(const t of [2.87,5.67]){
    const z=v-t
    f.box(x+.061,10.529,z,.107,.253,.129,ink)
    for(const y of [10.596,10.724]){
      f.line([x+.09,y,z],[x+.714,10.965,z],.036,ink)
      f.line([x+.714,10.965,z],[x+.984,10.913,z],.043,ink)
    }
    f.box(x+1.066,10.864,z,.335,.095,.256,joint)
    f.box(x+1.09,10.842,z,.256,.022,.182,bright,bright,true)
  }
  const [a,d]=point(x,v)
  b.at(a,0,d,Math.PI/2-axis[2],()=>{
    b.label('Superlux',3.59,9.514,.047,5.718,1.051,0x20272d,panel,'vinyl')
  })
  for(const z of [15.3,37.02]){
    f.line([71.087,5.07,z],[71.087,12.38,z],.112,metal)
    for(const y of [6.11,8.37,11.74])f.box(71.067,y,z,.23,.049,.148,shadow)
  }
}

export function mahungaMill(b,r){
  if(r[0]!==4076293||!mill.unit(r))return false
  const f=frame(b,axis,0)
  roof(f)
  longSheds(b,f)
  portals(b,f)
  return true
}
