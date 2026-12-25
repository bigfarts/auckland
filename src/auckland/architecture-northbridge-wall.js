// The street side alternates white panel pairs and sliding glass behind
// red-brown louvres. The lift cores on the other side have full-height
// translucent glazing. Reference photographs and limits in northbridge.md.
import {facade,apartmentUV} from './architecture-survey-wall.js'

const pale=0xd8d8d3,black=0x33373c,iron=0x272a2d,glass=0x9ab5be,red=0x86483c
const lit=0x363f44
export const storeys=[24.77,27.777,30.817,33.846,36.908,39.455]
export function wall(b,coords,A,B,body=pale){
  const [x,z]=coords.point(A),[u,v]=coords.point(B),width=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w:width,nx:(z-v)/width,nz:(u-x)/width},
    {body,material:body===pale?'plaster':'paint',frame:iron,trim:iron,base:24.77,kind:3})
}
function glassDoor(w,l,r,y,h,sill,head,seed,depth,count){
  if(w.far){
    w.fill(l,r,y,sill)
    w.fill(l,r,sill,head,0,lit,'paint')
    w.fill(l,r,head,h)
    return
  }
  w.window(l,r,y,head,{sill,top:h,depth,insert(a,d,g,t,z){
    const uv=apartmentUV(seed,d-a,t-g,count)
    w.b.face('urbanGlass',lit,w.pos(a,g,z),w.pos(d,g,z),w.pos(d,t,z),w.pos(a,t,z),
      uv,[.656,.656,.917,.917])
    if(w.b.level===2)return
    for(let i=0;i<=count;i++){
      const x=a+(d-a)*i/count
      w.fill(Math.max(a,x-.031),Math.min(x+.031,d),g,t,z+.034,iron,'paint')
    }
    for(const v of [g,t-.056])w.fill(a,d,v,v+.056,z+.037,iron,'paint')
    if(depth<.41&&t-g>1.28)w.fill(a,d,t-.419,t-.365,z+.034,iron,'paint')
  }})
}
function screen(w,a,d,y,h){
  w.fill(a,d,y,h,.078,red,'paint')
  if(w.far)return
  for(const x of [a,d-.063])w.fill(x,x+.063,y,h,.15,0x643431,'paint')
  const n=w.close?21:11
  for(let i=0;i<n;i++){
    const g=y+(h-y)*(i+.43)/n
    w.fill(a+.063,d-.063,g,g+.043,.102,0x562f2c,'paint')
  }
}

function deck(w,a,d,y,h,seed,shutter,white){
  const step=Math.min(.156,(d-a)*.13)
  w.fill(a,a+step,y,h)
  w.fill(d-step,d,y,h)
  const low=y+.145
  glassDoor(w,a+step,d-step,y,h,low,h-.171,seed,1.513,Math.ceil((d-a)/1.35))
  const box=white?pale:black
  w.band(a,d,y-.112,y+.087,.123,-.066,box,false,!w.far)
  if(!w.far){
    w.fill(a,d,low,low+1.03,.038,glass,'screenGlass')
    const n=Math.ceil((d-a)/1.527)
    for(let i=0;i<=n;i++){
      const x=a+(d-a)*i/n
      w.fill(x-.026,x+.026,y+.012,low+1.026,.069,iron,'paint')
    }
    w.fill(a,d,y+.068,low+.033,.072,iron,'paint')
  }
  w.band(a,d,low+1.022,low+1.06,.089,.015,iron,false,w.close)
  if(shutter){
    const width=Math.min(1.29,(d-a)*.29)
    const l=shutter<0?a+.17:d-.17-width
    screen(w,l,l+width,y+.164,h-.132)
  }
}

