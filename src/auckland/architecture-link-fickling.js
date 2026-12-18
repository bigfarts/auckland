import {frame} from './architecture-frame.js'
import {shapeHash} from './architecture-clearance.js'
import {ficklingAxes,ficklingID,ficklingPoint,centre,wingStep,wingFloor} from './architecture-link-fickling-plan.js'
import {ficklingEntries,courtRoom} from './architecture-link-fickling-entries.js'
import {ficklingRoofs} from './architecture-link-fickling-roofs.js'

// The 2024 laser survey locates the upper library portal, western court,
// projecting rooms, roof steps and principal stair. Cedar posts, slot
// windows and screens follow SGA's published exterior photographs.
const lead=0x343236,charcoal=0x302e2f,graphite=0x25262b,ash=0x8c8984,stone=0xa8a59f
const ink=0x333436,grey=0x929492,iron=0x7a7c7d,lime=0x91ac2e,orange=0xe2571e,ochre=0xe17926,fog=0xcecfc9
const snow=0xe0ded9,steel=0xafb2ac,black=0x252827,smoke=0x53636a,oak=0xae8154
const floor=75.186
const quarter=Math.PI/2

// Packed files from the older survey contain a hipped roof crossing both
// approaches. Refuse to modify any other block, even after partial bakes.
export function oldFickling(i,j,p,n,size,rows){
  if(i||j!==4||n!==193813||size!==254457)return rows
  const first=163505,end=first+329
  if(shapeHash(p,n,first,329)!==2279266920||rows?.some(q=>q.first<end&&q.end>first))return rows
  // These are the opposite extrema of the LINZ outline. The worker
  // only needs its original 60 m owner before invoking fickling().
  const r=[ficklingID,[4737,9164,5247,9631],757,64,100,10131089,6,1,2]
  return [...(rows||[]),{first,end,r}].sort((a,b)=>a.first-b.first)
}
function side(b,u,v,angle){
  return frame(b,[...ficklingPoint(u,v),ficklingAxes[2]-angle],0)
}

function panel(f,l,r,y,h,z,tint,mode=22){
  if(r-l<.003||h-y<.003)return
  f.face(tint,[l,y,z],[r,y,z],[r,h,z],[l,h,z],mode)
}
function strip(f,l,r,y,h,z,c,n){
  if(f.coarse)return
  for(let i=1;i<n;i++){
    const u=l+(r-l)*i/n
    panel(f,u-.008,u+.008,y,h,z,c)
  }
}
function glass(f,l,r,y,h,z,tint=smoke,n=0,seed=9){
  const u=z+.024
  const panes=n||Math.max(1,Math.round((r-l)/1.371))
  f.glass(tint,0,panes,1,[l,y,u],[r,y,u],[r,h,u],[l,h,u],seed)
  if(f.coarse)return
  for(let i=0;i<=panes;i++)f.box(l+(r-l)*i/panes,y,z+.057,.052,h-y,.097,black)
  for(const t of [y,h])f.box((r+l)*.5,t-.038,z+.081,r-l,.076,.127,black)
}

function slot(f,l,r,y,h,z,c){
  const w=r-l,t=.139,d=.638
  glass(f,l,r,y,h,z+.022,smoke,Math.round(w/1.688))
  const x=(r+l)/2
  for(const a of [l-.061,r+.061])f.box(a,y-t,z+d*.5,t,h-y+t*2,d,c,c,true)
  f.box(x,h,z+d*.5,w,t,d,c,c,true)
  f.box(x,y-t,z+d*.5,w,t,d,c,c,true)
}
function fins(f,l,r,y,h,z,n,w,d,c){
  if(f.coarse){
    f.face(iron,[l,y,z],[r,y,z],[r,h,z],[l,h,z],26)
    return
  }
  for(let i=0;i<n;i++)f.box(l+(r-l)*i/(n-1),y,z,w,h-y,d,c,steel)
}

