// Exterior joinery of public appliance halls, measured on the street
// elevations. The broad high-level doors often sit under a gable, above
// the much lower office eaves on the same survey footprint.
// https://markhamglobal.com/projects/grey-lynn-fire-station/
// https://www.111emergency.co.nz/F-I/GreenhitheFireStn.htm
// https://www.111emergency.co.nz/A-C/BirkenheadFB.htm
// https://www.111emergency.co.nz/J-M/MtRoskillFireStn.htm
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
  3710196:[1,4.852,3.574,3.719,white,1.693],
  3870490:[1,4.936,3.894,3.993,white],
  3831229:[3,5.101,3.972,4.021,red],
  3721942:[1,4.111,3.995,4.162,white],
  5202546:[2,4.176,3.944,3.798,red],
  3918104:[2,4.713,3.995,4.217,red,.738],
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

function board(b,p,c,l,r,a,h,header){
  if(p.branch==='greylynn'||b.level>1)return
  if(p.id===3870490||p.id===3831229){
    const birk=p.id===3831229
    const x=birk?l+2.114:l+.729,width=birk?3.418:1.167
    const y=a+(birk?1.724:1.801)
    b.box(x,y,.094,width,1.125,.147,blue)
    field(b,x-width*.5,x+width*.5,y-.068,y+.556,.176,red)
    b.label(birk?'Birkenhead':'Greenhithe',x,y+.254,.181,width-.177,birk?.379:.173,white,red,'vinyl')
    b.label(birk?'FIRE STATION':'FIRE BRIGADE',x,y-.317,.185,width-.151,birk?.162:.142,white,blue,'vinyl')
    if(birk)for(let i=0;i<3;i++){
      const u=l+3.814+i*1.987
      sideLight(b,u,1.445,a+1.692,a+3.484,1,white)
      field(b,u-.748,u+.748,a+.972,a+1.624,.074,red,'metal')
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
    sideLight(b,l+1.774,2.857,a+1.174,a+2.672,3,white)
    return
  }
  const pane=p.id===5202546
  const space=h-header
  const high=clamp(space-.292,.252,.692)
  const y=header+.152+high*.5
  const width=Math.min(r-l-.267,Math.max(3.81,p.name.length*.249))
  const x=clamp(c,l+width*.5+.061,r-width*.5-.061)
  if(y+high*.5<h-.068)identity(b,p,x,y,.132,width,high,pane?blue:p.accent,white)
  else if(c-l>width*.5+.173&&r-c>width*.5+.173){
    identity(b,p,c,header-.262,.168,width,.324,pane?blue:iron,white)
  }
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
  field(b,l,r,foot,h,0,p.body,b.level<2?p.material:'far',[.846,.846,.907,.907])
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
  board(b,p,centre,l,r,grade(centre),roofAt(centre),highest)
  return true
}
