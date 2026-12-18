import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {inventory} from './architecture-arcades.js'
import {elevationUV} from './architecture-elevation.js'

const opening=(u,width,sill,head,fields={})=>({u,l:u-width*.5,r:u+width*.5,sill,head,...fields})
const named=unit=>unit?.label?.name
const tenant=unit=>named(unit)&&unit.label.detail!=='building'

export function observedScheme(q,p){
  const light=q.frame==='light'
  return {...p,body:q.body,trim:shade(q.body,1.087).getHex(),material:q.finish,
    frame:light?0xd8d5c9:0x40413f}
}

export function upperOpenings(q){
  const holes=[]
  for(const [frame,spans] of q.rows){
    const [below,above,split]=frame??[1,1,1]
    for(const [u,width,sill,head,infill] of spans){
      const count=q.splayed&&width>2.2?2:below
      holes.push(opening(u,width,sill,head,{below:count,above,split,infill,upper:true}))
    }
  }
  for(const [u,width,sill,spring,head] of q.arches??[])
    holes.push(opening(u,width,sill,head,{rise:head-spring,below:3,above:3}))
  return holes
}

function nearest(units,u){
  return units?.find(t=>Math.abs(t.t-u)<t.w*.5+.001)
}

// An address is attached to its surveyed tenancy. Opening heights are
// photographic observations, but a door threshold follows the footway.
export function lowerOpenings(w,q,units){
  const holes=[]
  const floor=u=>{
    const [x,,z]=w.pos(u,0,.27)
    return w.b.ground(x,z)+.142
  }
  const stock=u=>{
    const t=nearest(units,u)
    return t?.stock??(t?.label?inventory(t.label,true,w.p.seed):w.p.kind===5?8:0)
  }
  for(const [type,u,width,sill,head,count,rows] of q.portals??[]){
    const door=type==='frontScreen'||type==='glazedEntry'||type==='entryRecess'
    const shutter=type==='shutter'
    if(type==='doubleDoor')continue // centre leaves of the larger entry screen
    const glass=type==='display'||type==='cornerGlazing'||type==='glazedEntry'
    const threshold=door||shutter?floor(u):glass?Math.max(sill,floor(u)+.084):sill
    const rail=q.transoms?.find(([a,c,y])=>u>a&&u<c&&y>threshold+.062&&y<head-.062)
    const paired=door&&q.portals.find(([kind,x])=>kind==='doubleDoor'&&Math.abs(u-x)<width*.5)
    holes.push(opening(u,width,threshold,head,{below:Math.max(count,type==='entryRecess'?4:1),above:count,
      rows,split:rows>1?.706:1,door,transom:rail?.[2],paired,stock:glass?stock(u):door?17:undefined,
      bay:type==='bayWindow',infill:shutter?'shutter':undefined,recess:type==='entryRecess'}))
  }
  return holes
}

// Sloping street beneath an office canopy. Follow the existing surveyed
// subdivisions and access indices, even where the windows continue past
// the public entrance. The lower screen and its rail sit above a plinth.
export function officeScreen(units,q,cap){
  const [base,top,pitch]=q.lobby,frames=[]
  for(const [i,t] of units.entries()){
    const l=t.t-t.w*.5+.208,width=t.w-.416
    const count=Math.round(width/pitch)
    if(count<2)continue
    const bay=width/count
    const h=t.grade,head=Math.min(cap-.162,h+top)
    const hasDoor=t.access!==false&&(t.label||i===Math.floor(units.length*.5))
    const entry=hasDoor?clamp(t.entry??Math.floor(count*.5),0,count-2):-1
    const sill=h+base
    const sub=(k,n,door=false)=>{
      if(n<1)return
      const u=l+(k+n*.5)*bay
      frames.push(opening(u,n*bay-.035,door?h+.14:sill,head,
        {door,below:n,above:n,split:.711,stock:8}))
    }
    if(entry<0)sub(0,count)
    else{
      sub(0,entry)
      sub(entry,2,true)
      sub(entry+2,count-entry-2)
    }
  }
  return frames
}

