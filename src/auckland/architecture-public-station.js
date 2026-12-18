// Exterior joinery of public appliance halls, measured on the street
// elevations. The broad high-level doors often sit under a gable, above
// the much lower office eaves on the same survey footprint.
// https://markhamglobal.com/projects/grey-lynn-fire-station/
// https://www.111emergency.co.nz/F-I/GreenhitheFireStn.htm
// https://www.111emergency.co.nz/A-C/BirkenheadFB.htm
// https://www.111emergency.co.nz/J-M/MtRoskillFireStn.htm
// https://www.111emergency.co.nz/J-M/LaingholmVFB.htm
// https://www.111emergency.co.nz/D-E/EllerslieFireStn.htm
// https://www.111emergency.co.nz/S-W/WaiauPaVFB.htm
// https://www.111emergency.co.nz/N-R/PapakuraFB.htm
import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {field,plate,sill,identity} from './architecture-public-foyer.js'
import {elevation} from './architecture-elevation.js'
import {recess} from './architecture-recess.js'
import {stationDrive} from './architecture-public-drives.js'

const white=0xd9d9d2,red=0xa82321,blue=0x293455,metal=0x868988,lead=0x565859
const iron=0x393a38,black=0x1e2425,nickel=0xb4b5af

// Count, centres, panel width, upper limit, facing and optional offset.
// Clip all installations against the measured drip line and rising road.
const fronts={
  3710196:[1,4.852,3.984,3.921,white],
  3870490:[1,4.936,3.894,3.993,white],
  3831229:[3,5.101,3.972,4.021,red],
  3721942:[1,4.111,3.995,4.162,white],
  5202546:[2,4.176,3.944,3.798,red],
  3918104:[1,4.927,4.054,4.066,red,3.694],
  4183785:[3,5.224,4.076,4.061,red],
  4247044:[1,4.732,3.744,3.604,white]
}

function bay(b,p,x,width,a,head,bounds,colour,opaque){
  const l=x-width*.5,r=x+width*.5,d=width/4
  const darkFrame=p.id===5202546,frame=darkFrame?iron:white
  const n=clamp(Math.round((head-a)/.544),5,9),pitch=(head-a)/n
  const blank=p.branch==='greylynn'||p.id===3721942?2:1
  field(b,l-.126,r+.126,a-.193,head+.109,.017,black)
  for(let j=0;j<n;j++){
    const y=a+j*pitch
    if(opaque||j<blank){
      const tint=j<blank?colour:0xbdbfbb
      field(b,l,r,y,y+pitch,.049,tint,'metal',[.714,.714,.94,.94])
      if(!b.level)for(let k=1;k<5;k++){
        const v=y+k*pitch/5
        field(b,l,r,v,v+.006,.052,shade(tint,.68),'metal')
      }
    }else{
      field(b,l,r,y+.014,y+pitch-.012,.033,0x354045,'metal',[.508,.536,.841,.816])
      plate(b,l,r,y+.008,y+pitch-.008,.051,0x68777c)
    }
    sill(b,x,y,width,.045,.06,frame,.086)
    if(!b.level){
      field(b,l,r,y-.034,y-.022,.077,iron)
      field(b,l,r,y+.013,y+.021,.118,shade(frame,1.126),'metal')
      if(j>0&&j<n-1)for(let k=0;k<=4;k++){
        const t=l+d*k
        b.box(t,y,.12,.068,.059,.013,nickel,'metal')
        field(b,t-.006,t+.006,y-.009,y+.012,.128,lead,'metal')
      }
    }
  }
  if(!opaque)for(let j=1;j<4;j++)sill(b,l+j*d,(a+head)*.5,.039,head-a,.047,frame,.087)
  for(const edge of [l,r]){
    sill(b,edge,(a+head)*.5,.099,head-a+.123,.201,frame,.083)
    if(!b.level)field(b,edge-.019,edge+.019,a,head,.188,shade(frame,.556),'metal')
  }
  sill(b,x,head+.052,width+.194,.137,.197,frame,.107)
  sill(b,x,a,width,.074,.147,black,.071)
  if(!b.level){
    b.box(x,a+.052,.076,width,.032,.108,metal,'metal')
    field(b,x-.148,x+.148,a+.169,a+.199,.082,iron)
  }
  recess(b,bounds,x,head,width+.258,.113,.188,.491)
}
function sideLight(b,x,w,a,h,n,trim){
  const l=x-w*.5,r=l+w
  if(w<.611||h-a<.614)return
  field(b,l-.079,r+.079,a-.086,h+.067,.022,black)
  elevation(b,l,a,r,h,.036,1,0,0x62717a,1,n,.625)
  for(let j=0;j<=n;j++)sill(b,l+w*j/n,(a+h)*.5,.059,h-a+.107,.129,trim,.076)
  for(const y of [a,h])sill(b,x,y,w+.119,.063,.154,trim,.071)
}

