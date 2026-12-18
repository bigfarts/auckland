// Lecture theatre 401-439 and its glass foyer on Symonds Street.
// https://www.ashtonmitchell.com/project/school-of-engineering-atrium-and-lecture-theatre/
// https://www.auckland.ac.nz/en/news/2026/11/02/paul-hartigan-obituary.html
// The neon on the concrete drum is suggested by an original procedural
// field of glowing outlines. No artwork image is embedded.
import {world,rectangle,walls,elevation,roof,black,steel,slate,silver,ivory} from './university-science-parts.js'

const front=30.14,v0=-78.09,v1=-47.071
const x=44.638,z=-66.668,radius=8.671,level=43.888,high=48.731
const left=1.68,right=4.188
const warm=0xe6dfcf,cement=0x8a8983,floor=0x997561,charcoal=0x283330
const bench=[[33.929,-71.36],[33.929,-61.06]]

export function theatreFloor(u,v){
  if(u<front-.193||u>54.51||v<v0||v> -53.559)return null
  return level
}
export function theatreBlocked(u,v,r){
  if(u<front-r||u>57.9+r||v<v0-r||v>v1+r)return false
  if(v>v1-.49*(u-front)+r)return false
  if(u>=54.37-r||v>=-53.704-r||v<v0+.11+r)return true
  if(u<=front+r+.067&&(v<v0+left+r+.093||v>v0+right-r-.093))return true
  if(Math.hypot(u-x,v-z)<radius+r+.105)return true
  for(const [a,b] of bench)if(Math.abs(u-a)<.273+r&&Math.abs(v-b)<1.286+r)return true
  return false
}

function neon(f,e,d){
  if(f.coarse){
    e.panel(0,e.w,45.289,47.943,.042,0xa1321c,21)
    return
  }
  const p=(u,y)=>{
    const [x,,z]=e.at(u,y,.053),[a,b]=world(x,z)
    return [a,y,b]
  }
  const y=45.212,t=48.111,j=d+e.w
  f.b.face('theatreNeon',0xb3a295,p(0,y),p(e.w,y),p(e.w,t),p(0,t),
    [d,0,j,0,j,t-y,d,t-y])
}

function drum(f){
  const sides=f.coarse?20:40
  const ring=Array.from({length:sides},(_,j)=>{
    const t=j*Math.PI*2/sides
    return [x+radius*Math.sin(t),z+radius*Math.cos(t)]
  })
  const edges=walls(f,ring)
  const end=50.296
  let d=0
  for(const [i,e] of edges.entries()){
    e.panel(0,e.w,43.115,end,0,cement,22)
    if(i>sides*.54||i===0)neon(f,e,d)
    if(!f.coarse){
      e.panel(0,.021,level,end,.019,0x56524c)
      e.panel(0,e.w,45.148,45.185,.058,0x65514e)
      if(i===7||i===8||i===1||i===2){
        e.panel(.071,e.w-.076,level,level+2.296,.035,0x3f3024)
        e.panel(.124,e.w-.13,level+.046,level+2.223,.051,0x73523b)
        e.bar(.205,level+.987,.205,level+1.534,.089,.033,silver)
      }
    }
    d+=e.w
  }
  roof(f,ring,end,0x888784)
}

function lobbyGlazing(f,edge,first,last){
  if(!f.coarse){
    edge.clear(first,last,level,high+.516,.079,0x638b81)
    edge.posts(first,last,level,high-.122,Math.round((last-first)/2.041),-.143,.054,charcoal,.338)
    edge.bar(first,level+.063,last,level+.063,.039,.121,black)
    edge.bar(first,high+.527,last,high+.527,.054,.036,steel)
    if(f.close)for(let p=first+.261;p<last;p+=.271){
      edge.panel(p,p+.08,level+.872,level+.894,.096,silver)
    }
  }else edge.pane(first,last,level,high+.517,.056,0x456761,Math.max(1,Math.round((last-first)/1.926)),1,0,84)
}
function portal(f,e){
  lobbyGlazing(f,e,0,left)
  lobbyGlazing(f,e,right,e.w)
  if(!f.coarse){
    e.clear(left,right,level+2.613,high+.513,.071)
    e.sign((left+right)/2,level+2.842,.134,3.295,.35,'Engineering   401-439')
    e.sign(right+.498,level+1.463,.139,.713,.306,'439')
    for(const p of [left,right])e.bar(p,level,p,level+2.694,.062,.105,black,.287)
    e.bar(left,level+2.611,right,level+2.611,.019,.155,black,.297)
    e.bar(left,level+.017,right,level+.017,.178,.029,silver,.265)
    for(let j=0;j<3;j++)e.panel(right+.081,right+.911,level+.657+.093*j,level+.698+.093*j,.12,ivory)
  }else e.pane(left,right,level,high,0,0x334c4e,2,1,24,56)
}

