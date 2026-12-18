// NZTA reports 30 suspended jet fans southbound and 32 northbound,
// and 16 passages joining the two bores. The exact chainages and the
// hardware dimensions are estimates. Register the northbound doors at
// the perpendicular projection of each southbound opening onto its bore.
const southbound=114361176
export const waterviewBore=id=>id===southbound||id===769746816
export const signalOffset=248,signalPitch=450
export const linerBand=(id,side)=>side>0?96:id===southbound?64:80
const reverse=[111.55,263.18,415.67,567.58,719.02,869.63,1020.09,1171,
  1321.41,1471.72,1621.94,1771.46,1921.44,2072.41,2224.87,2378.17]

// The fittings share the liner batch. UV.y 30 is metal, 31–37 are
// front-face prints, luminous displays and recessed diffusers.
const liner='tunnelLiner'
function face(b,mode,col,a,c,d,e){
  const y=mode+.5
  b.face(liner,col,a,c,d,e,[-.5,y-.5,.5,y-.5,.5,y+.5,-.5,y+.5])
}

function jets(b){
  const detail=!b.level
  const sides=detail?20:b.level===1?12:8
  const y=5.068
  for(const r of [-3.063,3.063]){
    const tube=(a,c,w,t,col,close=false)=>b.pipe([r,y,a],[r,y,c],w,col,liner,t,sides,close)
    tube(-1.817,1.817,.409,.409,0x53565a)
    if(b.level===2)continue
    tube(-.509,.509,.425,.425,0x474a49)
    for(const k of [-1,1]){
      const z=k*1.812
      tube(z,k*1.965,.41,.456,0x898887)
      tube(k*1.959,k*1.995,.459,.459,0x474849)
      tube(k*1.944,k*1.986,.385,.455,0x514f4e)
      tube(k*1.411,k*1.949,.383,.387,0x252625)
      tube(k*1.402,k*1.426,.396,.397,0x141515,true)
      b.box(r,y+.421,k*1.181,.601,.142,.128,0x60615e,liner)
      if(!detail)continue
      tube(k*1.131,k*1.223,.424,.424,0x373633)
      tube(k*1.413,k*1.703,.107,.071,0x6f7271,true)
      for(const side of [-1,1]){
        b.box(r+side*.405,y+.173,k*1.175,.038,.601,.085,0x4b4a47,liner)
        b.box(r,y+side*.107,k*1.84,.741,.012,.017,0x383a3b,liner)
        b.box(r+side*.107,y,k*1.855,.012,.741,.017,0x383a3b,liner)
      }
      const point=(a,d,h)=>[r+d*Math.cos(a),y+d*Math.sin(a),k*h]
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25+.137
        b.face(liner,0x4b4a48,point(a,.085,1.627),point(a+.253,.371,1.566),
          point(a+.699,.371,1.477),point(a+.293,.085,1.503))
      }
    }
  }
}

function signs(b,p){
  b.box(0,5.216,0,8.21,.121,.184,0x424341,liner)
  for(const side of [-1,1])b.box(side*4.037,5.314,0,.154,.486,.149,0x424342,liner)
  for(const r of [-p.lane,0,p.lane]){
    const y=4.836,z=-.113
    b.box(r,y,0,.863,.856,.218,0x131418,liner)
    if(!b.level){
      b.box(r,y+.39,z,.893,.059,.245,0x292928,liner)
      for(const dx of [-.309,.309])b.box(r+dx,y+.38,0,.057,.211,.242,0x47474b,liner)
    }
    // A representative display of the ordinary lane limit. The face
    // is aimed against the direction of travel on both carriageways.
    face(b,31,0xffffff,[r+.41,y-.41,z],[r-.41,y-.41,z],[r-.41,y+.41,z],[r+.41,y+.41,z])
  }
}