// Vertical lights at the exposed edge of a canopy. The roof changes
// height at the ends, so each step has separate gutter and frame ends.
export function skylights(w,q){
  const {b,band,pos}=w
  const bronze=0x8e8068,oxide=0x36312d
  for(const [a,c,y,h,n,k] of q.clerestories??[]){
    const l=a+.183,r=c-.183,v=h-.249
    const tex=elevationUV(24,w.p.salt+n,1,n)
    b.face('urbanGlass',0x363532,pos(l,y),pos(r,y),pos(r,v),pos(l,v),tex,[.55,.55,.821,.821])
    band(a,l,y,h,.091,-.292,bronze)
    band(r,c,y,h,.091,-.292,bronze)
    band(l,r,v,h,.087,-.292,bronze)
    band(l,r,y-.045,y+.06,.085,-.11,oxide)
    if(b.level>=2)continue
    for(let j=0;j<=n;j++){
      const u=l+(r-l)*j/n
      band(u-.021,u+.021,y,v,.054,-.066,oxide,false,w.close)
    }
    for(let j=1;j<=k;j++){
      const t=y+(v-y)*j/k
      band(l,r,t-.026,t+.026,.066,.004,oxide,false,w.close)
    }
  }
}

export function streetTrim(w,q){
  const {p,b,band,poly}=w
  if(q.fascia){
    const [a,c,y,h,tone]=q.fascia
    band(a,c,y,h,.083,-.113,tone)
    if(!b.level)for(const v of [y,h])band(a,c,v-.031,v+.031,.129,.071,p.frame)
  }
  if(q.awning){
    const [a,c,y,h,z]=q.awning,t=0x303037
    poly([[a,y,z],[c,y,z],[c,h,0],[a,h,0]],t,0,'paint')
    poly([[a,y,0],[c,y,0],[c,y,z],[a,y,z]],shade(t,.75),0,'paint')
    poly([[a,y,z],[a,h,0],[a,y,0]],t,0,'paint')
    poly([[c,y,0],[c,h,0],[c,y,z]],t,0,'paint')
    band(a,c,y-.213,y,z+.011,z-.044,t)
  }
  if(q.plinth&&w.close){
    const [,c,y,tone]=q.plinth
    for(const [type,u,width,sill] of q.portals??[]){
      if(type==='display'&&Math.abs(sill-y)<.289&&u<c)
        band(u-width*.5-.023,u+width*.5+.023,y-.072,y+.073,.072,-.03,shade(tone,.631))
    }
  }
}

function plate(w,u,y,z,text,width,height,ink,bg){
  const [x,,v]=w.pos(u,y,z)
  w.b.at(x,y,v,w.e.yaw,()=>w.b.label(text,0,0,0,width,height,ink,bg,'shopfront'))
}

export function fasciaSigns(w,q,units,frames){
  if(w.b.level>=2)return
  for(const t of units??[]){
    if(!tenant(t)&&!t.number&&(!named(t)||q.inscriptions))continue
    const lights=frames.filter(f=>Math.abs(f.u-t.t)<=t.w*.55&&f.sill<t.grade+2.05)
    if(!lights.length)continue
    const door=lights.find(f=>f.door)
    const nearest=lights.reduce((a,c)=>Math.abs(a.u-t.t)<Math.abs(c.u-t.t)?a:c)
    const f=door||nearest
    if(named(t)&&(tenant(t)||!q.inscriptions)){
      const name=t.label.name
      const width=Math.min(t.w*.804,Math.max(1.383,name.length*.163),5.4)
      const height=.31
      const y=f.head+.249,z=.103
      const left=f.u-width*.5-.086,right=f.u+width*.5+.086
      const [sign=0x343733,ink=0xf3efe4]=t.sign??[]
      w.band(left,right,y-.213,y+.213,z,-.021,sign)
      plate(w,f.u,y,z+.009,name,width,height,ink,sign)
    }
    if(t.number){
      const x=f.l-.212,y=t.grade+1.708
      w.band(x-.147,x+.147,y-.114,y+.114,.093,.001,0x403b31)
      plate(w,x,y,.099,String(t.number),.227,.154,0xe8dccc,0x403b31)
    }
  }
}

function pilasters(w,record){
  const [points,y,h,width,z,flutes]=record,{band,p}=w
  const detail=w.close,body=p.body,trim=p.trim
  const inset=shade(body,.684)
  for(const u of points){
    const l=u-width*.5,r=u+width*.5
    band(l,r,y,h,z,-.012,body)
    if(flutes){
      band(l-.042,r+.042,y-.034,y+.107,z+.045,z-.024,trim)
      band(l-.037,r+.037,h-.128,h+.018,z+.031,z-.024,body)
      if(!detail)continue
      const pitch=width/flutes
      for(let j=1;j<flutes;j++){
        const t=l+j*pitch
        w.poly([[t-.029,y+.107,z],[t,y+.107,z+.032],[t,h-.128,z+.032],[t-.029,h-.128,z]],inset)
        w.poly([[t,y+.107,z+.032],[t+.029,y+.107,z],[t+.029,h-.128,z],[t,h-.128,z+.032]],trim)
      }
    }else{
      for(const [lo,hi,dx,d,tone] of [
        [h-.152,h,.12,.13,trim],[h,h+.378,.14,.15,body],
        [h+.378,h+.505,.19,.21,trim],[h+.505,h+.98,.41,.34,body],
        [h+.98,h+1.172,.47,.437,trim],[h+1.172,h+1.555,.641,.486,body]
      ])band(l-dx,r+dx,lo,hi,z+d,-.021,tone)
    }
  }
}