// Freestanding notice facing the pavement. Keep both posts and the
// collision plane outside the paved apron and the pedestrian access.
const signs={
  3870490:[6.517,6.816,2.424,'Greenhithe','Volunteer Fire Brigade'],
  3831229:[-6.126,7.258,2.741,'Birkenhead','Fire Station'],
  3721942:[5.115,3.702,2.654,'Mount Roskill','Fire Station']
}
function stationSign(b,sign,grade){
  const [x,v,w,name,role]=sign
  const y=grade(x,v)+1.167
  const panel=name==='Greenhithe'?blue:red
  b.box(x,y,v,w,1.236,.082,panel)
  b.hit(x,v,w+.101,.161)
  for(const u of [x-w*.5,x+w*.5]){
    const foot=grade(u,v)-.191,top=y+.681
    b.box(u,(foot+top)*.5,v,.066,top-foot,.092,white,'metal')
  }
  b.at(x,y,v+.043,0,()=>{
    field(b,-w*.5,w*.5,.078,.619,0,red)
    field(b,-w*.5,-w*.304,-.617,.078,.003,blue)
    const cx=w*.091
    b.label(name,cx,.342,.01,w*.747,.244,white,red,'vinyl')
    b.label(role,cx,-.109,.01,w*.74,.171,white,panel,'vinyl')
    if(!b.level){
      for(const a of [-.29,-.371,-.452])field(b,-w*.253,w*.431,a,a+.019,.005,shade(white,.735))
      for(const a of [-.615,.618])sill(b,0,a,w,.034,.028,nickel,.007)
    }
  })
}
function transom(b,c,w,head,roofAt,frame){
  const n=4
  for(let i=0;i<n;i++){
    const t=c+(i/n-.5)*w,d=t+w/n
    const y=head+.157,k=roofAt(t)-.319,h=roofAt(d)-.319
    if(Math.min(k,h)-y<.076)continue
    b.face('metal',0x3f484c,[t,y,.022],[d,y,.022],[d,h,.022],[t,k,.022])
    b.face('balustrade',0x677277,[t,y,.041],[d,y,.041],[d,h,.041],[t,k,.041])
    b.line(t,k,.093,d,h,.093,.071,.105,frame)
    sill(b,t,(k+y)*.5,.054,k-y,.103,frame,.083)
    if(i===n-1)sill(b,d,(h+y)*.5,.054,h-y,.103,frame,.083)
  }
}
function board(b,p,c,l,r,a,header,grade,roofAt){
  if(p.branch==='greylynn'||b.level>1)return
  if(signs[p.id])stationSign(b,signs[p.id],grade)
  if(p.id===3870490||p.id===3831229){
    if(p.id===3831229)for(let i=0;i<4;i++){
      const u=l+2.451+i*1.977
      sideLight(b,u,1.445,a+1.692,a+3.912,1,white)
      field(b,u-.748,u+.748,a+.987,a+1.624,.074,red,'metal')
    }else{
      field(b,l+.376,l+1.367,a+1.051,a+1.764,.057,metal)
      field(b,l+.435,l+1.308,a+1.104,a+1.705,.061,white)
    }
    return
  }
  if(p.id===3721942){
    const u=2.474
    sideLight(b,u,5.415,a+.909,a+1.919,4,white)
    sideLight(b,r-1.548,2.438,a+.174,a+2.533,2,white)
    identity(b,p,u,a+2.398,.048,5.714,.384,blue,white,false)
    return
  }
  if(p.id===3710196){
    transom(b,c,3.984,header,roofAt,white)
    return
  }
  if(p.id===3918104){
    transom(b,c,4.054,header,roofAt,lead)
    sideLight(b,-4.191,4.637,a+1.017,a+2.844,3,lead)
    sideLight(b,-.529,2.218,a+.072,a+2.848,2,lead)
    field(b,-.428,.534,a+.097,a+.897,.097,lead)
    identity(b,p,-2.672,a+3.173,.137,4.352,.321,iron,white)
    return
  }
  if(p.id===4183785){
    identity(b,{...p,name:p.name.toUpperCase()},c,header+.336,.041,5.32,.299,white,iron,false)
    return
  }
  const pane=p.id===5202546
  const width=Math.min(r-l-.267,Math.max(3.81,p.name.length*.249))
  const x=clamp(c,l+width*.5+.061,r-width*.5-.061)
  const h=Math.min(...[-.5,-.25,0,.25,.5].map(t=>roofAt(x+t*width)))
  const high=Math.min(h-header-.499,.592)
  if(high>.247)identity(b,p,x,header+.156+high*.5,.172,width,high,pane?blue:p.accent,white)
  else identity(b,p,x,header-.245,.239,width,.299,pane?blue:iron,white)
}