function passage(b,p){
  // With traffic travelling in local +Z the adjoining bore is on the
  // right. Keep the sign faces and door track inside the shoulder.
  const edge=-p.right
  const box=(x,y,z,w,h,d,col)=>b.box(edge+x,y,z,w,h,d,col,liner)
  const panel=(mode,x,y,z,w,h,col,flip=1)=>{
    const pt=(a,c)=>[edge+x,y+c*h*.5,z+a*w*.5*flip]
    face(b,mode,col,pt(1,-1),pt(-1,-1),pt(-1,1),pt(1,1))
  }
  box(.252,1.363,0,.279,2.715,1.982,0x3b3b36)
  box(.394,1.293,0,.064,2.521,1.808,0xe4b536)
  box(.339,2.684,0,.274,.217,2.42,0xa09e8f)
  panel(33,.481,2.684,0,.873,.21,0x389660)
  for(const side of [-1,1]){
    panel(32,.167,1.992,side*2.378,2.017,2.084,0x28885a,-side)
    box(.416,1.295,side*.935,.093,2.583,.091,0xa09f92)
  }
  if(b.level===2)return
  // Handle, inspection panel, access button and hood over the lamp.
  box(.441,1.851,0,.043,.393,.687,0x267650)
  box(.449,1.216,.594,.043,.668,.083,0x44423a)
  box(.485,1.237,.596,.039,.586,.049,0xa4a295)
  box(.438,1.431,-.55,.057,.306,.267,0x335fa0)
  panel(35,.466,1.851,0,.684,.384,0x1f8149)
  panel(36,.472,1.431,-.55,.262,.301,0x1e57a3)
  box(.344,2.968,0,.394,.078,2.031,0x4a524d)
  panel(34,.546,2.969,0,1.824,.048,0xc6ffd7)
  for(const side of [-1,1]){
    const z=side*3.816
    box(.202,2.161,z,.152,2.871,.104,0x3e4140)
    box(.239,1.679,z,.207,.364,.208,0x6b6862)
    if(b.level)continue
    for(const h of [1.079,2.224,3.187])box(.216,h,z,.201,.051,.159,0x85837a)
    b.line(edge+.174,3.601,z,edge+.486,4.593,z,.099,.097,0x282a29,liner)
    b.line(edge+.486,4.593,z,edge+1.071,5.245,z,.094,.097,0x282a29,liner)
  }
}

function beacon(b,p,forward){
  // The left arrow on the right-hand wall points along the route.
  const x=-p.right+.156,y=1.962,k=forward?1:-1
  b.box(x,y,0,.057,.289,1.011,0x435047,liner)
  const q=(a,v)=>[x+.032,y+.129*v,.483*k*a]
  face(b,37,0x27865d,q(1,-1),q(-1,-1),q(-1,1),q(1,1))
}

export function boreFittings(b,{route,a,b:c},at,traverse){
  const south=route.id===southbound,grade=(c.y-a.y)/(c.len-a.len)
  function station(p,build){
    const uv=b.batch(liner).u,first=uv.length
    b.at(...at(p),Math.atan2(-p.nz,p.nx),()=>build(b,p),-Math.atan(grade),Math.atan(p.bank))
    for(let i=first+1;i<uv.length;i+=2)if(uv[i]<30)uv[i]=30.5
  }
  const count=south?15:16
  traverse(a,c,150,.5*(route.length-(count-1)*150),(p,index)=>{
    if(index>=0&&index<count)station(p,jets)
  })
  traverse(a,c,signalPitch,signalOffset,p=>{
    if(p.len<route.length-104)station(p,signs)
  })
  // Between adjacent entrances add two small directional plates. Use
  // the actual interval in each bore so both point to the nearer door.
  const entry=i=>south?113+i*150:reverse[i]
  const insert=(s,build)=>{
    if(s>=a.len&&s<c.len)traverse(a,c,route.length,s,p=>station(p,build))
  }
  for(let i=0;i<16&&entry(i)<c.len;i++){
    if(i<15&&entry(i+1)<=a.len)continue
    const s=entry(i)
    insert(s,passage)
    if(i===15)break
    const third=(entry(i+1)-s)/3
    insert(s+third,(b,p)=>beacon(b,p,false))
    insert(s+2*third,(b,p)=>beacon(b,p,true))
  }
}