// The cast infill has two rows of dentils above a dark panel.
// Preserve that pattern at walking distance without stamping a photo.
function panelOrnament(w,l,r,y,h,z){
  const {p,band,poly,fill}=w
  const shadow=shade(p.body,.179),relief=shade(p.body,.611)
  const t=y+(h-y)*.631
  band(l,r,y,h,z*.52,.01,shadow)
  for(const v of [y,t,h-.068])band(l,r,v,v+.068,z,.046,p.body)
  if(!w.close)return
  for(let j=0;j<4;j++){
    const u=l+(j+.5)*(r-l)/4,a=(r-l)/9,m=y+.316
    poly([[u-a,m],[u,y+.129],[u+a,m],[u,t-.05]],relief,z*.712,'paint')
    for(const s of [-1,1]){
      const a=u+s*.094
      poly([[u,m-s*.101],[a,m],[u,m+s*.115]],p.body,z*.912,'paint')
    }
    fill(u-.022,u+.022,y+.111,t-.058,z*.974,p.trim,'paint')
  }
  for(const v of [t+.118,h-.161]){
    const pitch=(r-l)/13
    for(let i=0;i<13;i++){
      const u=l+(i+.5)*pitch
      fill(u-pitch*.331,u+pitch*.331,v,v+.071,z*.925,p.trim,'paint')
    }
  }
}

export function relief(w,q,l,r){
  const {b,p,band,fill}=w
  const pale=p.trim,dark=shade(q.body,.712),deep=shade(q.body,.387)
  for(const [mode,left,right,y,projection] of q.profiles??[]){
    const a=Math.max(l,left),c=Math.min(r,right)
    if(c-a<.05)continue
    const cornice=mode==='cornice'
    const h=cornice?.161:.047
    band(a,c,y-h,y+h,projection,-.012,pale,true,b.level<2)
    if(b.level>=2)continue
    if(cornice){
      band(a,c,y+h,y+h+.079,projection+.061,-.01,p.body)
      band(a,c,y-h-.119,y-h,projection*.56,-.02,dark)
    }
  }
  if(b.level>=2)return
  if(q.piers)pilasters(w,q.piers)
  if(q.aprons){
    const [courses,z,lip]=q.aprons
    const panels=shade(q.body,.774)
    for(let j=1;j<courses.length;j++){
      const row=q.rows[courses[j]][1],prev=q.rows[courses[j-1]][1]
      for(let i=0;i<row.length;i++){
        const [x,width,,y]=row[i],h=prev[i][2]-.085
        const a=x-width*.532,c=x+width*.532
        band(a,c,y+.012,h,z,0,panels,false)
        band(a,c,y+.054,y+.183,z+.024,0,dark,false)
        band(a,c,h-.157,h,lip,0,panels,false)
      }
    }
  }
  for(const [a,c,y,h] of q.cartouches??[]){
    const u=(a+c)*.5
    band(u-.516,u+.516,y,h,.021,.004,dark)
    band(u-.516,u+.516,h-.111,h,.085,.018,deep)
    for(const left of [a,c-.364]){
      fill(left,left+.364,y,h,.017,deep,'paint')
      if(w.close)for(let i=0;i<3;i++){
        const t=y+.061+i*.178
        w.poly([[left+.066,t+.089],[left+.18,t],[left+.317,t+.089],[left+.18,t+.178]],p.body,.029,'paint')
      }
    }
  }
  if(q.spandrels){
    const [y,h,projection]=q.spandrels
    const row=q.rows.find(([,parts])=>parts[0][2]>h&&parts[0][2]<h+.51)
    for(const [x,width] of row?.[1]??[])panelOrnament(w,x-width*.513,x+width*.513,y,h,projection)
  }
  if(q.ribbed){
    const [a,c,y,h,pitch]=q.ribbed
    band(a,c,y,h,.139,-.004,p.body)
    for(let i=a;i<c;i+=pitch)band(i,i+.063,y,h,.232,.138,pale,false)
  }
  for(const [u,y,width,height,d,text] of q.inscriptions??[]){
    const name=text||p.title?.toUpperCase()
    if(!name||u<=l||u>=r)continue
    plate(w,u,y,d,name,clamp(width,.3,r-l),height,deep.getHex(),null)
  }
}
