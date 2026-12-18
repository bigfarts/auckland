import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {facade} from './architecture-survey-wall.js'
import {schoolEntries,schoolDoorHints} from './school-grounds-data.js'

// A staircase establishes a walkable opening only if its measured normal
// and landing meet this edge. A tagged OSM entrance is a visual hint and
// must not carve a passage through an unrelated wing or through a court.
export function entries(id,e,visual=false){
  const rows=(visual?schoolDoorHints:schoolEntries)[id]
  if(!rows)return []
  const out=[]
  for(const [x,z,nx,nz,width,y] of rows){
    if(e.nx*nx+e.nz*nz<.946)continue
    const u=(x-e.x)*e.nz-(z-e.z)*e.nx
    const h=(x-e.x)*e.nx+(z-e.z)*e.nz
    if(u<.21||u>e.w-.21||Math.abs(h)>(visual?1.6:1.83))continue
    out.push({u,h,y,width})
  }
  return out.sort((a,b)=>a.u-b.u)
}

// Model a curved parapet as masonry with a coping return, including the
// back face visible from adjoining wings. All dimensions follow the bay.
function crest(w,a,y,rise,span,depth,base,front){
  const {p,b,poly,bar,far}=w
  const path=[[0,1],[.061,.996],[.128,.982],[.174,.951],[.214,.906],[.235,.867],
    [.238,.843],[.313,.84],[.318,.793],[.36,.738],[.416,.697],[.473,.664],
    [.536,.647],[.606,.642],[.62,.602],[.635,.557],[.687,.493],[.77,.424],
    [.841,.401],[.93,.383],[1,.38]]
  const half=(far?path.filter((q,i)=>!i||i===path.length-1||i%3===1):path)
  const points=[...half.slice(1).reverse().map(([u,t])=>[-u,t]),...half]
    .map(([u,t])=>[a+u*span*.5,y+t*rise])
  const back=front-depth
  for(let i=1;i<points.length;i++){
    const [l,m]=points[i-1],[r,n]=points[i]
    poly([[l,base],[r,base],[r,n],[l,m]],p.body,front)
    if(!far){
      poly([[r,base],[l,base],[l,m],[r,n]],p.body,back)
      poly([[l,m,front],[r,n,front],[r,n,back],[l,m,back]],p.trim,0,'paint')
    }
    if(!b.level){
      // Match the offsets at both ends. A single curve carries both
      // courses, avoiding tiny z-fights on the near-vertical returns.
      poly([[l,m-.179],[r,n-.179],[r,n-.087],[l,m-.087]],p.trim,front+.03,'paint')
    }
    if(!far)bar(l,m,r,n,front,.109,p.trim)
  }
  for(const s of [-1,1]){
    const [u,t]=s<0?points[0]:points.at(-1)
    const f=s>0?front:back,g=s>0?back:front
    poly([[u,base,f],[u,base,g],[u,t,g],[u,t,f]],p.body)
  }
}

function niche(w,u,v,width,rise,offset){
  const {fill,bar,far}=w
  const m=v-rise+width*.5
  const a=u-width*.5,r=u+width*.5
  const n=far?6:12
  // Blind recesses project only a few centimetres and have a bevel.
  const point=(i,d)=>{
    const t=i*Math.PI/n,k=width*.5+d
    return [u-Math.cos(t)*k,m+Math.sin(t)*k]
  }
  fill(a,r,v-rise,m,offset+.012,0x746e61,'paint')
  for(let i=0;i<n;i++){
    const p=point(i,0),q=point(i+1,0)
    w.poly([[u,m],q,p],0x776f61,offset+.012,'paint')
    w.poly([p,q,point(i+1,.092),point(i,.092)],w.p.trim,offset+.039,'paint')
  }
  if(!far)bar(a-.081,v-rise,r+.081,v-rise,offset+.062,.095,w.p.trim)
}