function paired(w,l,r,y,h,seed,n,slot){
  const span=(r-l)/n
  for(let i=0;i<n;i++){
    const a=l+span*i,d=a+span,x=(a+d)/2
    const half=Math.min(slot?.372:.832,span*.31)
    w.fill(a,x-half,y,h)
    w.fill(x+half,d,y,h)
    const sill=y+(slot?.283:.802),head=h-(slot?.44:.714)
    glassDoor(w,x-half,x+half,y,h,sill,head,seed+i*53,.102,slot?1:2)
    if(!w.far&&i)w.fill(a-.012,a+.012,y,h,.017,0x979793,'paint')
  }
}

// Coordinate markers are measured along the directed elevation. Each
// run is [end, type, side of louvre]. The entrance remains at grade
// when a balcony projects over it higher up.
export function row(b,coords,A,B,level,runs,seed,options={}){
  const {lo=false,top=lo?33.276:39.455}=options
  const last=lo?2:4,y=storeys[level],h=level===last?top:Math.min(top,storeys[level+1])
  const body=!lo&&(level===last||!level)?black:pale
  const w=wall(b,coords,A,B,body)
  let l=0
  for(const [i,[stop,type,side=0]] of runs.entries()){
    const d=i===runs.length-1?w.e.w:stop
    const form=!level&&type==='entry'?'door':type==='entry'?'deck':type
    const key=seed+level*113+i*73
    if(!level)w.fill(l,d,20.4,y)
    if(form==='door'){
      const m=(l+d)/2,W=Math.min(1.11,(d-l)*.39)
      w.fill(l,m-W,y,h)
      w.fill(m+W,d,y,h)
      w.window(m-W,m+W,y,h-.365,{sill:y+.078,top:h,lights:2,seed:key,room:true,door:true})
    }else if(form==='deck'&&(level||lo)){
      const position=side===2?level%2?1:-1:side===-2?level%2?-1:1:side
      deck(w,l,d,y,h,key,level===last&&!lo?0:position,level!==1||lo)
    }else if(form==='pane'||form==='deck'){
      w.fill(l,l+.17,y,h)
      w.fill(d-.17,d,y,h)
      glassDoor(w,l+.17,d-.17,y,h,y+.146,h-.283,key,.184,Math.ceil((d-l)/1.38))
    }else if(form==='plain')w.fill(l,d,y,h)
    else paired(w,l,d,y,h,key,form==='pair'||form==='slots'?2:1,form==='slots'||form==='slot')
    l=d
  }
}

export function core(b,u,reverse,soffit){
  const [l,r,t,d,h]=u.lift,axis=u.coords
  const cap=h-1.018
  const pts=reverse?[[l,t],[l,d],[r,d],[r,t]]:[[r,t],[l,t],[l,d],[r,d]]
  // Close the rear strip between the adjacent metal roof and the
  // service parapet. It is visible from the taller neighbouring wing.
  const back=wall(b,axis,pts[3],pts[0])
  back.fill(0,back.e.w,cap-1.68,cap)
  for(let i=0;i<3;i++){
    const w=wall(b,axis,pts[i],pts[i+1])
    const width=w.e.w,side=i!==1
    const margin=side?.206:1.146
    const base=reverse?soffit:20.4
    const y=reverse?base:u.base+.174
    w.fill(0,width,base,y)
    w.fill(0,margin,y,cap)
    w.fill(width-margin,width,y,cap)
    w.fill(margin,width-margin,y,cap,0,0x719499,'paint')
    if(w.far)continue
    // Diffuse backing behind the aqua screen prevents room interiors
    // showing on the lift shaft. Dark reveals hold the frame depth.
    w.fill(margin,width-margin,y,cap,.025,0x8bb8bf,'screenGlass')
    const count=side?3:6
    for(let j=0;j<=count;j++){
      const x=margin+(width-2*margin)*j/count
      w.fill(x-.034,x+.034,y,cap,.057,0x515e62,'paint')
    }
    for(let j=1;j<=u.levels;j++){
      const k=j*3.021+u.base
      w.fill(margin,width-margin,k-.082,k+.074,.049,0x7c979a,'paint')
    }
  }
}