// The west wall is an open solar screen, not solid cladding. Recess
// the glazed rooms behind its fins and the folded green frame.
function west(b,f){
  const w=side(b,-16.693,0,-quarter)
  const l=-29.887,r=-15.905
  const y=79.296,t=82.657
  panel(w,l,r,floor,75.882,0,ash)
  panel(w,l,r,75.828,y,-1.437,lead)
  glass(w,-28.721,-16.164,75.934,78.918,-1.414)
  panel(w,l,-28.014,75.864,y,-1.328,lime)
  fins(w,-27.906,-17.707,75.883,y,-.56,55,.072,.203,grey)
  w.box(-22.828,78.916,-.714,13.901,.385,1.446,lead,graphite,true)
  w.box(-22.902,82.736,-.683,13.993,.328,1.522,lead,ash,true)
  panel(w,l,r,y,t+.092,-1.216,lead)
  glass(w,l+.124,-26.084,y+.098,t-.069,-1.156)
  glass(w,-19.972,r-.133,y+.098,t-.069,-1.155)
  panel(w,-26.29,-19.693,y-.024,t-.019,-.517,charcoal)
  slot(w,-25.967,-20.012,80.165,81.109,-.496,lime)
  fins(w,-27.954,-26.512,y,t,-.257,10,.102,.54,steel)
  fins(w,-19.35,r-.281,y,t,-.237,10,.073,.449,iron)
  for(const a of [l+.068,r-.068])w.box(a,y,-.697,.174,3.741,1.553,lead)
  // Lower glass returns extend behind the bank of metal fins.
  for(const z of [l+.05,r-.05]){
    f.face(lead,[-15.251,75.755,z],[-16.017,75.755,z],[-16.017,79.11,z],[-15.251,79.11,z])
    f.glass(smoke,0,4,1,[-15.25,75.935,z],[-10.991,75.935,z],[-10.991,78.918,z],[-15.25,78.918,z])
  }
  const q=-16.702
  for(const z of [l,r])f.face(charcoal,[q,78.942,z],[-15.189,78.942,z],[-15.189,83.061,z],[q,83.061,z])
  if(f.coarse)return
  for(const [a,c] of [[l+.133,-27.964],[-19.923,r-.084]]){
    w.line([a,80.331,.031],[c,80.331,.031],.037,iron)
    w.line([a,79.419,.031],[c,79.419,.031],.026,iron)
    for(let p=a;p<c;p+=.154)w.line([p,79.296,.031],[p,80.331,.031],.017,iron)
  }
}

function wingStair(b,f){
  const p=wingStep,l=p.l,r=p.r
  const h=wingFloor(p.landing)
  const t=-6.025
  const g=side(b,0,p.door,Math.PI)
  panel(g,-r,-t,75.37,78.217,.018,ash)
  if(!f.coarse)for(let i=0;i<12;i++)panel(g,-r,-t,75.809+i*.183,75.824+i*.183,.024,iron)
  panel(g,-r,-t,78.217,82.316,.018,lead)
  glass(g,-r-.061,-t,78.21,81.914,.063,smoke,3)
  g.box((-r-t)*.5,81.898,.081,r-t,.793,.274,ochre)
  for(const x of [r,t])f.box(x,78.261,p.door-.553,.117,3.76,1.236,orange)
  f.box((t+r)/2,h-.171,(p.landing+p.door)*.5,r-t,.171,p.door-p.landing,stone,stone,true)
  if(f.far){
    f.face(ash,[l,p.base,p.v],[l,h,p.landing],[r,h,p.landing],[r,p.base,p.v])
    return
  }
  for(let k=0;k<14;k++){
    const v=p.v+k*p.run,y=p.base+(k+1)*p.rise
    f.box((l+r)/2,y-.073,v+p.run*.5,r-l,.073,p.run+.015,ash,stone,true)
    f.box((l+r)/2,y-.035,v+.009,r-l+.011,.036,.057,0xebb320)
  }
  for(const x of [l,r]){
    const side=x===l?-1:1
    f.line([x,p.base-.061,p.v],[x,h-.133,p.landing],.204,iron,.094)
    const rail=x+side*.049
    for(let i=0;i<4;i++){
      const v=p.v+.138+p.run*(i*4)
      const y=wingFloor(v)
      f.line([rail,y-.113,v],[rail,y+.899,v],.034,steel)
      if(i){
        const a=v-p.run*4
        for(const add of [.439,.895])f.line([rail,y-4*p.rise+add,a],[rail,y+add,v],.034,steel)
      }
    }
    f.line([rail,h+.724,p.landing-.379],[rail,h+.908,p.landing],.034,steel)
    f.line([rail,h+.908,p.landing],[rail,h+.908,p.door-.079],.037,steel)
  }
  // Two timber benches at the actual picnic table footprint.
  const z=-41.888,x=-8.628,y=75.797
  f.box(x,y+.686,z,3.782,.108,.814,oak)
  for(const side of [-1,1]){
    const v=z+side*.746
    f.box(x,y+.396,v,3.73,.088,.32,oak)
    for(const sign of [-1,1])f.box(x+sign*1.258,y-.256,v,.11,.652,.274,iron)
    if(!f.coarse)for(let i=1;i<4;i++)f.box(x,y+.795,z-.411+i*.206,3.7,.002,.006,lead)
    f.box(x+side*1.17,y-.171,z,.116,.857,.72,iron)
  }
}

