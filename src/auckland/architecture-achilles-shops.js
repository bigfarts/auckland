// The shop lease lines, the columns and the window axes are different.
// Only corroborated tenants get lettering. The corner cafe has one
// display spanning multiple bays under a continuous curved canopy.
import {customers,display,inventory} from './architecture-arcades.js'
import {stationStrip} from './night-lamps-strips.js'
import {frame} from './architecture-frame.js'
import {field,room} from './architecture-public-foyer.js'
import {axes,commerce,customs,hall} from './architecture-achilles-plan.js'

const ivory=0xe5e5df,black=0x252628,iron=0x303134,silver=0x878784
const beam=6.606,fascia=7.084
const north=[[-25.08,'Kebabs',1],[-21.125,'Katsu',0],[-17.12,'Petal',1],
  [-13.64,'Seven',1],[-9.134,'Coffee',false],[-6.644,'Coffee',0],[-.387]]
const west=[[.432,'Coffee',false],[4.319,'Coffee',0],[7.949,'Coffee',false],[12.952],
  [15.495,'Downlow',0],[19.612,'Snax',1],[23.317,'SmartHair',1],[26.591,'Maison',1],[30.92]]

function pier(b,u,w){
  b.box(u,4.857,-.2,w,3.939,.528,ivory,'plaster',.634)
  if(b.level===2)return
  b.box(u,3.346,-.193,w+.026,.428,.544,0x47433d)
  if(b.level)return
  b.box(u,5.755,.097,.102,.245,.076,iron)
  b.pipe([u,5.658,.224],[u,5.834,.224],.076,0xffe6b7,'archLantern',.071,8)
  b.box(u,5.638,.192,.181,.041,.22,iron)
  b.pipe([u,5.821,.224],[u,5.89,.224],.11,iron,'metal',.041,8)
  for(const s of [-1,1])b.box(u+s*.054,5.744,.288,.013,.182,.013,iron)
  for(const y of [5.701,5.782])b.box(u,y,.297,.125,.012,.01,iron)
}

function lobby(b){
  const [l,r,d]=hall,x=(l+r)/2,w=r-l
  const p=b.worldPoint(x,0,.164)
  const y=b.ground(p.x,p.z)+.158
  room(b,l,r,y,6.568,1.774,{old:true},false)
  b.face('ashlar',0xbcb29e,[l,y,.24],[r,y,.24],[r,y+.022,-d],[l,y+.022,-d])
  b.face('ashlar',0xbcb29e,[l,y+.022,-d],[r,y+.022,-d],[r,y+.114,-1.771],[l,y+.114,-1.771])
  field(b,l,r,y+.033,6.476,-d,0x444440,'screenGlass')
  field(b,l,r,6.196,6.547,-.117,0x757873)
  if(!b.level){
    // Suggest the lift return beyond the grille. Its true internal
    // depth and exact finishes are not resolved by the street photos.
    field(b,x-.687,x+.687,y,6.11,-1.753,iron)
    field(b,x-.625,x+.625,y,6.037,-1.748,0x92938b,'metal',[.55,.56,.77,.69])
    field(b,x-.009,x+.009,y,6.037,-1.744,black)
    field(b,x-.109,x+.109,6.157,6.251,-1.753,iron)
  }
  for(const a of [l,r]){
    b.box(a,y+(6.56-y)/2,-.093,.086,6.56-y,.354,black)
  }
  for(let j=0;j<=8;j++){
    const width=j%2?.021:.059
    const u=l+w*j/8
    field(b,u-width/2,u+width/2,y,6.19,-d+.034,black)
  }
  for(const a of [y+.113,y+.841,y+2.223,6.172])field(b,l,r,a-.033,a+.033,-d+.037,black)
  if(!b.level){
    for(const a of [-.072,.072])b.pipe([x+a,y+.913,-d+.113],[x+a,y+1.47,-d+.113],.018,silver,'metal')
    b.box(r+.22,y+1.243,.1,.224,.404,.093,0x595750,'metal')
    b.box(r+.22,y+1.326,.152,.166,.173,.017,black)
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
      const u=r+.22+i*.04,v=y+1.087+j*.034
      field(b,u-.013,u+.013,v,v+.014,.153,silver)
    }
    b.pipe([x,6.347,-.136],[x,6.347,-.05],.153,black,'paint',.153,16)
    const at=i=>[x+.14*Math.cos(i*Math.PI/8),6.347+.14*Math.sin(i*Math.PI/8),-.046]
    for(let i=0;i<16;i++)b.face('paint',ivory,[x,6.347,-.046],at(i),at(i+1))
    b.label('8',x,6.346,-.037,.152,.219,black,0,'vinyl')
  }
}

