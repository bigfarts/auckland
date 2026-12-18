import {Finish as f,Animation,paint,sides,stainless,lightAlloy,seal,dark,ink,iron,
  glass,windscreen,decal,number,headboard,lerp} from './train-body.js'
import {shell,navy,yellow,gold,pinstripe,pilot,lining,moulding} from './train-palette.js'
import {owner,caution} from './train-labels.js'
import {operator} from './train-people.js'

export const cabJoint=9.77
const panel=paint(0xdaa20d,0,.413,.11)
const gasket=paint(0x302618,0,.437)
const reflector=paint(0xc4cad0,0,.135,.73)
const headLamp=paint(0xe3e7e5,f.head,.17,.36)
const markerLamp=paint(0xe2e0cf,f.marker,.174,.329)
const brakeLamp=paint(0x8c1a19,f.tail,.23,.156)
const dashboard=paint(0x30363a,f.cab,.476)
const headBox=paint(0x15222d,0,.248,.165)
const socket=paint(0x686663,f.chassis,.444,.514)
const hose=paint(0x9d392e,f.chassis,.529)
const faceZ=(x,y)=>{
  const h=Math.max(0,y-1.203)
  return 11.714-.062*Math.max(0,1.22-y)-h*(.069+.034*h)-.126*x*x-.144*Math.max(0,y-3.39)
}
const point=([x,y],lift=.006)=>[x,y,faceZ(x,y)+lift]
const normal=([x,y])=>{
  const dx=.252*x,dy=y<1.203?-.062:.069+.068*(y-1.203)+.144*Math.min(1,Math.max(0,(y-3.251)/.302))
  const scale=1/Math.hypot(dx,dy,1)
  return [dx*scale,dy*scale,scale]
}
function shape(b,points,m,lift=.006){
  const [a,c,d]=points
  if((c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1])<0)points.reverse()
  b.face(points.map(p=>point(p,lift)),m,null,points.map(normal))
}

function visor(b,y0,y1,x0,x1,m,lift=.018,panels=6){
  for(let j=0;j<panels;j++){
    const a=2*j/panels-1,c=2*(j+1)/panels-1
    const corners=[[x0*a,y0],[x0*c,y0],[x1*c,y1],[x1*a,y1]]
    b.face(corners.map(p=>point(p,lift)),m,[[j/panels,0],[(j+1)/panels,0],[(j+1)/panels,1],[j/panels,1]],corners.map(normal))
  }
}
function brow(b){
  const panels=b.near?10:4
  visor(b,3.234,3.496,.865,.749,seal,.027,panels)
  visor(b,3.252,3.473,.831,.727,headBox,.038,panels)
  visor(b,3.272,3.449,.705,.699,headboard,.044,panels)
  visor(b,3.523,3.884,.682,.366,seal,.032,panels)
  visor(b,3.553,3.863,.618,.351,headBox,.04,panels)
  for(const s of sides){
    const x=.157*s,y=3.705,z=faceZ(x,y)
    if(b.near){
      b.rod([x,y,z+.029],[x,y+.014,z+.074],.118,seal,14,.102)
      b.rod([x,y+.012,z+.064],[x,y+.019,z+.089],.101,reflector,14,.087)
    }
    b.rod([x,y+.018,z+.08],[x,y+.026,z+.104],.087,headLamp,b.close?16:8)
  }
}
function lights(b){
  for(const s of sides){
    const panel=(x,y)=>[s*x,y]
    shape(b,[panel(.687,1.479),panel(.989,1.264),panel(1.013,2.039),panel(.689,1.839)],seal,.021)
    if(b.near)shape(b,[panel(.719,1.5),panel(.967,1.324),panel(.988,1.983),panel(.721,1.826)],headBox,.037)
    for(const [y,mat] of [[1.775,brakeLamp],[1.634,markerLamp]]){
      const x=.856*s,z=faceZ(x,y),n=normal([x,y])
      const lens=t=>[x+n[0]*t,y+n[1]*t,z+n[2]*t]
      if(b.near){
        b.rod(lens(.024),lens(.061),.083,ink,12,.074)
        b.rod(lens(.06),lens(.074),.072,reflector,12,.063)
      }
      b.rod(lens(.073),lens(.083),.061,mat,b.close?16:7)
    }
    if(b.close)for(const p of [[.966,1.344],[.941,1.935],[.738,1.527]]){
      const a=point(panel(...p),.044)
      b.rod(a,[a[0],a[1],a[2]+.007],.011,stainless)
    }
  }
}
function hatch(b){
  visor(b,1.46,1.861,.661,.662,gasket,.021)
  visor(b,1.469,1.851,.653,.653,panel,.026)
  shape(b,[[-.164,1.839],[-.092,1.643],[.111,1.643],[.199,1.839]],gasket,.042)
  shape(b,[[-.151,1.839],[-.084,1.653],[.102,1.653],[.184,1.839]],gold,.046)
  if(b.close){
    for(const x of [-.611,-.222,.221,.611])for(const y of [1.497,1.816]){
      const a=point([x,y],.038)
      b.rod(a,[a[0],a[1],a[2]+.007],.011,stainless)
    }
    b.face([point([-.593,1.595],.064),point([-.215,1.595],.064),
      point([-.215,1.697],.064),point([-.593,1.697],.064)],number)
  }
  // Coupled wiper arms and the rubber blade stand proud of the laminated screen.
  const blade=point([-.647,2.438],.072),base=point([.051,1.718],.085)
  b.motion=Animation.wiper
  b.rod(base,blade,.019,ink,6,.013)
  if(b.close){
    const lower=point([-.647,2.016],.068),upper=point([-.686,2.847],.078)
    b.motion=Animation.blade
    b.rod(lower,upper,.013,ink,5)
    b.rod(point([-.666,2.158],.078),point([-.677,2.719],.078),.014,moulding,5)
    b.motion=Animation.wiper
    b.rod(point([-.007,1.733],.079),point([-.676,2.411],.079),.013,ink,5)
    b.motion=Animation.fixed
    b.rod(point([.042,1.74],.087),point([-.043,1.796],.091),.041,ink)
    b.rod(point([-.084,3.034],-.10),point([.087,3.034],-.10),.046,dark)
  }
  b.motion=Animation.fixed
}