function fittings(f){
  for(let j=0;j<7;j++){
    const v=-76.065+j*3.612
    f.box(33.214,48.16,v,6.191,.121,.014,slate,slate,true)
    f.light(32.431,48.219,v,.136,.694,level)
    f.light(34.617,48.217,v,.138,.695,level)
    if(!f.close)continue
    for(let i=0;i<3;i++)f.box(30.521+i*.193,level,v,.064,.018,3.585,zincTrim)
  }
  for(const [u,v] of bench){
    f.box(u,level+.395,v,.539,.109,2.535,0x895437,0xb57b50)
    for(const k of [-1,1])f.box(u,level,v+k*.944,.487,.409,.052,slate)
    if(f.close)for(let i=-2;i<=2;i++)f.box(u+i*.09,level+.504,v,.006,.005,2.493,0x412f24)
  }
  const sign=elevation(f,[42.39,-53.634],[35.022,-53.634])
  sign.sign(3.4,45.885,.132,3.182,.389,'Lecture theatre   439')
  for(const v of [-75.132,-57.221]){
    f.light(40.328,48.219,v,1.623,.173,level)
    f.light(49.518,48.219,v,1.623,.173,level)
  }
}
const zincTrim=0xab9d90
export function theatre(f){
  f=f.room()
  const ring=rectangle(front,v0,54.674,-53.411)
  const skirt=[[front,v1],[42.959,-53.411],[front,-53.411]]
  const [s,e,n]=walls(f,ring)
  for(const edge of [s,e,n,elevation(f,skirt[0],skirt[1]),elevation(f,[front,v0],[front,v1])]){
    edge.panel(0,edge.w,38.365,level,0,cement,22)
    edge.panel(0,edge.w,48.373,high,-.014,slate)
  }
  // This foyer is only enclosed along the street and the returns. Keep
  // its upper glass clear so the drum and neon read through the corner.
  for(const shape of [ring,skirt])f.face(floor,...shape.map(([u,v])=>[u,level,v]))
  roof(f,ring,48.327,warm,true)
  roof(f,skirt,48.327,warm,true)
  roof(f,ring,high,0x858986)
  roof(f,skirt,high,0x858986)
  e.panel(0,e.w,level,high,-.079,0x85786d)
  n.panel(0,n.w-6.384,level,high,-.051,0x725848)
  const frontN=elevation(f,[36.543,v0],[front,v0])
  lobbyGlazing(f,frontN,0,frontN.w)
  const back=elevation(f,skirt[0],skirt[1])
  lobbyGlazing(f,back,0,back.w)
  const frontW=elevation(f,[front,v0],[front,v1])
  portal(f,frontW)
  drum(f)
  if(!f.coarse){
    // Return walls facing into the occupied vestibule.
    const south=elevation(f,[54.674,-53.608],[front,-53.608])
    south.panel(0,south.w,level,48.337,0,0x947460,22)
    const inside=elevation(f,[54.472,v0],[54.472,-53.411])
    inside.panel(0,inside.w,level,48.337,0,0x886b5d,22)
    const inner=elevation(f,[36.519,v0+.089],[54.512,v0+.089])
    inner.panel(0,inner.w,level,48.334,0,0x8c8174)
    inner.pane(.128,8.134,level,level+3.367,.028,0x324549,4,1,24,153)
    fittings(f)
  }
}

// A scale-appropriate cellular contour is evaluated in metres on the
// curved wall. Filter both filament and spill over their pixel footprint.
const patterns=`
  varying vec2 surfacePoint;
  float relief(vec2 p){
    return .912*sin(4.436*p.x+2.65*p.y+1.13*cos(5.715*p.y-2.394*p.x))
      +.563*cos(5.1*p.y-3.241*p.x+1.422*sin(4.37*p.x+1.512*p.y))
      +.441*cos(8.34*p.y+6.781*p.x+1.712*sin(3.142*p.y))
      +.123*sin(16.058*p.y-9.56*p.x-2.68*cos(p.x*6.3));
  }
`
export function theatreMaterials(mat){
  const parent=mat.archSign,prepare=parent.onBeforeCompile
  const m=mat.theatreNeon=parent.clone()
  m.customProgramCacheKey=()=> 'Symonds theatre neon'
  m.onBeforeCompile=(s,r)=>{
    prepare.call(parent,s,r)
    s.vertexShader='varying vec2 surfacePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      surfacePoint=uv;
    `)
    s.fragmentShader=patterns+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=surfacePoint;
      float value=relief(p);
      float d=abs(value-.56)/7.32;
      float pixel=max(.0007,length(fwidth(p))*.49);
      float gate=smoothstep(.043,.141,min(p.y,2.899-p.y));
      float band=1.-smoothstep(.013-pixel,.013+pixel,d);
      float hot=1.-smoothstep(.005-pixel,.005+pixel,d);
      float glow=exp(-17.*d);
      float fade=.014/max(.014,pixel);
      float spot=.326*gate+.674;
      float seam=smoothstep(.005,.025,min(fract(p.x*.735),1.-fract(p.x*.735)));
      vec3 core=vec3(.966,.224,.032)*hot+vec3(1.32,.009,.003)*band;
      vec3 amber=vec3(.287,.012,.003)*glow;
      vec3 light=(amber+core*fade+.108*(1.-fade)*vec3(1.,.061,.007))*gate;
      outgoingLight=.158*diffuseColor.rgb*seam*spot+light+luminous(light*.789);
      #include <opaque_fragment>
    `)
  }
}