function soffit(b,line,piers){
  const d=line===commerce?2.966:4.546
  for(let j=0;j<piers.length;j++){
    const x=piers[j]
    if(!b.level){
      b.box(x,9.181,.14,.246,.162,.136,ivory)
      b.pipe([x,9.123,.148],[x,7.049,d-.16],.024,iron,'metal',.024,5)
    }
    const t=piers[j+1]
    if(!t||b.level===2)continue
    const centre=(x+t)/2
    stationStrip(b,centre,beam-.047,d*.464,.682,.044,.076,0xfff3da,3.51)
    if(!b.level){
      for(const u of [x,centre])b.box(u,beam-.012,d*.5,.023,.025,d,silver)
      b.box(centre,beam-.017,d*.613,t-x,.019,.025,silver)
    }
  }
  if(line===commerce&&b.level<2){
    b.box(14.168,6.854,d+.009,3.172,.381,.078,silver)
    b.box(14.168,6.854,d+.043,3.081,.326,.032,black)
    b.label('ACHILLES HOUSE',14.168,6.855,d+.062,2.492,.235,0xe4e1d9,0,'vinyl')
  }
}

// Oval blades hung parallel to the shopfronts below the soffit.
// Use type only, without logos or inferred company slogans.
function blade(b,x,z,name){
  b.box(x,6.506,z,.067,.207,.072,iron)
  const y=6.195
  for(let j=0;j<20;j++){
    const p=(i,d)=>[x+.661*Math.cos(i*Math.PI/10),y+.227*Math.sin(i*Math.PI/10),z+d]
    b.face('paint',iron,p(j,-.065),p(j+1,-.065),p(j+1,.065),p(j,.065))
    for(const s of [-1,1])b.face('paint',black,[x,y,z+s*.065],p(s*j,s*.065),p(s*(j+1),s*.065))
  }
  b.label(name,x,y,z+.072,.969,.154,ivory,0,'vinyl')
}

export function achillesShops(b,m,line,piers){
  const isWest=line===commerce,layout=isWest?west:north
  const names=customers(b,m)
  const p={body:ivory,podium:2,salt:42,trim:black,seed:m.id}
  const a={frame:iron,head:6.001,depth:0,thickness:.356,board:black,retail:true,units:[]}
  for(let j=0;j<layout.length-1;j++){
    const [u,name,slot]=layout[j],v=layout[j+1][0]
    if(!name){lobby(b);continue}
    const w=v-u,t=(u+v)/2
    const q=b.worldPoint(t,0,.152)
    const tenant=names.find(row=>row.name.includes(name))
    const signed=slot!==false&&name!=='Kebabs'&&name!=='Maison'
    const label=tenant&&signed?{...tenant,name:tenant.name.split(' -')[0]}:null
    const unit={x:q.x,z:q.z,t,w,entry:slot||0,access:slot!==false,covered:true,
      grade:b.ground(q.x,q.z),label,stock:tenant?inventory(tenant,true,m.id):0,
      fascia:{start:.177,end:.823},sign:[black,ivory]}
    a.units=[unit]
    b.at(0,0,-.257,0,()=>display(b,unit,beam+.07,0,p,a,0,true))
    // The hanging signs sit by the piers, clear of the fixed panels.
    if(!b.level&&label){
      if(name==='Coffee'||name==='Seven')blade(b,u+.096,isWest?1.831:2.044,label.name)
      if(name==='Downlow')blade(b,v-.233,1.831,label.name)
    }
  }
  for(const [j,[x]] of layout.entries()){
    if(!isWest&&j===layout.length-1)continue
    if(isWest&&!j)continue
    pier(b,x,isWest&&j===layout.length-1?.914:.672)
  }
  if(isWest)pier(b,.305,.784)
  soffit(b,line,piers)
}

export function canopy(b){
  const f=frame(b,axes,0)
  const [a,c]=customs.at(-customs.w),[p,q]=commerce.at(commerce.w)
  const corner=commerce.at(0)
  const l=customs.at(-customs.w,4.546),r=commerce.at(commerce.w,2.966)
  const points=[l,customs.at(-1.596,4.546)]
  // The rounded fascia turns before reaching either carriageway.
  for(let k=1;k<=8;k++){
    const t=Math.PI*.5*k/8
    points.push([2.026-4.52*Math.sin(t),-.524-4*Math.cos(t)])
  }
  points.push(r)
  const top=6.996
  function cover(u,v,h,t){
    const at=(point,y)=>[point[0],y,point[1]]
    const a=at(u,top),c=at(v,top),d=at(h,top),e=t&&at(t,top)
    f.face(0x797976,a,c,d,e)
    f.face(0xa09c95,at(h,beam),at(v,beam),at(u,beam),t&&at(t,beam))
  }
  function lip(u,v){
    const x=(y)=>[u[0],y,u[1]],z=(y)=>[v[0],y,v[1]]
    f.face(iron,x(beam),z(beam),z(fascia),x(fascia))
    if(f.coarse)return
    f.line(x(beam),z(beam),.052,black,.071)
    f.line(x(fascia),z(fascia),.057,0x4e4c4b,.093)
  }
  cover(points[0],points[1],corner,[a,c])
  for(let i=2;i<points.length-1;i++)cover(points[i-1],points[i],corner)
  cover(points.at(-2),r,[p,q],corner)
  for(let j=1;j<points.length;j++)lip(points[j-1],points[j])
  lip([a,c],l)
  lip(r,[p,q])
}
