// Domus, Rose Road. Precast frame and deep glazing, with a recessed
// residential storey and two separate street-level entrances.
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {frame} from './architecture-frame.js'
import {facade,apartmentUV} from './architecture-survey-wall.js'
import {domusAxes,domusPlan,domusPoint,domusDeck,domusUpper,domusStreet,domusPost,domusLouvre} from './architecture-domus-plan.js'
import {domusRoof} from './architecture-domus-roof.js'

const stone=0xd0ccc4,panel=0xc9c6c0,iron=0x242325,charcoal=0x353638
const first=59.197,terrace=71.413

function facadeAt(b,A,B,body=stone,material='plaster'){
  const [x,z]=domusPoint(...A),[u,v]=domusPoint(...B)
  const w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w,nx:(z-v)/w,nz:(u-x)/w},
    {body,material,frame:iron,trim:iron,base:55.55,kind:3,salt:486})
}

// Three full-height sliding lights share a room. A partly opened bay
// shows a thin clear guard across one light, not a solid parapet.
function suite(w,l,r,floor,top,seed,lights=3,balcony=false,high=false){
  const sill=floor+(high?1.73:.146),head=top-(high?.683:.216)
  if(w.far){
    w.fill(l,r,floor,sill)
    w.fill(l,r,sill,head,0,0x394044,'paint')
    w.fill(l,r,head,top)
    return
  }
  w.window(l,r,floor,head,{sill,top,depth:balcony?.273:.193,insert(a,d,y,h,z){
    const uv=apartmentUV(seed,d-a,h-y,lights)
    w.b.face('urbanGlass',0x30373b,w.pos(a,y,z),w.pos(d,y,z),w.pos(d,h,z),w.pos(a,h,z),
      uv,[.71,.71,.905,.905])
    const J=w.b.level===2?.068:.051
    for(let j=0;j<=lights;j++){
      const x=a+(d-a)*j/lights
      w.fill(Math.max(a,x-J),Math.min(d,x+J),y,h,z+.046,iron,'paint')
      if(w.close&&j&&j<lights)w.fill(x+J-.014,x+J,y,h,z+.048,0x626160,'paint')
    }
    for(const e of [y,h-.086])w.fill(a,d,e,e+.086,z+.048,iron,'paint')
    if(balcony){
      const m=a+(d-a)/lights
      w.fill(a,m,y+.036,y+1.052,-.081,0xbecdcf,'screenGlass')
      w.fill(a,m,y+1.052,y+1.071,-.073,0x9d9c99,'paint')
      w.fill(m+.079,m+.121,y,h,z+.075,iron,'paint')
    }else if(high){
      // A blank metal infill between the two narrow side lights.
      const dx=(d-a)/3
      w.fill(a+dx,d-dx,y+.074,h-.074,z+.027,0x77716c,'paint')
    }
  }})
}

function apartments(w,floor,bays,seed,front=false){
  const y=first+3*floor,h=floor===3?terrace:y+3
  let cursor=0
  for(let i=0;i<bays.length-1;i++){
    const pier=front?domusPost:.185
    const l=bays[i]+pier,r=bays[i+1]-pier
    w.fill(cursor,l,y,h)
    if(front&&i===domusLouvre){
      w.fill(l,r,y,h,0,iron,'paint')
      const n=w.far?4:w.close?10:8
      for(let j=0;j<n;j++){
        const t=y+(h-y)*(j+.29)/n
        w.band(l,r,t,t+.102,.192,-.02,0x414041,false,w.close)
      }
      if(!w.far)w.fill((l+r)*.5-.051,(l+r)*.5+.051,y,h,.087,iron,'paint')
    }else{
      const recessed=front&&((i===1||i===2)&&floor===0||i===3&&floor===2||i===7&&floor===3)
      suite(w,l,r,y,h,seed+floor*59+i*113,3,recessed)
    }
    cursor=r
  }
  w.fill(cursor,w.e.w,y,h)
}

function sides(b){
  for(const [i,A] of domusDeck.entries()){
    if(i===domusDeck.length-1)continue
    const B=domusDeck[i+1],w=facadeAt(b,A,B,panel)
    const width=w.e.w
    if(i<13)w.fill(0,width,52.7,first)
    else if(i===13){
      facadeAt(b,A,[A[0],.4]).fill(0,A[1]-.4,52.7,first)
      facadeAt(b,[A[0],.4],[36.06,.4]).fill(0,A[0]-36.06,52.7,first)
    }
    if(i===0||i===2||i===10||i===14){
      const narrow=i===14
      for(let j=0;j<4;j++){
        const y=first+3*j,h=j===3?terrace:y+3
        // In the southeast view these slots occur close to
        // the glazed return of the rear wing. The signed wall is blind.
        const l=i===0?2.42:i===10?4.47:narrow?.12:2.13
        const r=narrow?width-.13:i===10?7.22:Math.min(l+4.27,width-.44)
        w.fill(0,l,y,h)
        suite(w,l,r,y,h,83*i+j*143,narrow?1:3,false,!narrow)
        w.fill(r,width,y,h)
      }
    }else if([1,5,9,11].includes(i)){
      const n=Math.max(1,Math.round(width/3.96))
      const bays=Array.from({length:n+1},(_,j)=>width*j/n)
      for(let j=0;j<4;j++)apartments(w,j,bays,47*i)
    }else w.fill(0,width,first,terrace)
    if(!w.far&&(i===0||i===12)){
      for(let j=.23;j<width;j+=w.close?.418:.836){
        if(i===0&&j>2.37&&j<6.77)continue
        w.fill(j,j+.011,first,terrace,.007,0x8b8984,'paint')
      }
    }
  }
  const front=facadeAt(b,[35.96,0],[0,0])
  for(let j=0;j<4;j++)apartments(front,j,domusStreet,64,true)
  if(b.level<2){
    const [X,Z]=domusPoint(36.539,4.56)
    b.at(X,0,Z,Math.PI*.5-domusAxes[2],()=>{
      b.label('D O M U S',0,70.49,0,3.37,.548,iron,null,'shopfront')
      b.label('8',1.29,69.54,0,.66,1.07,iron,null,'shopfront')
    })
  }
}

