import {shade} from '../mesh.js'
import {clamp,hash} from './world.js'
import {recess} from './architecture-recess.js'
import {roomDepth} from './architecture-public-plan.js'
import {plateUV} from './architecture-plate.js'

const shadow=0x292c2d,weather=0x424443,grey=0x777a78,metal=0xaaa99f
const chalk=0xece9df,bronze=0x805438,wood=0xb58356,glass=0x718792

export function field(b,l,r,a,h,z,c,id='paint',ao){
  if(r-l<.001||h-a<.001)return
  let uv
  if(id==='siding')uv=[a/3.4,l/2.4,a/3.4,r/2.4,h/3.4,r/2.4,h/3.4,l/2.4]
  else if(id==='batten'||id==='archBrick'||id==='archBlock')uv=[l,a,r,a,r,h,l,h]
  b.face(id,c,[l,a,z],[r,a,z],[r,h,z],[l,h,z],uv,ao)
}
export function plate(b,l,r,a,h,z,c){
  if(r-l>.001&&h-a>.001)b.face('balustrade',c,[l,a,z],[r,a,z],[r,h,z],[l,h,z],plateUV)
}
export function sill(b,x,y,w,h,d,c,z=.051){
  if(w<=.002||h<=.002||d<=.002)return
  if(!b.level)b.box(x,y,z,w,h,d,c,'paint',.755)
  else field(b,x-w*.5,x+w*.5,y-h*.5,y+h*.5,z+d*.5,c)
}

// Real reveals around a shallow lobby. Clip depth to the footprint before
// adding the back wall, lit ceiling and joinery. Leave the doors shut at
// the surveyed pedestrian collision plane.
export function room(b,l,r,a,h,d,p,books){
  const warm=p.old||p.material==='batten'||p.material==='siding'
  const ceiling=warm?0xc19b71:0xd7d8d1
  const glow=books?.135:.097
  const wall=warm?0xc39a73:0xc5c5bb
  const floor=books?0x68625d:0x7e786f
  const shadeBack=shade(wall,glow)
  field(b,l,r,a,h,-d,shadeBack,'archLantern',[.528,.528,.812,.812])
  b.face('paint',floor,[l,a,.038],[r,a,.038],[r,a,-d],[l,a,-d],null,[.463,.467,.363,.367])
  b.face('archLantern',shade(ceiling,glow+.028),[l,h,-d],[r,h,-d],[r,h,.04],[l,h,.04])
  b.face('paint',wall,[l,a,.04],[l,a,-d],[l,h,-d],[l,h,.04],null,[.592,.342,.379,.618])
  b.face('paint',wall,[r,a,-d],[r,a,.04],[r,h,.04],[r,h,-d],null,[.336,.582,.604,.366])
  if(b.level>1||b.level&&!books&&!p.branch||d<.467)return
  const n=Math.max(1,Math.round((r-l)/2.311))
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n,m=.356
    const y=h-.032
    b.face('archLantern',0xffeac9,[x-m,y,-.67*d],[x+m,y,-.67*d],
      [x+m,y,-.59*d],[x-m,y,-.59*d])
  }
}

