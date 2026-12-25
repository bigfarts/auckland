import {frame,word} from './architecture-frame.js'
import {achillesPlan,commerce,customs} from './architecture-achilles-plan.js'
import {achillesRoof} from './architecture-achilles-roof.js'
import {steelSash} from './architecture-steel-sashes.js'
import {achillesShops,canopy} from './architecture-achilles-shops.js'
import {field} from './architecture-public-foyer.js'

const wall=0xe7e8e4,mould=0xebebe6,trim=0xdad9d2
// Sill, crown and rise of the four segmental heads and the half-round.
const storeys=[[8.347,10.659,.189],[11.762,14.019,.193],[15.011,17.375,.196],
  [18.389,20.829,.203],[21.812,23.914,.946]]
const facades=[
  {line:customs,x:[-23.008,-18.741,-15.049,-11.771,-8.475,-5.161,-1.87],
    piers:[-25.138,-20.8,-16.848,-13.413,-10.116,-6.822,-3.493,-.273],
    tympanum:[-17.171,-6.412,26.726]},
  {line:commerce,x:[2.404,6.08,9.771,13.641,17.641,21.449,25.084,28.874],
    piers:[.268,4.287,7.826,11.704,15.607,19.574,23.241,26.994,30.861],
    tympanum:[7.215,20.105,26.744]}
]

function crown(f,l,r,[a,d,h]){
  const x=(a+d)/2,z=.221
  f.box((l+r)/2,25.514,.028,r-l+.344,.299,.573,mould,trim,true)
  f.box((l+r)/2,25.814,.034,r-l+.424,.22,.672,wall,trim,true)
  f.box((l+r)/2,25.975,.029,r-l+.459,.061,.756,mould,wall,true)
  // Follow the inward lip as well as the projecting cornice. The
  // coping is visible above roof level from the adjacent offices.
  f.box((l+r)/2,24.793,-.408,r-l,1.192,.659,trim,wall)
  f.face(wall,[a,25.988,z],[d,25.988,z],[x,h,z])
  const back=-.663
  f.face(trim,[d,25.988,back],[a,25.988,back],[x,h,back])
  f.face(trim,[a,25.988,z],[x,h,z],[x,h,back],[a,25.988,back])
  f.face(trim,[d,25.988,back],[x,h,back],[x,h,z],[d,25.988,z])
  for(const p of [a,d])f.line([p,25.969,0],[x,h,0],.098,mould,.723)
  if(f.far)return
  f.box((l+r)/2,24.402,.022,r-l+.233,.097,.287,mould)
  f.box(x,24.458,.092,d-a,.956,.166,mould)
  if(!f.coarse)f.box((l+r)/2,25.222,.118,r-l+.121,.049,.242,mould,trim,true)
  if(f.coarse)return
  f.box((l+r)/2,25.331,.049,r-l+.158,.186,.392,trim)
  // Pale raised letters, with a recessed shadow. The original stroke
  // helper's luminous sign material would make this glow after sunset.
  for(const [offset,colour] of [[.024,0x998f81],[0,0xf0efe6]]){
    const g={face:(t,a,p,q,r)=>f.face(t,a,p,q,r)}
    word(g,'ACHILLES HOUSE',[x+offset,24.651-offset,.218-offset],.544,8.129,colour,[1,0])
  }
}

function upper(b,{x,piers,line},l,r){
  const sill=6.8,attic=24.512
  field(b,l,r,attic,25.614,0,wall,'plaster')
  let start=l
  for(const [i,centre] of x.entries()){
    const width=1.908
    field(b,start,centre-width/2,sill,attic,0,wall,'plaster')
    let base=sill
    for(const [k,[y,head,rise]] of storeys.entries()){
      const top=k===4?attic:head+.477
      const salt=43*i+5*k+(line===commerce?239:21)
      steelSash(b,centre,width,y,head,rise,base,top,wall,salt)
      base=top
    }
    start=centre+width/2
  }
  field(b,start,r,sill,attic,0,wall,'plaster')
  field(b,l,r,6.34,sill,-.106,trim,'plaster')
  for(const [i,u] of piers.entries()){
    const end=!i||i===piers.length-1
    const w=end?.513:i===2||i===5?.622:.519
    const height=24.512-sill
    if(b.level===2){
      field(b,u-w/2,u+w/2,sill,attic,.095,mould)
      continue
    }
    b.box(u,sill+height/2,.053,w,height,.141,mould,'plaster',.856)
    if(end||i===1||i===piers.length-2){
      b.box(u,24.989,.037,w+.068,1.212,.258,mould,'plaster')
      b.box(u,25.713,.179,w+.189,.527,.426,mould,'plaster',.711)
    }
    if(!b.level){
      b.box(u,24.399,.071,w+.086,.089,.19,trim)
      const l=u-w/2-.053,r=u+w/2+.053
      field(b,l,l+.055,7.141,24.343,.005,trim)
      field(b,r-.055,r,7.141,24.343,.005,trim)
    }
  }
  if(b.level===0){
    const u=line===customs?-20.447:15.296
    b.pipe([u,7.067,.134],[u,24.501,.134],.046,trim,'paint',.046,7,false)
    for(let j=0;j<8;j++)b.box(u,8.178+2.24*j,.125,.124,.055,.143,0xb3ac9f)
  }
}

export function achillesHouse(b,m){
  if(!achillesPlan(m.r))return false
  achillesRoof(b)
  for(const a of facades){
    const {line,tympanum,x}=a
    const [u,v,theta]=line.frame,l=line===customs?-line.w:0,r=line===customs?0:line.w
    const f=frame(b,line.frame,0)
    crown(f,l,r,tympanum)
    if(f.far){
      f.face(wall,[l,6.783,0],[r,6.783,0],[r,25.524,0],[l,25.524,0])
      f.face(0x454749,[l,2.839,0],[r,2.839,0],[r,6.783,0],[l,6.783,0])
      for(const j of x)for(const [y,h,rise] of storeys){
        const a=j-.953,d=j+.953,z=.074,c=h-rise
        f.face(0x404243,[a,y,z],[d,y,z],[d,c,z],[a,c,z])
        f.face(0x404243,[a,c,z],[d,c,z],[j+.523,h,z],[j-.523,h,z])
      }
      continue
    }
    b.at(u,0,v,-theta,()=>{
      upper(b,a,l,r)
      achillesShops(b,m,line,a.piers)
    })
  }
  canopy(b)
  return true
}