function coupler(b){
  b.box(0,.777,11.093,1.63,.91,.581,dark)
  b.box(0,.269,11.012,2.154,.337,.341,pilot)
  b.box(0,.758,11.647,.319,.237,.747,iron)
  b.box(0,.787,12.023,.517,.376,.143,socket)
  b.box(0,1.049,11.996,.655,.164,.195,dark)
  if(!b.near)return
  for(const s of sides){
    b.box(.673*s,.767,11.528,.12,.731,.17,moulding)
    b.box(.678*s,.766,11.628,.072,.707,.037,lightAlloy)
    b.rod([.115*s,.786,12.075],[.115*s,.786,12.113],.123,iron,12,.117)
    b.rod([.115*s,.786,12.101],[.115*s,.786,12.118],.097,ink,12)
    if(s<0)b.rod([-.115,.786,12.104],[-.115,.786,12.15],.074,socket,12,.028)
    if(!b.close)continue
    b.wire([[s*.193,.938,11.976],[s*.356,.976,11.84],[s*.425,.788,11.77],
      [s*.404,.656,11.61],[s*.278,.548,11.45]],.022,seal,7)
    for(const x of [.23,.76])for(const y of [.199,.344])
      b.rod([x*s,y,11.172],[x*s,y,11.203],.022,iron)
  }
  b.rod([.034,.638,12.018],[.213,.393,12.103],.019,hose)
  b.end(12.099,0,1.061,.102,.096,decal,caution)
}

// The cab is a sequence of cross sections. The outer shoulder flows back
// into the cylindrical side wall, while the inset screen and crash beam
// have independent curves. Each row is height, body radius, yellow edge,
// black outer edge and glass edge, all measured from the centre line.
const stations=[
  [.338,1.097,.922],[.469,1.238,.952],[.732,1.349,.979],
  [1.149,1.38,1.002],[1.188,1.38,1.004],[1.268,1.38,1.012],
  [1.363,1.38,1.019],[1.853,1.38,1.046],[1.884,1.38,1.049,.668],
  [1.951,1.38,1.055,.804,.466],[2.094,1.38,1.069,1.015,.801],
  [2.188,1.38,1.076,1.026,.924],[2.761,1.37,1.121,1.086,.989],
  [3.068,1.355,1.149,1.119,1.029],[3.188,1.344,1.161,1.134],
  [3.211,1.342,1.163],[3.321,1.329,1.141],[3.497,1.28,1.083],
  [3.672,1.163,1.022],[3.812,.968,.862],[3.907,.69,.616],
  [3.955,.372,.364],[3.972,.01,.01]
]
const simplified=stations.filter((_,i)=>[0,2,3,5,6,8,9,11,13,14,15,17,19,21,22].includes(i))