const bindings=[0x9b402e,0xbda339,0x548a82,0xd3cab7,0x506786,0x773931,0xcd7538,0xc3b598,0x413f3c]
export function shelves(b,l,r,a,h,d,p){
  if(d<.897||r-l<.628||h-a<1.049)return
  const rows=clamp(Math.floor((h-a-.266)/.34),2,6)
  const y0=a+.147,top=y0+rows*.337
  const n=Math.min(5,Math.max(1,Math.round((r-l)/1.11)))
  const dx=(r-l)/n
  const seed=hash(Math.round(25*l),Math.round(23*a),p.seed)
  field(b,l,r,y0,top,-d+.027,shade(0x4b3827,.15),'archLantern')
  for(let j=0;j<=rows;j++){
    const y=y0+j*.337
    b.box((l+r)/2,y,-d+.184,r-l,.024,.304,shade(wood,.543))
  }
  for(let k=0;k<=n;k++)b.box(l+dx*k,(top+y0)*.5,-d+.175,.034,top-y0+.091,.324,bronze)
  if(b.level){
    // Keep alternating colour and a warm edge on book stacks in a
    // neighbouring block without the cost of individual spines there.
    if(b.level===1)for(let j=0;j<rows;j++){
      const y=y0+.013+j*.337
      const count=Math.max(5,Math.round((r-l)/(p.branch?.138:.242))),step=(r-l-.018)/count
      for(let i=0;i<count;i++){
        const u=l+.012+step*i,code=hash(i,j,seed)
        const c=bindings[code%bindings.length]
        field(b,u,u+step-.009,y,y+.211+(code>>>7)%7*.009,-d+.224,shade(c,.182),'archLantern')
        if(p.branch&&code%4===0)field(b,u,u+step-.009,y+.046,y+.061,-d+.227,shade(chalk,.223),'archLantern')
      }
    }
    return
  }
  for(let k=0;k<n;k++)for(let j=0;j<rows;j++){
    let u=l+dx*k+.024
    const y=y0+.012+j*.337,stop=u+dx-.05
    for(let t=0;t<24&&u+.072<stop;t++){
      const code=hash(k*71+t,j,seed)
      const w=Math.min(stop-u,.043+(code%39)*.0011)
      const height=.181+(code>>>6)%11*.0091
      const front=-d+.217+(code>>>11)%14*.005
      const c=bindings[(code>>>16)%bindings.length]
      field(b,u,u+w-.004,y,y+height,front,shade(c,.238),'archLantern')
      if(code%5===0)field(b,u,u+w-.004,y+.042,y+.057,front+.003,shade(chalk,.22),'archLantern')
      u+=w
    }
  }
}

function welcome(b,l,r,a,h,d,p){
  if(b.level>1||d<.897||r-l<1.42)return
  const centre=(l+r)*.5
  const width=Math.min(r-l-.254,2.74)
  const accent=shade(p.accent,.189)
  field(b,centre-width*.5,centre+width*.5,a+.054,a+.967,-d+.071,accent,'archLantern')
  const middle=centre+width*.186
  if(b.level&&!p.branch){
    field(b,middle-width*.21,middle+width*.21,a+.006,a+.916,-d+.557,shade(wood,.163),'archLantern')
    field(b,middle-width*.23,middle+width*.23,a+.914,a+.978,-d+.574,shade(chalk,.24),'archLantern')
    return
  }
  if(d>=1.434){
    b.box(middle,a+.497,-d+.536,width*.436,.993,.406,shade(wood,.414))
    b.box(middle,a+1.029,-d+.519,width*.45,.067,.489,shade(chalk,.492))
    b.box(middle,a+1.144,-d+.51,.077,.208,.044,shadow)
    b.box(middle,a+1.311,-d+.51,.395,.234,.049,weather)
  }
  const z=-d+.063,y=Math.min(a+1.617,h-.34)
  for(let i=-1;i<=1;i++){
    const x=centre+i*.317
    field(b,x-.129,x+.129,y-.172,y+.172,z,shade(chalk,.136),'archLantern')
    field(b,x-.126,x+.126,y+.078,y+.166,z+.002,accent,'archLantern')
    if(i===0)continue
    for(let q=0;q<3;q++)field(b,x-.095,x+.081,y-.062*q,y+.017-.062*q,z+.002,shade(weather,.221),'archLantern')
  }
}

