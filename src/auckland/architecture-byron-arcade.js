import {byron,byronOffice,byronBeds,forecourt} from './architecture-byron-plan.js'
import {elevationUV} from './architecture-elevation.js'

const wood=0xa16c4d,oak=0xb98960,steel=0x60625e

// Travertine surround and a pair of automatic leaves inside two fixed
// lights. A narrow double rail, with the fixed leaves behind the sliders.
export function byronLobby(w,l,r,top){
  const a=l+1.841,c=r-1.841,x=(a+c)*.5,h=22.359,s=19.427
  const wide=(c-a)*.25,left=x-wide,right=x+wide
  const entry=(u,v,b,y,z)=>{
    const tex=elevationUV(16,124,1,4)
    w.b.face('urbanGlass',0x454744,w.pos(u,b,z),w.pos(v,b,z),w.pos(v,y,z),w.pos(u,y,z),
      tex,[.79,.79,.96,.96])
    w.fill(u,v,b,b+.047,z+.016,steel)
    w.fill(u,v,y-.118,y,z+.017,0x303334)
    if(w.b.level===2)return
    for(const p of [u,v])w.fill(p-.028,p+.028,b,y,z+.018,steel)
    w.band(left-.022,right+.022,b,b+.059,z+.085,z+.018,steel)
    for(const p of [left,right,x])w.fill(p-.009,p+.009,b,y-.116,z+.074,0x969990)
    w.band(left-.113,right+.113,y-.157,y-.022,z+.177,z+.022,0x3c4141)
    w.band(x-.131,x+.131,y-.189,y-.129,z+.215,z+.175,0x2e3334)
  }
  for(const [u,v] of [[l,a],[c,r]])w.fill(u,v,15.1,top)
  w.window(a,c,15.1,h,{sill:s,top,depth:.148,door:true,insert:w.far?undefined:entry})
  if(w.far)return
  // Individual slab joints stop at the reveals. Leave the header
  // unlettered. The recorded tenant is not evidence for today's sign.
  const cap=h+2.226,tone=0xd8cec4
  w.band(l,r,h,cap,.092,-.002,tone)
  for(const [u,v] of [[l,a],[c,r]])w.band(u,v,s,h,.092,-.001,tone)
  if(w.b.level===2)return
  const stones=[0xdacec2,0xd2c8bc,0xe0d9d1,0xd4c8bf,0xdad0c6]
  function stone(u,v,y,t,j){
    w.fill(u+.004,v-.004,y+.005,t-.004,.097,stones[j%stones.length],'plaster')
    if(!w.close)return
    w.fill(u+.003,v-.003,t-.004,t+.003,.098,0xb0a59a)
    for(let i=0;i<3;i++){
      const b=y+(t-y)*(.191+.282*i+.097*Math.sin(i*3.13+j*7))
      w.fill(u+.004,v-.004,b,b+.009,.099,stones[(j+2+i)%stones.length])
    }
  }
  for(let i=0;i<8;i++)for(const [u,v,j] of [[l,a,0],[c,r,2]]){
    stone(u,v,s+(h-s)*i/8,s+(h-s)*(i+1)/8,i+j)
  }
  for(let j=0;j<6;j++)for(let i=0;i<5;i++){
    stone(l+(r-l)*i/5,l+(r-l)*(i+1)/5,h+(cap-h)*j/6,h+(cap-h)*(j+1)/6,i+3*j)
  }
}

export function byronPlants(b,pot){
  const [x,z,a]=byron.axis
  if(Math.abs(b.cx-x)>b.size*.5+32||Math.abs(b.cz-z)>b.size*.5+16)return
  if(!b.region.at(x,z)?.b?.some(byronOffice))return
  for(const [k,[u,v,w,d,soil]] of byronBeds.entries()){
    const n=Math.max(1,Math.round(w/.737)),m=Math.max(1,Math.round(d/.686))
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const t=i*7+j*4+3*k,fern=t%4===3
      const dx=(i+.5)/n-.5,dz=(j+.5)/m-.5
      const h=(k===0?.862:k===2?.598:.518)+.111*Math.sin(2.421*t)
      const p=byron.point(u+dx*w+.067*Math.sin(4*t),v+dz*d+.068*Math.sin(7*t))
      const hue=[.96+.089*Math.cos(t),1.049,.855+.072*Math.sin(t)]
      pot(b,p,soil+.019,fern?'astelia':'hebe',h,w/n*.674,hue,-a,d/m*.664)
    }
  }
}

export function byronArcade(b,f){
  const point=(u,y,v)=>{
    const [x,z]=byron.point(u,v)
    return [x,y,z]
  }
  const lane=[-.693,12.215,16.51,40.639],kerb=0x888580
  for(let i=0;i<2;i++){
    const [a,h]=forecourt[i],[c,y]=forecourt[i+1]
    for(let j=0;j<3;j++){
      const l=lane[j],r=lane[j+1],dark=j===1
      const path=[[l,y,c],[r,y,c],[r,h,a],[l,h,a]]
      const uv=path.flatMap(([x,,z])=>dark?[z*2.06,-x*2.06]:[x*2.06,z*2.06])
      b.face('archBlock',dark?0x999592:0xbab6ae,...path.map(p=>point(...p)),uv)
    }
    for(const x of [lane[0],lane[3]])f.face(kerb,[x,18.48,a],[x,h,a],[x,y,c],[x,18.48,c])
  }
  const [z,h]=forecourt[2]
  f.face(kerb,[lane[0],18.48,z],[lane[3],18.48,z],[lane[3],h,z],[lane[0],h,z])

  for(const [k,[u,v,w,d,soil]] of byronBeds.entries()){
    const divider=k===2
    const panel=divider?0xdbd9d1:wood
    b.hit(...byron.point(u,v),w,d,-byron.axis[2])
    f.box(u,19.365,v,w,soil-19.365,d,panel,0x48372c)
    if(f.coarse)continue
    if(divider){
      const x=u+w*.5-.047,y=20.633,back=v-d*.5,end=v+d*.5
      f.box(x,y,end-d*.5,.094,.081,d,oak)
      for(let i=0;i<5;i++)f.box(x,19.429,back+.051+(d-.102)*i/4,.089,y-19.429,.098,wood)
      b.face('screenGlass',0xb0b8b6,point(x,19.913,back),point(x,19.913,end),
        point(x,y,end),point(x,y,back))
    }else if(b.level===0){
      for(let i=0;i<4;i++)f.box(u,soil-.119*(i+1),v,w+.008,.108,d+.008,
        [0x996347,0xa47052,0x975f43,0xa26a46][(k+i)%4])
    }
    if(b.level===0)for(const sign of [-1,1]){
      f.box(u,soil,v+sign*(d-.071)*.5,w,.035,.071,divider?panel:oak)
      f.box(u+sign*(w-.07)*.5,soil,v,.07,.035,d-.142,divider?panel:oak)
    }
  }
}