function north(b,f){
  const n=side(b,0,-38.214,Math.PI)
  panel(n,6.054,12.496,78.523,82.718,.047,charcoal)
  panel(n,6.054,6.174,floor,78.523,.047,charcoal)
  panel(n,11.192,12.496,floor,78.523,.047,charcoal)
  panel(n,6.174,11.192,floor,75.829,.047,charcoal)
  if(f.coarse)glass(n,6.174,11.192,75.829,78.523,.067,smoke,4)
  else courtRoom(b)
  slot(n,6.331,12.17,80.031,81.084,.087,orange)
  strip(n,6.033,12.486,79.031,82.718,.061,graphite,5)
  const q=side(b,-6.018,0,quarter)
  panel(q,34.245,38.258,75.158,82.696,0,charcoal)
  const j=side(b,-2.966,0,-quarter)
  panel(j,-45.24,-34.21,75.141,78.942,.11,stone)
  panel(j,-45.24,-34.21,78.941,82.978,.11,lead)
  if(!f.coarse)for(let y=75.913;y<78.899;y+=.19)panel(j,-45.24,-34.21,y,y+.011,.126,iron)
  const g=side(b,0,-45.281,Math.PI)
  panel(g,-8.179,3.081,floor,82.993,0,lead)
  glass(g,-7.262,2.43,76.029,78.819,.04)
  glass(g,-7.262,1.071,80.316,81.724,.04)
  strip(g,-8.179,3.081,78.96,80.219,.022,black,11)
  const h=side(b,0,-41.071,Math.PI)
  panel(h,-24.193,-8.17,floor,82.792,.01,lead)
  glass(h,-23.198,-9.05,76.18,78.523,.03)
  glass(h,-23.198,-9.05,79.671,82.279,.03)
  fins(h,-23.106,-9.033,79.436,82.615,.142,12,.092,.386,fog)
  const west=side(b,-12.502,0,-quarter)
  panel(west,-38.249,-35.914,floor,82.713,0,lead)
  glass(west,-38.246,-36.111,75.861,78.931,.042)
  const pocket=side(b,0,-35.949,Math.PI)
  panel(pocket,12.498,14.419,floor,82.833,0,lead)
  const w=side(b,-14.417,0,-quarter)
  panel(w,-35.964,-29.819,floor,82.741,0,graphite)
  glass(w,-35.222,-30.107,75.82,78.641,.036)
  slot(w,-34.41,-30.723,80.064,81.187,.035,lime)
  wingStair(b,f)
}

function east(b,f){
  const e=side(b,24.175,0,quarter)
  panel(e,29.783,41.112,floor,82.941,0,lead)
  glass(e,30.081,40.883,76.078,78.985,.049)
  glass(e,30.081,40.883,79.589,82.485,.049)
  fins(e,30.14,40.82,79.244,82.613,.229,8,.183,.462,fog)
  const central=side(b,24.988,0,quarter)
  panel(central,15.861,29.907,floor,83.342,0,charcoal)
  glass(central,16.412,29.278,75.994,78.581,.026)
  glass(central,16.412,29.278,79.877,82.262,.026)
  strip(central,15.883,29.883,78.687,79.867,.011,graphite,11)
  const s=side(b,18.161,0,quarter)
  panel(s,6.482,15.933,floor,82.935,0,lead)
  glass(s,6.8,14.675,76.616,78.924,.049)
  slot(s,6.977,14.584,80.084,81.286,.043,orange)
  // Full-height stair returns and the offsets between hall and wings.
  f.box(24.481,floor,-29.822,1.041,8.127,.207,lead)
  f.box(-15.502,floor,-29.847,2.437,7.724,.128,lead)
  f.box(8.141,floor,-43.094,.152,7.764,4.359,lead)
  f.box(21.561,floor,-15.884,6.836,8.179,.137,charcoal)
}