export function lobby(b,m,e,p,l,r,a,h,door=false){
  const w=r-l
  if(w<.696||h-a<.805)return
  const shelvesInside=!door&&p.use==='library'
  const depth=Math.max(.057,roomDepth(m,e,l+.031,r-.031))
  room(b,l,r,a,h,depth,p,shelvesInside)
  if(shelvesInside)shelves(b,l+.096,r-.096,a,h,depth,p)
  else welcome(b,l,r,a,h,depth,p)
  const c=(l+r)*.5
  const top=Math.min(h-.056,a+2.235)
  const frame=p.old?p.trim:weather
  const count=clamp(Math.round(w/(p.old?.81:1.365)),1,14)
  if(depth<.25){
    b.face('housePane',glass,[l,a,.014],[r,a,.014],[r,h,.014],[l,h,.014],[0,0,1,0,1,1,0,1])
  }else field(b,l,r,a+.012,h-.012,.006,glass,'balustrade')
  for(const edge of [l,r])sill(b,edge,(a+h)*.5,.102,h-a+.089,.153,frame,.051)
  sill(b,c,h-.037,w,.083,.141,frame,.047)
  sill(b,c,a+.029,w,.064,.163,p.old?bronze:metal,.051)
  if(door||h>top+.402)sill(b,c,top,w,.081,.138,frame,.048)
  if(door){
    const span=Math.min(1.893,w-.115)
    const height=top-a
    for(const side of [-1,0,1]){
      const x=c+side*span*.5
      sill(b,x,a+height*.5,.062,height,.089,frame,.058)
      if(side===0)continue
      if(w>span+2.96){
        const post=c+side*(span+w)*.25
        sill(b,post,(a+h)*.5,.069,h-a,.121,frame,.057)
      }
      sill(b,c+side*span*.25,a+.114,span*.5-.021,.132,.075,metal,.05)
      if(b.level)continue
      if(p.old||p.use==='hall'||p.use==='chapel'){
        const u=c+side*.108
        b.pipe([u,a+.763,.177],[u,a+1.321,.177],.017,metal,'paint',.017,7,true)
        for(const y of [.81,1.277])b.pipe([u,a+y,.081],[u,a+y,.178],.014,metal,'paint',.014,6,false)
      }
    }
    if(!b.level){
      const count=2*Math.round(w/.254)
      for(let i=0;i<count;i++){
        const x=l+(i+.5)*w/count
        field(b,x-.024,x+.024,a+.996,a+1.038,.027,0xb8c2ba)
      }
      if(p.use==='library'||p.use==='arts'){
        b.box(c,top+.029,.132,span*1.004,.128,.155,frame)
        b.box(c,top+.051,.231,.249,.067,.053,shadow)
      }
    }
  }else{
    for(let i=1;i<count;i++)sill(b,l+w*i/count,(a+h)*.5,.054,h-a,.102,frame,.049)
    if(p.old)sill(b,c,a+(h-a)*.52,w,.071,.149,frame)
  }
}
// A projecting sign belongs to the doorway. It never gets repeated
// for every facade segment in a multi-wing complex.
export function identity(b,p,x,y,z,w,h,colour=p.accent,ink=chalk,plate=true){
  if(!p.name||w<1.039||h<.161||b.level>1)return
  const two=p.other&&p.other!==p.name&&h>.392
  if(plate){
    b.box(x,y,z-.039,w,h,.083,shade(colour,.741),'paint',.714)
    field(b,x-w*.5,x+w*.5,y-h*.5,y+h*.5,z+.005,colour)
  }
  if(b.level&&h<.319)return
  const line=(s,v,k)=>{
    if(!s)return
    b.label(s,x,v,z+.017,Math.min(w*.978,.619*k*s.length+.114),k,ink,colour,'vinyl')
  }
  const size=clamp(w*1.832/Math.max(8,p.name.length),.139,h*(two?.487:.829))
  line(p.name,y+(two?.185*h:0),size)
  if(two)line(p.other,y-h*.23,Math.min(h*.367,size*.882))
}
export function canopy(b,e,p,t,w,y,depth,bounds){
  if(depth<.537||b.level>1)return
  const frame=p.old?p.trim:p.accent
  const col=shade(frame,.933)
  const l=t-w*.5,r=t+w*.5
  b.box(t,y+.044,depth*.5,w,.102,depth,frame,'paint',.646)
  b.box(t,y+.102,depth*.5,w+.032,.024,depth+.019,grey)
  b.box(t,y-.037,depth,w+.071,.206,.067,col)
  b.face('paint',p.old?chalk:metal,[l,y-.015,.014],[r,y-.015,.014],[r,y-.015,depth],[l,y-.015,depth])
  recess(b,bounds,t,y-.167,w,.452,depth*.628,.621)
  if(b.level)return
  const count=clamp(Math.ceil(w/2.922),2,6)
  for(let i=0;i<count;i++){
    const x=l+.154+(w-.308)*i/(count-1)
    b.box(x,y-.056,depth*.5,.074,.109,depth-.025,shade(frame,.628))
    b.box(x,y-.176,.079,.097,.281,.089,frame)
    if(depth>1.086&&p.old){
      b.pipe([x,y-.598,.042],[x,y-.061,depth*.824],.028,frame,'paint',.033,5,false)
    }
  }
  for(let u=l+.342;u<r-.077;u+=.739)b.box(u,y-.026,depth*.5,.028,.031,depth-.025,grey)
  const top=y-.073
  for(const sign of [-1,1]){
    const x=t+sign*w*.187
    b.box(x,top,.537*depth,.277,.032,.144,grey)
    b.box(x,top-.019,.537*depth,.24,.008,.119,0xffe9bb,'archLantern')
  }
}

