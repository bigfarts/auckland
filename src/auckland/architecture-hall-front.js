import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {display} from './architecture-arcades.js'
import {elevation} from './architecture-elevation.js'
import {field,line} from './architecture-shop-parts.js'
import {tenantPaint} from './architecture-hall-paints.js'
import {frontPlate} from './architecture-hall-fascia.js'
import {showroom,sidePlates,physicalBank} from './architecture-showroom-plan.js'
import {displayGlass,roomFinish} from './architecture-showroom-room.js'
import {upholstered} from './architecture-showroom-furniture.js'
import {merchandise} from './architecture-showroom-goods.js'

const charcoal=0x272f31,zinc=0x7d8587,dark=0x20262a
function frame(b,u,c,left,right,room){
  if(right-left<=.169)return
  const e=u.e,w=right-left
  const x=(left+right)*.5
  const ground=t=>b.ground(e.cx+e.nz*t+.14*e.nx,e.cz-e.nx*t+.14*e.nz)
  const low=Math.min(u.grade,ground(left),ground(right))-.45
  const top=u.head-.117
  const metal=c.frame
  for(const {a,d,t,plate}of sidePlates(u,left,right)){
    const grade=ground(t)
    const real=plate&&physicalBank(room,a,d)
    const sill=real?Math.max(room.y+.145,grade+.361):Math.min(top-.473,grade+(u.office?.679:.361))
    field(b,a,d,low,real?sill:u.head,.049,plate?metal:c.sheet,'plaster')
    if(plate){
      const cols=Math.max(1,Math.round((d-a)/1.56))
      const stock=/Warehouse|Hallen|JD|Farmers/.test(u.name)?4:c.stock
      if(real)displayGlass(b,a+.043,d-.043,sill,top,.068)
      else elevation(b,a+.043,sill,d-.043,top,.068,16+stock,(u.seed>>>9)&1023,dark,1,cols,.714)
      if(!b.level){
        for(let k=1;k<cols;k++){
          const x=a+(d-a)*k/cols
          b.box(x,(top+sill)*.5,.107,.064,top-sill,.156,metal)
        }
        const key=sill+Math.min(1.8,.72*(top-sill))
        b.box(t,key,.123,d-a,.059,.133,metal)
        line(b,t,sill+.919,.106,d-a-.065,.026,0xadad9c)
      }
      b.box(t,sill-.066,.114,d-a,.118,.267,shade(metal,.825))
    }else if(d-a>1.041){
      field(b,a+.062,d-.062,sill,top,.063,shade(c.sheet,.836),'plaster')
      const panel=shade(c.sheet,.484)
      line(b,t,sill-.02,.079,d-a,.082,panel)
      if(!b.level&&d-a>3.46){
        line(b,t,low+(top-low)*.5,.09,.027,top-low,panel)
        for(const side of [-1,1])for(const f of [.27,.73]){
          line(b,t+side*(d-a)*.361,sill+f*(top-sill),.091,.044,.043,panel)
        }
      }
    }
    b.box(a+.039,(top+low)*.5,.107,.104,top-low,.181,metal)
  }
  b.box(x,top+.059,.126,w,.116,.244,metal)
  b.box(right-.036,(top+low)*.5,.09,.081,top-low,.181,metal)
}

function lantern(b,x,y,z){
  const p=b.worldPoint(x,y,z)
  const h=p.y-b.ground(p.x,p.z)-.126
  if(h<1.8||h>4.834)return
  const yaw=Math.atan2(b.m.elements[8],b.m.elements[0])
  b.canopyLights??=[]
  b.canopyLights.push([p.x,p.z,p.y,h,yaw])
  b.box(x,y+.012,z,1.016,.035,.164,0x464946)
  b.face('archLantern',0xf8f3e7,[x-.48,y-.009,z-.061],[x+.48,y-.009,z-.061],
    [x+.48,y-.009,z+.061],[x-.48,y-.009,z+.061])
}