// A walkable loggia requires multiple surveyed thresholds and an upper
// setback. Estimate intermediate piers from the repeated entrance span.
// The arcade extends inward to the rear vestibule, leaving each measured
// public landing clear. The stairs own all walking heights and railings.
export function loggia(b,e,p,portals,top,foot){
  if(portals.length<2||e.w<7)return false
  const main=portals.reduce((a,c)=>a.width>=c.width?a:c)
  if(portals.some(q=>Math.abs(q.y-main.y)>.23)||top-main.y<2.76)return false
  const inset=-main.h,width=e.w,h=top-main.y
  const w=facade(b,e,p,inset)
  const wall=facade(b,e,{...p,body:shade(p.body,.61).getHex(),trim:shade(p.trim,.68).getHex()},inset+2.26)
  const {pos,fill,poly,band,window}=w
  const spacing=p.spacing||clamp(h*.86,2.416,3.566)
  const bays=[]
  for(let i=0;i<portals.length;i++){
    const q=portals[i],next=portals[i+1]
    bays.push({...q,portal:true,main:q===main})
    if(!next)continue
    const gap=next.u-q.u
    const count=clamp(Math.round(gap/spacing),1,24)
    const pad=(a,b)=>Math.max(0,(a.width-b)*.45)
    const wing=gap/count*.662
    const l=q.u+pad(q,wing),r=next.u-pad(next,wing)
    for(let j=1;j<count;j++)bays.push({u:l+(r-l)*j/count,y:main.y,width:wing})
  }
  const height=main.y+.012
  const last=width-.107
  let end=0
  // Project the pediment and its piers together beyond the drip rail.
  // Locate both returns between the openings, including on oblique or
  // asymmetrical surveys. Never let a roof edge cross the arch head.
  const focus=bays.findIndex(q=>q.main)
  const limit=focus>1&&focus+2<bays.length?1:0
  const shoulder=(i,side)=>{
    const q=bays[i],next=bays[i+side]
    const u=q.u+side*q.width*.5
    return next?(u+next.u-side*next.width*.5)*.5:clamp(u+side*.27,0,width)
  }
  const L=shoulder(focus-limit,-1),R=shoulder(focus+limit,1)
  const span=R-L,mid=(L+R)*.5
  const front=p.curved&&span>3.5?Math.max(.12,inset+.176):0
  function pier(l,r){
    const points=[l,...[L,R].filter(q=>q>l&&q<r),r]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],c=points[i],t=(a+c)*.5
      const d=t>L&&t<R?front:0
      fill(a,c,foot,top,d)
      if(a>.15&&c<width-.15){
        band(a-.037,c+.037,height-.118,height+.363,d+.071,d-.221,0x84796b)
        if(!b.level)band(a-.042,c+.042,height+.343,height+.423,d+.093,d-.03,0xbbb09d)
      }
    }
  }
  fill(0,width,foot,height,-.011,0x80766a,'rock')
  if(front){
    fill(L,R,foot,height,front-.02,0x827766,'rock')
    b.face('path',0x928e82,pos(L,height,front),pos(R,height,front),pos(R,height,0),pos(L,height,0))
    for(const u of [L,R]){
      const d=u===R?front:0,t=front-d
      poly([[u,foot,d],[u,foot,t],[u,top+.35,t],[u,top+.35,d]])
    }
  }
  b.face('path',0xa7a49c,pos(0,height,0),pos(width,height,0),pos(width,height,-2.29),pos(0,height,-2.29))
  b.face('paint',0xb3aa97,pos(0,top,-2.29),pos(width,top,-2.29),pos(width,top,.17))
  b.face('paint',0xb3aa97,pos(0,top,-2.29),pos(width,top,.17),pos(0,top,.17))
  for(let i=0;i<bays.length;i++){
    const q=bays[i],side=!i||i===bays.length-1,focus=q.main
    const l=Math.max(end+.113,q.u-q.width*.5)
    const r=Math.min(last,q.u+q.width*.5)
    if(r-l<.57)continue
    const span=r-l
    const cap=focus?top-.098:top-(side?.224:.563)
    const raised=front&&q.u>L&&q.u<R
    const offset=raised?front:0,crown=raised?top+.481:top
    const rise=Math.min((cap-height)*.52,span*.51)
    pier(end,l)
    window(l,r,height,cap,{top:crown,rise,depth:offset+(focus?.726:.588),edge:focus?.198:.076,open:true,offset})
    const a=i?Math.max(0,(q.u+bays[i-1].u)*.5):0
    const c=i===bays.length-1?width:(q.u+bays[i+1].u)*.5
    const m=(a+c)*.5,d=Math.min((c-a)*.612,focus?2.22:1.615)
    wall.fill(a,m-d*.5,height,top)
    wall.fill(m+d*.5,c,height,top)
    wall.window(m-d*.5,m+d*.5,height,Math.min(top-.276,height+2.414),
      {top,sill:q.portal?height:height+.717,door:q.portal,seed:p.salt+i})
    if(!w.far){
      const seat=cap-rise
      for(const x of [l-.124,r+.124]){
        band(x-.209,x+.209,seat-.135,seat,offset+.123,-.352,p.trim)
        if(!b.level){
          band(x-.163,x+.163,height,height+.397,offset+.139,-.504,0x8b8371)
          band(x-.167,x+.167,seat-.202,seat-.135,offset+.104,-.237,0x948976)
        }
      }
    }
    end=r
  }
  pier(end,width)
  // Deck underside and ends meet the survey outline at the eaves.
  for(const u of [0,width]){
    const d=u?-2.265:inset,m=u?inset:-2.265
    poly([[u,foot,d],[u,foot,m],[u,top,m],[u,top,d]])
  }
  poly([[0,top,0],[width,top,0],[width,top,inset],[0,top,inset]],0x76654b,0,'paint')
  if(front){
    const peak=p.pediment*h,f=front+.041
    crest(w,mid,top-.163,peak,span,.499,top+.194,f)
    fill(L,R,top-.018,top+.196,f-.014)
    niche(w,mid,top+peak*.682,span*.112,peak*.283,f)
    for(const s of [-1,1])niche(w,mid+s*span*.29,top+peak*.404,span*.069,peak*.205,f)
  }
  if(!w.far)for(const [a,c] of front?[[-.04,L],[R,width+.04]]:[[-.04,width+.04]]){
    band(a,c,top-.114,top+.032,inset+.048,inset-.118,0x513f36)
    if(!b.level)for(let u=a+.37;u<c;u+=.7){
      band(u-.048,u+.048,top-.177,top-.055,inset-.187,.014,0x645348)
    }
  }
  return true
}

