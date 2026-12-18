import {shade} from '../mesh.js'
import {fascia} from './roofs.js'
import {upperFloors} from './architecture-towerlines.js'
import {hallRoof} from './architecture-podium.js'
import {rooftop} from './architecture-rooftop.js'
import {hallLayout} from './architecture-hall-plan.js'
import {retailLevels} from './architecture-hall-mass.js'
import {hallDeck} from './architecture-hall-deck.js'
import {field,line} from './architecture-shop-parts.js'
import {finishedFace,ribbed} from './architecture-joinery-finish.js'

const zinc=0x888d8e,light=0xb9bfbe,deep=0x55585a
function foot(b,e,base){
  const n=Math.ceil(e.w/8)
  let y=base
  for(let i=0;i<=n;i++)y=Math.min(y,b.ground(e.x+(e.u-e.x)*i/n,e.z+(e.v-e.z)*i/n))
  return y-.593
}

function folded(b,e,low,top,colour,salt){
  const l=-e.w*.5,r=e.w*.5
  if(b.level||e.w<1.08||top<=low+.269){
    field(b,l,r,low,top,0,colour,'plaster')
    return
  }
  const n=Math.ceil(e.w/6.76),h=Math.ceil((top-low)/6.8)
  for(let i=0;i<n;i++){
    const a=l+e.w*i/n,c=l+e.w*(i+1)/n
    for(let j=0;j<h;j++){
      const y=low+(top-low)*j/h
      finishedFace(b,a,c,y,low+(top-low)*(j+1)/h,0,colour,ribbed,salt+i,(a+c)*.5,y)
    }
    line(b,a+.019,(low+top)*.5,.013,.048,top-low,shade(colour,.793))
  }
}

function service(b,m,e,lo,top,i){
  const w=e.w
  const close=m.id===3824531&&i>=15&&i<=22
  const metal=close?0x5c6165:(i%7===5?0xb3b1a8:0xbec1bd)
  const base=Math.min(b.ground(e.cx,e.cz)+1.03,top-.461)
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    field(b,-w*.5,w*.5,lo,base,.003,close?0x333437:0x878782,'plaster',.43)
    folded(b,e,base,top,metal,i)
    b.box(0,top-.012,.06,w+.042,.117,.237,shade(metal,.791))
    if(close){
      // Rounded lease frontage under the sheet metal parapet.
      const head=base+2.54
      const colour=i>=20?0xe4bb11:0x8d8f91
      field(b,-w*.5,w*.5,head,top,.011,colour)
      b.box(0,head,.629,w+.177,.185,1.57,0xb9b9b5)
      if(head<top-.21)for(let j=-1;j<=1;j++){
        b.box(j*w*.3,(top+head)*.5,.084,.063,top-head-.103,.173,0xaeb3b5)
      }
      return
    }
    if(w<11||b.level===2)return
    const n=Math.ceil(w/9.51)
    for(let k=0;k<n;k++){
      const x=w*((k+.5)/n-.5)
      b.box(x,top-.513,.129,.177,.122,.328,zinc)
      const at=e.cx+x*e.nz+.211*e.nx,zt=e.cz-x*e.nx+.211*e.nz
      const floor=b.ground(at,zt)-.131
      b.box(x,(top+floor)*.5,.071,.117,top-floor,.168,shade(metal,.793))
      if(!b.level)for(let y=floor+.792;y<top-.052;y+=2.171)b.box(x,y,.128,.151,.028,.074,deep)
    }
  })
}

function soffit(b,e,q,y){
  const a=[e.x,y,e.z],c=[e.u,y,e.v],d=[q.u,y,q.v],f=[q.x,y,q.z]
  if(Math.hypot(e.u-q.u,e.v-q.v)>.016)b.face('paint',deep,c,a,d)
  if(Math.hypot(e.x-q.x,e.z-q.z)>.016)b.face('paint',deep,d,a,f)
}

export function hallShell(b,m,low,p,colour){
  const {walls,outer,fronts,site}=hallLayout(b,m,p)
  const r=retailLevels(m.r)
  const path=outer.map(e=>[e.x,e.z])
  const wall=r[3]*.1,head=low+wall
  const skin=hallRoof(b,m,path,[],outer,head,low+r[4]*.1,r[8],colour)
  const layers=upperFloors(m.s,p,wall,r[10]||[])
  for(const [i,e]of outer.entries()){
    const q=walls[i]
    const row=fronts.get(i)
    const lo=foot(b,q,low)
    if(m.id===3674354&&i>=1&&i<=3){
      hallDeck(b,p,i,e,q,head)
      continue
    }
    if(row){
      // The detailed board, glass and retail interior belong to the
      // smaller tile containing each shop. Seal the common shell here.
      b.at(q.cx,0,q.cz,q.yaw,()=>{
        const top=Math.max(head,...row.map(u=>u.top-.043))
        field(b,-q.w*.5,q.w*.5,lo,top,-.007,zinc,'plaster')
      })
    }else{
      service(b,m,q,lo,Math.max(head,site.tops[i]||head),i)
    }
    if(q!==e)soffit(b,e,q,head)
    if(r[8])fascia(b,e,head,skin,light,zinc,false)
  }
  for(const layer of layers){
    for(const e of layer.walls)b.at(e.cx,0,e.cz,e.yaw,()=>folded(b,e,low+layer.start-.039,low+layer.h,light,p.salt))
    hallRoof(b,m,layer.ring,[],layer.walls,low+layer.h,low+layer.h,0,colour,layer.h)
  }
  rooftop(b,m,outer,path,[],skin,layers,low,p)
}