function suspended(b,u,l,r){
  const y=u.head+.164,d=u.depth
  const count=Math.max(1,Math.round((r-l)/1.291))
  const step=(r-l)/count
  for(let k=0;k<=count;k++){
    const x=l+k*step
    if(k<count){
      const point=(a,v)=>[a,y-.021*v,v]
      b.face('balustrade',0xadbfc0,point(x,.114),point(x+step,.114),point(x+step,d),point(x,d))
    }
    b.box(x,y-.011*d,d*.5,.074,.099,d,charcoal,'paint',.718,.021)
    if(k===1||k===count-1||count>7&&k===Math.floor(count*.5)){
      b.pipe([x,y+.112,d-.218],[x,y+1.717,.154],.026,zinc,'paint',.026,6)
      b.box(x,y+1.742,.139,.126,.228,.151,charcoal)
    }
  }
  b.box((r+l)*.5,y-.076,d,r-l,.085,.135,zinc)
}

function canopy(b,u,c){
  const {head:y,width:tWidth,t:x,depth:d,l}=u
  if(d<.51)return
  if(u.name==='JD'){
    for(const side of [-1,1]){
      const x=u.t+u.width*.351*side
      suspended(b,u,x-1.879,x+1.879)
    }
    return
  }
  const sheet=u.office?0x3d4546:0xbabcb8
  b.box(x,y+.106,d*.5,tWidth,.195,d,sheet,'paint',.558)
  b.box(x,y+.127,d,tWidth,.329,.183,c.edge,'paint',.696)
  if(b.level===2)return
  b.box(x,y-.048,d+.012,tWidth,.043,.191,shade(c.edge,.589))
  b.box(x,y+.274,d+.051,tWidth,.041,.146,shade(c.edge,1.144))
  const count=Math.max(1,Math.round(tWidth/5.436))
  const pitch=tWidth/count
  for(let k=0;k<count;k++){
    lantern(b,l+(k+.5)*pitch,y-.024,.518*d)
    if(b.level)continue
    const u0=l+k*pitch
    b.box(u0+.014,y-.023,d*.495,.053,.086,d*.986,shade(sheet,.608))
    if(d>1.13)for(let j=1;j<5;j++){
      const t=u0+pitch*j/5
      b.box(t,y+.004,d*.499,.02,.018,d*.977,shade(sheet,.716))
    }
    b.box(u0+.022,y+.107,d+.096,.023,.257,.012,shade(c.edge,.621))
  }
  if(!b.level&&u.top>y+2.431&&d>1.483){
    for(let j=0;j<count;j++){
      const t=l+pitch*(j+.139)
      const high=y+clamp(d*.437,.81,1.42)
      b.pipe([t,high,.101],[t,y+.172,d-.204],.023,zinc,'paint',.023,5)
      b.box(t,high,.121,.154,.173,.116,charcoal)
    }
  }
}

export function localHall(b,m,p,layout){
  for(const u of layout.units){
    if(!b.covers(u.x,u.z))continue
    const {main,e,l,r,head}=u
    const c=tenantPaint(u)
    const room=b.level<2&&showroom(b,u,layout)
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      frontPlate(b,u,room)
      if(b.level<2){
        frame(b,u,c,l,main.t-main.w*.5,room)
        frame(b,u,c,main.t+main.w*.5,r,room)
      }
      if(room)roomFinish(b,room,(s,rows)=>{
        if(s.kind==='beds'||s.kind==='living')upholstered(b,s,rows)
        else merchandise(b,s,rows)
      })
      const central={...main,stock:c.stock,sign:[c.sign,c.letters],showroom:!!room}
      const shop={retail:true,units:[central],head:head-.087,depth:.091,frame:c.frame}
      display(b,central,head+.067,0,p,shop,0)
      canopy(b,u,c)
    })
  }
}