// The front parapet on a photographed projecting cross gable. Position
// comes from its two eaves and the LiDAR ridge, independent of bearing.
export function crossGable(w,base,low,high,l,r,ridge,p){
  const width=r-l,peak=high-low,centre=(l+r)*.5
  if(!p.curved||width<6||width>22||peak<1.1||peak>6)return false
  if(Math.abs(ridge-centre)>width*.252||low-base<4.2)return false
  const inward=p.axis.nx*w.e.nz-p.axis.nz*w.e.nx
  const facing=p.axis.nx*w.e.nx+p.axis.nz*w.e.nz
  if(Math.abs(inward)>.25||facing<.925)return false
  const u=(p.axis.cx-w.e.x)*w.e.nz-(p.axis.cz-w.e.z)*w.e.nx
  const sign=u>centre?1:-1
  const h=(low-base)*.5
  for(let row=0;row<2;row++){
    const y=base+row*h,top=y+h
    const aperture=(centre+sign*width*.228)
    const bay=centre-sign*width*.191
    const out=[
      {u:aperture,w:Math.min(2.1,width*.16),rise:.934,sill:y+.726,cap:top-.566},
      {u:bay,w:width*.273,rise:0,sill:y+1.068,cap:y+h*.603}
    ].sort((a,b)=>a.u-b.u)
    let end=l
    for(const q of out){
      const a=q.u-q.w*.5,c=q.u+q.w*.5
      w.fill(end,a,y,top)
      w.window(a,c,y,q.cap,{top,sill:q.sill,rise:q.rise,depth:.236,seed:p.salt+row,lights:3})
      if(!q.rise){
        const line=q.cap+.193
        w.band(a-.382,c+.382,line-.141,line,row?.926:.477,-.04,0xb8ac92)
        if(row){
          const d=1.41,t=line+.463
          w.poly([[a-.49,t,0],[a-.49,line,d],[c+.49,line,d],[c+.49,t,0]],p.tile,0,'panTiles')
          w.band(a-.49,c+.49,line-.127,line+.024,d+.05,d-.062,0x483832)
          if(!w.far)for(const x of [a,c])w.bar(x,q.cap-.687,x,line,.335,.082,0x453832)
        }
      }
      end=c
    }
    w.fill(end,r,y,top)
  }
  const height=peak*1.344
  crest(w,centre,low,height,width,.354,low,.039)
  niche(w,centre,low+height*.593,width*.135,height*.313,.039)
  for(const x of [l+.315,r-.315]){
    const y=low+height*.424
    w.band(x-.377,x+.377,base,y,.196,-.257,p.body)
    w.band(x-.478,x+.478,y-.177,y+.023,.286,-.344,p.trim)
    if(!w.far)w.band(x-.329,x+.329,y,y+.226,.226,-.261,p.body)
  }
  return true
}