function fairing(b,a,c,s){
  const shoulder=([y,w,v])=>{
    const z=faceZ(v,y)
    const r=Math.sqrt(Math.max(.002,w-v))
    // The silver leading pillar thickens smoothly below the windscreen.
    const corner=z-.919*r
    const taper=Math.max(0,Math.min(1,(y-1.33)/1.96))
    const cut=corner-.096-.616*taper*taper
    return [[v*s,y,z],[(v+.711*(w-v))*s,y,z-.266*r],[w*s,y,corner],
      [w*s,y,cut],[w*s,y,cabJoint]]
  }
  const p=shoulder(a),q=shoulder(c)
  const normals=row=>{
    const i=stations.indexOf(row)
    const lo=stations[Math.max(0,i-1)],hi=stations[Math.min(i+1,stations.length-1)]
    const slope=(lo[1]-hi[1])/(hi[0]-lo[0])
    const scale=1/Math.hypot(1,slope)
    const edge=[s*scale,slope*scale,0]
    const face=normal([s*row[2],row[0]])
    const turn=lerp(face,edge,.568)
    const n=Math.hypot(...turn)
    return [face,turn.map(v=>v/n),edge,edge,edge]
  }
  const j=normals(a),nxt=normals(c)
  const y=a[0]
  const stripe=y===3.188?pinstripe:y===1.149?seal:null
  const silver=stripe||(y<.469?moulding:y<.732?lightAlloy:shell)
  for(let k=0;k<4;k++){
    let layer=silver
    if(k===3&&y>=1.363&&y<3.188)layer=navy
    if(k===3&&y>=2.094&&y<3.068&&b.near){
      const blend=(r,t)=>lerp(r[3],r[4],t)
      const l=blend(p,.112),n=blend(q,.112),u=blend(p,.815),v=blend(q,.815)
      b.face([p[3],l,n,q[3]],navy)
      b.face([u,p[4],q[4],v],navy)
      b.face(s>0?[l,u,v,n]:[u,l,n,v],windscreen)
      if(b.close){
        const at=pt=>[pt[0]+s*.014,pt[1],pt[2]]
        b.rod(at(l),at(n),.019,seal,5)
        b.rod(at(u),at(v),.019,seal,5)
        if(y===2.094)b.rod(at(l),at(u),.021,seal,5)
        if(c[0]===3.068)b.rod(at(n),at(v),.021,seal,5)
      }
    }else{
      const corners=[p[k],p[k+1],q[k+1],q[k]]
      const shading=[j[k],j[k+1],nxt[k+1],nxt[k]]
      if(s<0){corners.reverse();shading.reverse()}
      b.face(corners,layer,null,shading)
    }
  }
}
function outerCab(b){
  const rows=b.near?stations:simplified
  const np=b.near?10:4
  for(let j=0;j+1<rows.length;j++){
    const a=rows[j],c=rows[j+1],y=a[0]
    for(const s of sides)fairing(b,a,c,s)
    if(y<1.188){
      for(const s of sides)shape(b,[[s*.735,y],[s*a[2],y],[s*c[2],c[0]],[s*.735,c[0]]],
        y<.469?moulding:y<.732?lightAlloy:shell,0)
      continue
    }
    const edge=a[3]&&c[3]
    const vision=a[4]&&c[4]
    let layer=y<1.268?seal:y===3.188?pinstripe:yellow
    if(edge){
      for(const s of sides){
        shape(b,[[a[3]*s,y],[a[2]*s,y],[c[2]*s,c[0]],[c[3]*s,c[0]]],yellow,0)
        if(vision)shape(b,[[a[4]*s,y],[a[3]*s,y],[c[3]*s,c[0]],[c[4]*s,c[0]]],ink,.001)
      }
      layer=vision?(b.near?windscreen:headBox):ink
    }
    const k=vision?4:edge?3:2
    visor(b,y,c[0],a[k],c[k],layer,0,np)
  }
  b.deck(0,3.972,10.41,.026,1.34,lightAlloy)
  if(b.near){
    for(const s of sides){
      b.side(1.388*s,1.016,10.129,.618,.27,decal,owner)
      b.side(1.388*s,1.798,10.434,.845,.223,number)
      if(b.close){
        b.box(s*1.412,3.06,9.842,.159,.116,.181,navy)
        b.rod([s*1.41,3.061,9.757],[s*1.41,3.058,9.716],.052,ink,9,.044)
      }
    }
  }
}

function cabInterior(b){
  // Driver partition, chair and traction desk are visible through the
  // three panes. Keep them opaque even on the medium-distance shell.
  b.box(0,2.143,9.695,2.642,2.536,.105,wallPanel)
  if(b.close)b.end(9.641,0,2.143,2.587,2.509,lining)
  b.deck(0,1.14,10.478,2.595,1.623,dashboard)
  b.box(0,1.768,10.908,2.163,.574,.621,dashboard)
  b.box(0,2.095,10.812,.756,.182,.171,dashboard)
  b.box(-.073,2.009,9.914,.499,.832,.159,dashboard)
  b.box(-.073,2.38,9.959,.284,.252,.131,dashboard)
  b.box(-.073,1.703,10.115,.491,.119,.492,dashboard)
  operator(b,-.073,1.762,10.167)
  b.box(0,3.302,10.411,2.421,.197,1.171,wallPanel)
  if(!b.close)return
  b.box(-.731,2.591,9.763,.417,.234,.016,headBox)
  b.end(9.756,.687,2.224,.691,1.722,moulding)
  b.box(.684,2.248,9.779,.627,1.622,.073,wallPanel)
  for(const s of sides){
    b.rod([s*1.202,1.521,10.114],[s*1.202,3.134,10.114],.018,stainless)
    b.box(s*.677,2.115,10.894,.452,.17,.112,dark)
    b.rod([-.073+s*.183,2.068,10.658],[-.073+s*.183,1.861,10.756],.021,seal)
    b.rod([-.073+s*.162,2.081,10.647],[-.073+s*.213,2.081,10.647],.034,ink)
  }
}
const wallPanel=paint(0x858c90,f.cab)
export function cab(b){
  outerCab(b)
  brow(b)
  lights(b)
  coupler(b)
  if(b.near){
    hatch(b)
    cabInterior(b)
  }
}
