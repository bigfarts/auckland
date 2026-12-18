// The CMJ upper and lower forks can be seen at the same time. They need
// independent crossheads, grades, sight lines and exit numbers. Measured
// spans on BA32 1000 3801/02. Legends follow KartaView 335873145, 151,
// 155. Leave the variable boards blank. The old second Port lane was
// hatched out by the time of the 2024–25 aerial survey.
const lower=4282870,upper=154101740
const spans=[
  [lower,9,-8.09,15.13,[['4C',-.074,4.48],['port',4.934,5.414]]],
  [upper,9,-7.82,8.79,[['4A',-.189,4.68],['4B',4.398,4.382]]],
  [lower,72,-8.21,15.504,[]]
]
const grey=0x7f8988,bright=0xb8c1c0,metal=0x929999
const white=0xfaf9ec,green=0x006842
const beam=7.53
const heading=p=>Math.atan2(p.nz,-p.nx)

function post(b,x,y,ladder){
  const pipe=(a,c,w,col,r=w)=>b.pipe([x,a,0],[x,c,0],w,col,'metal',r,b.level?6:12)
  const top=beam+.928
  b.box(x,y-.13,0,1.178,.866,1.12,0x999684,'pierFace')
  pipe(y+.195,top,.259,grey,.218)
  pipe(y+.274,y+1.22,.289,metal)
  pipe(top,top+.086,.23,bright)
  if(b.level===2)return
  b.box(x,y+.346,0,.78,.089,.78,0x696d69,'metal')
  b.box(x,beam,0,.65,1.886,1.347,grey,'metal')
  for(const k of [y+1.21,y+2.44,beam-.99,beam+.971])pipe(k,k+.037,.281,bright)
  if(b.level)return
  for(const u of [-.31,.31])for(const v of [-.31,.31])
    b.pipe([x+u,y+.39,v],[x+u,y+.502,v],.043,0x635e57,'metal',.039,6)
  if(!ladder)return
  for(const z of [-.231,.231])b.box(x+.631,(y+top+1.657)*.5,z,.056,top-y-1.211,.057,metal,'metal')
  for(let k=top;k>y+1.391;k-=.327)b.pipe([x+.635,k,-.231],[x+.635,k,.231],.021,metal,'metal',.021,6)
  for(let k=top;k>y+2;k-=1.961)b.box(x+.379,k,0,.531,.048,.517,0x78807e,'metal')
}

function truss(b,l,r){
  const span=r-l,c=(l+r)*.5
  if(b.level===2){
    b.box(c,beam,0,span,.64,1.13,metal)
    return
  }
  const n=Math.ceil(span/1.579),pitch=span/n,h=.689
  for(const z of [-.623,.623]){
    for(const d of [-h,h])b.box(c,beam+d,z,span,.103,.107,metal,'metal')
    for(let i=0;i<n;i++){
      const x=l+i*pitch,dh=i%2?h:-h
      b.line(x,beam-dh,z,x+pitch,beam+dh,z,.081,.086,bright,'metal')
      if(!(i%2))b.box(x,beam,z,.08,1.472,.078,grey,'metal')
    }
  }
  b.box(c,beam-.788,0,span,.097,1.38,grey,'metal')
  if(b.level)return
  for(let i=0;i<n;i++){
    const x=l+i*pitch
    b.box(x,beam+h,0,.09,.119,1.315,grey,'metal')
    const d=i%2?.626:-.626
    b.line(x,beam+h,d,x+pitch,beam+h,-d,.069,.073,metal,'metal')
  }
}

function display(b,x,w){
  // Unlit lane control matrix, small projecting weather hood and mounts.
  const y=5.993
  b.box(x,y,.222,w,1.017,.139,0x3f4345,'metal')
  b.box(x,y,.429,.961,.917,.401,0x25282c,'metal')
  b.box(x,y,.635,.884,.844,.031,0x191d20,'paint')
  if(b.level)return
  for(const d of [-.343,.343]){
    b.box(x+d,y+.331,.187,.078,1.322,.37,0x67706e,'metal')
    for(const h of [-.281,.281]){
      b.pipe([x+d,y+h,.592],[x+d,y+h,.697],.073,0x393c3f,'metal',.071,10)
      b.pipe([x+d,y+h,.691],[x+d,y+h,.698],.054,0x272c2b,'paint',.051,10)
    }
  }
  b.box(x,y+.422,.72,1.038,.055,.365,0x373937,'metal')
  for(let k=-3;k<=3;k++)b.box(x,y+k*.101,.657,.406,.04,.018,0x2e3635)
}
function panel(b,[code,x,w]){
  const h=2.17,y=6.583+h*.5
  b.box(x,y,.777,w,h,.101,grey,'metal')
  b.label(code,x,y,.833,w,h,white,green,'fork')
  if(code!=='port'){
    const sign=code==='4B'?1:-1,u=x+sign*(w-2.223)*.5
    b.box(u,y+h*.5+.361,.777,2.223,.719,.099,grey,'metal')
    b.label('EXIT '+code,u,y+h*.5+.361,.831,2.223,.714,white,green,'plate')
  }
  if(b.level===2)return
  for(const dx of [-.38,-.134,.134,.38])b.box(x+w*dx,y,.672,.078,h-.128,.119,metal,'metal')
  for(let i=-2;i<=2;i++)b.box(x,y+i*.442,.709,w-.09,.053,.041,bright,'metal')
}

function frame(b,p,l,r,boards){
  const foot=x=>b.ground(p.x-x*p.nx,p.z-x*p.nz)-p.y-.052
  b.at(p.x,p.y+.052,p.z,heading(p),()=>{
    post(b,l,foot(l),false)
    post(b,r,foot(r),true)
    truss(b,l,r)
    for(const q of boards)panel(b,q)
    const lights=!boards.length?[.048,5.93,9.61]:boards[0][0]==='4C'?[0,3.936,7.593]:[0,4.213]
    for(const x of lights)display(b,x,3.66)
  })
}

function marker(b,p){
  const d=p.right-.122
  const x=p.x-p.nx*d,z=p.z-p.nz*d,y=p.y-p.bank*d+.052
  b.at(x,y,z,heading(p),()=>{
    b.pipe([0,.47,0],[0,4.099,0],.073,0xcfcfbe,'metal',.062,b.level?6:12)
    b.box(0,3.341,.089,1.265,2.075,.088,metal,'metal')
    b.label('nose',0,3.341,.139,1.252,2.067,white,green,'fork')
    for(const h of [2.718,3.861])b.box(0,h,.008,1.186,.065,.099,bright,'metal')
  })
}

export function forkSigns(b){
  if(Math.abs(b.cx-484)>b.size*.5+111||Math.abs(b.cz-459)>b.size*.5+96)return
  const fw=b.region.motorways
  if(!fw)return
  for(const [id,i,l,r,panels] of spans){
    const route=fw.routes.get(id)
    if(!route||route.count<=i)continue
    const p=fw.station(route.first+i)
    if(b.covers(p.x,p.z))frame(b,p,l,r,panels)
  }
  const route=fw.routes.get(lower)
  if(route?.count>53){
    const p=fw.station(route.first+53)
    if(b.covers(p.x,p.z))marker(b,p)
  }
}