export function applianceFront(b,e,p,l,r,foot,h,bounds,grade,roofAt=()=>h){
  const local=p.branch==='greylynn',drive=stationDrive(p.id),fit=fronts[p.id]
  const centre=drive?(drive.ax-e.cx)*e.nz-(drive.az-e.cz)*e.nx+(fit?.[5]??0):0
  const half=Math.min(centre-l,r-centre,drive?.half??r)
  const count=fit?.[0]??(local?2:clamp(Math.floor((half*2-.379)/4.591),1,5))
  const span=fit?.[1]??(2*half/count)
  const width=Math.min(fit?.[2]??(local?4.339:4.003),span-.166,2*half-span*(count-1)-.333)
  if(width<2.571)return false
  const openings=[]
  let highest=-Infinity
  for(let i=0;i<count;i++){
    const x=centre+(i-(count-1)*.5)*span
    const base=grade(x),ceiling=fit?.[3]??4.552
    let head=base+ceiling
    for(const k of [-.5,-.25,0,.25,.5])
      head=Math.min(head,roofAt(x+k*(width+.113))-.324)
    if(head-base<(drive?2.811:3.093))return false
    openings.push([x,base,head])
    highest=Math.max(head,highest)
  }
  if(count>1){
    const common=Math.min(...openings.map(d=>d[2]))
    if(highest-common<.621&&openings.every(d=>common-d[1]>2.814)){
      for(const d of openings)d[2]=common
      highest=common
    }
  }
  field(b,l,r,foot,h,0,p.body,b.level<2?p.material:'far',[.846,.846,.907,.907])
  if(p.id===4183785)field(b,l,r,1.863,h,.007,white,'plaster')
  if(local)field(b,l,r,foot,h,.006,0x935e3b,'siding')
  const opaque=!drive&&!local&&p.seed%3===1
  for(const [x,base,head] of openings){
    bay(b,p,x,width,base,head,bounds,fit?.[4]??p.accent,opaque)
    if(b.level||p.id===5202546)continue
    for(const s of [-1,1]){
      const u=x+s*(width*.5+.138)
      b.box(u,base+.271,.135,.082,.558,.087,lead)
      b.box(u,head-.183,.139,.111,.167,.157,0xd4cdc1)
      b.box(u,head-.197,.201,.069,.112,.063,0xc4c6be,'archLantern')
    }
  }
  board(b,p,centre,l,r,grade(centre),highest,grade,roofAt)
  return true
}