function timberDoor(b,x,y,width,height,p){
  const frame=p.old?0xe9e4d8:p.trim,centre=x,leaf=width*.5-.058
  const top=y+height
  field(b,x-width*.5,x+width*.5,y,top,.021,shadow)
  for(const side of [-1,1]){
    const u=centre+side*(leaf*.5+.009)
    b.box(u,y+height*.5,.051,leaf-.009,height-.068,.051,bronze)
    if(!b.level){
      for(let i=0;i<6;i++){
        const x=u+(i-2.5)*leaf/6
        field(b,x-leaf*.076,x+leaf*.076,y+.078,top-.076,.084,
          shade(wood,.497+.22*(hash(i,side,p.seed)%9)*.094))
      }
      b.box(u,y+.123,.106,leaf,.144,.029,metal)
      const d=centre+side*.113
      b.box(d,y+1.019,.105,.077,.286,.031,weather)
      b.pipe([d,y+.928,.177],[d,y+1.104,.177],.011,metal,'paint',.011,7,true)
      for(const j of [.934,1.093])b.pipe([d,y+j,.126],[d,y+j,.173],.012,metal,'paint',.012,7,false)
    }
    sill(b,x+side*width*.5,y+height*.5,.115,height+.081,.197,frame,.076)
  }
  sill(b,x,top,width+.178,.13,.221,frame,.089)
  sill(b,x,top+.092,width+.309,.067,.274,frame,.092)
}

// Fit one complete unit between adjacent wall bays. No canopy posts or
// board feet are introduced onto the through path or into a traffic lane.
export function entry(b,m,e,p,l,r,y,h,bounds){
  const t=(l+r)*.5,w=r-l
  const oldDoors=p.old&&(p.use==='chapel'||p.use==='hall')
  const margin=oldDoors?.212:.083
  const width=Math.max(.81,Math.min(oldDoors?1.857:7.716,w-margin*2))
  const head=Math.min(h-.118,y+(oldDoors?2.19:p.branch?3.587:2.736))
  const x0=t-width*.5,x1=t+width*.5
  if(head-y<1.612)return false
  const wall=(a,c,low,high)=>field(b,a,c,low,high,0,p.body,p.material,[.675,.676,.839,.839])
  wall(l,x0,y,h);wall(x1,r,y,h);wall(x0,x1,head,h)
  if(oldDoors)timberDoor(b,t,y,width,head-y,p)
  else lobby(b,m,e,p,x0,x1,y,head,true)
  const lintel=head+.142
  const footprint=Math.min(e.w-2*Math.abs(t)-.099,w+.493)
  const deep=p.door.room
  const high=h-lintel>.544
  const over=Math.min(lintel,h-.236)
  const depth=Math.min(deep,oldDoors?.783:p.use==='hall'?1.207:1.742)
  if(over-y>2.179&&depth>.537)canopy(b,e,p,t,footprint,over,depth,bounds)
  if(high){
    const allowance=Math.min(h-over-.374,.735)
    const ink=p.old?shadow:chalk,back=p.old?chalk:p.accent
    const size=clamp(Math.max(2.631,p.name.length*.151),1.8,Math.max(1.8,footprint))
    if(allowance>.167)identity(b,p,t,over+.176+allowance*.5,.093,size,allowance,back,ink)
  }else{
    const yLabel=y+Math.min(head-y-.239,2.098)
    identity(b,p,t,yLabel,.217,Math.min(4.298,width-.087),.292)
  }
  if(!b.level){
    b.box(t,y-.009,.09,width+.215,.074,.323,0x87847e,'paint',.658)
    if(width>1.37){
      b.box(t,y+.033,.173,width*.883,.017,.027,0x373633)
      b.box(t,y+.033,.219,width*.883,.017,.027,0x373633)
    }
    recess(b,bounds,t,head,width,.159,.28,.57)
  }
  return true
}