function meetingRooms(b,f){
  const rooms=side(b,-8.149,-8.62,-Math.PI*.25)
  for(const x of [-1.692,1.692]){
    rooms.face(charcoal,[x,75.311,0],[x,75.311,6.312],[x,82.707,6.312],[x,83.957,0])
    rooms.face(snow,[x,82.707,6.312],[x,83.957,0],[x,84.098,0],[x,82.848,6.312])
    if(!f.coarse)for(let i=1;i<=4;i++){
      const a=i*1.26
      rooms.box(x,75.347,a,.014,8.465-.194*a,.019,graphite)
    }
  }
  rooms.face(lead,[-1.717,84.082,0],[-1.717,82.831,6.373],[1.717,82.831,6.373],[1.717,84.082,0],27)
  panel(rooms,-1.699,1.698,75.261,82.817,6.302,charcoal)
  glass(rooms,-1.441,1.414,75.901,78.862,6.324,smoke,3)
  glass(rooms,-1.441,1.414,79.632,82.517,6.324,smoke,3)
  const q=side(b,-9.071,0,-quarter)
  panel(q,-12.692,-6.609,75.293,82.881,.017,snow)
  glass(q,-12.193,-9.555,75.955,78.892,.041)
  glass(q,-12.193,-9.555,79.618,82.245,.041)
  // The stairwell has two vertical reveals. A narrow white blade sits
  // above the cedar canopy and returns to the green bridge soffit.
  panel(q,-15.908,-12.617,79.131,82.784,.037,lead)
  glass(q,-15.815,-14.776,79.491,82.206,.082,smoke,1)
  q.box(-15.329,81.608,.137,1.225,.584,.211,lime)
  q.box(-13.585,79.359,.167,2.515,3.478,.274,snow)
  q.box(-11.052,79.085,.107,2.561,.461,.171,charcoal)
  q.box(-11.052,78.69,.103,2.561,.41,.169,lead)
  for(const z of [-12.263,-9.814]){
    q.box(z,75.647,.12,.085,7.122,.184,graphite)
    q.box(z,76.113,.225,.038,5.191,.065,steel)
  }
  // Over the entry, the outside wall folds up to the two meeting rooms.
  q.face(snow,[-9.792,82.791,0],[-8.606,83.437,.035],[-8.606,82.737,.035])
  if(f.coarse)return
  for(let t=0;t<33;t++)panel(q,-9.788,-8.408,75.949+.197*t,75.958+.197*t,.028,fog)
  const [x,z]=ficklingPoint(-9.126,-10.139)
  b.at(x,0,z,-quarter-ficklingAxes[2],()=>{
    b.box(0,77.35,.153,.76,.789,.052,ink)
    b.label('FICKLING',0,77.492,.181,.624,.107,0xffffff,0,'vinyl')
    b.label('Convention Centre',0,77.324,.181,.692,.074,snow,0,'vinyl')
    b.box(0,77.083,.181,.69,.067,.017,lime)
  })
}

function south(b,f){
  const a=side(b,0,-6.441,0)
  panel(a,-9.061,18.188,74.872,79.326,0,lead)
  glass(a,-8.781,-3.192,76.206,78.863,.04)
  panel(a,-4.911,-3.277,75.835,79.419,.118,lime)
  panel(a,-3.233,.713,75.329,78.952,.035,ash)
  strip(a,-3.222,.698,75.782,78.939,.046,iron,13)
  panel(a,-2.231,-.424,75.864,78.133,.069,lead)
  if(!f.coarse){
    a.box(-1.327,75.886,.079,.016,2.246,.027,iron)
    a.box(-.679,76.936,.103,.205,.02,.037,steel)
  }
  panel(a,-9.083,-3.241,79.305,82.951,0,charcoal)
  glass(a,-8.809,-3.32,79.692,82.32,.06)
  panel(a,.72,18.186,79.301,82.946,0,lead)
  slot(a,1.065,7.293,79.991,81.259,.04,orange)
  glass(a,8.013,17.819,79.798,82.452,.051)
  glass(a,3.887,17.786,75.958,78.819,.051)
  fins(a,8.119,17.705,79.434,82.798,.17,12,.074,.279,fog)
  const L=-3.233,R=.768,front=-6.409,rear=-14.184
  const roof=v=>85.931+.067*(v-front)
  for(const x of [L,R]){
    f.face(snow,[x,82.604,rear],[x,82.604,front],[x,roof(front),front],[x,roof(rear),rear],22)
    if(!f.coarse)for(let t=0;t<31;t++){
      const v=rear+.146+t*.248
      f.box(x+(x===L?-.023:.023),82.659,v,.049,roof(v)-82.674,.031,fog)
    }
  }
  f.face(0xcfd1cf,[L,roof(front),front],[R,roof(front),front],[R,roof(rear),rear],[L,roof(rear),rear],27)
  panel(f,L,R,82.621,roof(rear),rear,snow)
  panel(f,L,R,82.283,roof(front),front,lead)
  glass(f,L+.286,R-.289,82.656,85.65,front+.058,smoke,3)
  for(const x of [L+.092,R-.092])f.box(x,79.319,front+.055,.192,6.624,.424,snow)
  f.box(centre,85.75,front+.107,4.02,.194,.364,snow)
  for(const x of [L+.424,R-.459])f.box(x,79.381,front+.044,.274,3.41,.288,lead)
  meetingRooms(b,f)
}


export function fickling(b,id){
  if(id!==ficklingID)return false
  const f=frame(b,ficklingAxes,0)
  north(b,f)
  east(b,f)
  south(b,f)
  west(b,f)
  ficklingRoofs(b,f)
  ficklingEntries(b,f)
  return true
}