function penthouses(b){
  for(const [i,A] of domusUpper.entries()){
    const w=facadeAt(b,A,domusUpper[(i+1)%domusUpper.length],charcoal,'paint')
    const width=w.e.w,n=Math.max(1,Math.round(width/5.73))
    for(let k=0;k<n;k++){
      const a=k*width/n,d=(k+1)*width/n
      if(width<=2||i===5){
        w.fill(a,d,terrace,73.986)
        continue
      }
      w.fill(a,a+.17,terrace,73.986)
      suite(w,a+.17,d-.17,terrace,73.986,i*89+k*107,Math.ceil((d-a)/1.42))
      w.fill(d-.17,d,terrace,73.986)
    }
  }
  const T=domusDeck.map(([u,v])=>[u,terrace,v])
  const index=ShapeUtils.triangulateShape(domusDeck.map(([u,v])=>new Vector2(u,v)),[])
  const f=frame(b,domusAxes,0)
  for(const [a,c,d] of index)f.face(0x999692,T[a],T[d],T[c])
}

function podium(b){
  const f=frame(b,domusAxes,0)
  const glass=(r,l,base,seed)=>{
    const w=facadeAt(b,[r,.4],[l,.4],panel)
    const N=Math.round((r-l)/4.98),span=(r-l)/N
    for(let k=0;k<N;k++){
      const a=k*span,d=a+span,sill=base-.087*k
      w.fill(a,a+.133,52.7,first)
      w.window(a+.133,d-.133,52.7,58.45,{sill,top:first,
        depth:.179,lights:4,meeting:.832,seed:seed+73*k})
      w.fill(d-.133,d,52.7,first)
    }
  }
  glass(13.01,0,55.761,391)
  glass(30.46,17.77,55.948,46)
  const entry=facadeAt(b,[17.77,1.43],[13.01,1.43])
  entry.window(0,4.76,52.7,58.36,{door:true,sill:55.651,top:first,lights:4,seed:194})
  for(const u of [13.01,17.77]){
    const a=[u,.4],c=[u,1.43]
    facadeAt(b,...(u===13.01?[c,a]:[a,c])).fill(0,1.03,52.7,first)
  }
  f.box(15.39,55.405,1.059,4.76,.244,1.288,0x878685,0xaaa9a4)
  // The shelter stops short of the vehicle opening. The opening itself
  // has a low soffit with an exposed side cheek and the rear shutter.
  f.box(15.174,58.428,-.475,30.598,.783,1.857,iron,0x4d5051,true)
  // Continue the soffit to the recessed entry. The upper rooms project
  // over the landing even where the line of shop glass turns inward.
  f.box(15.39,58.431,.959,4.77,.748,1.023,charcoal,iron,true)
  const light=0xbfb9af,grey=0x555655
  f.box(33.21,58.75,2.891,5.81,.448,5.874,light,panel,true)
  const ramp=facadeAt(b,[36.06,5.81],[30.46,5.81],light)
  ramp.fill(0,5.6,52.7,first,0,grey,'paint')
  for(const u of [30.46,36.06]){
    const a=[u,.4],c=[u,5.81]
    const w=facadeAt(b,...(u===30.46?[c,a]:[a,c]),light)
    w.fill(0,5.41,52.7,first)
  }
  // Use the sloping concrete surface of domusCourt throughout. A
  // horizontal slab here cuts into grade at the street end of the ramp.
  if(f.far)return
  for(const u of [30.715,35.83]){
    f.line([u,55.7,1.08],[u,56.73,1.08],.109,0xe4ac39)
    b.hit(...domusPoint(u,1.08),.121,.121)
  }
  if(f.coarse)return
  for(let y=55.83;y<58.62;y+=.153)ramp.fill(.21,5.42,y,y+.024,.033,0x727371,'paint')
  for(const v of [1.39,3.91]){
    f.box(33.26,58.654,v,3.48,.1,.076,grey,0xe2dbbb,true)
    f.face(0xfaf0ce,[31.6,58.647,v-.03],[34.92,58.647,v-.03],
      [34.92,58.647,v+.03],[31.6,58.647,v+.03],20)
  }
  for(let u=1.25;u<30.4;u+=2.927)f.box(u,58.402,-.396,.121,.036,.137,0x9d9581,light,true)
}

export function domusApartments(b,r){
  if(!domusPlan(r))return false
  sides(b)
  podium(b)
  penthouses(b)
  domusRoof(frame(b,domusAxes,0))
  return true
}
