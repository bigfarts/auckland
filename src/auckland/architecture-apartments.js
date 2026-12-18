// The structural grid follows the surveyed face of each tower. Recess
// habitable bays inside the footprint so the roof, setback walls, footway
// and survey collision surface continue to meet at the same corners.
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {apartmentSpan} from './architecture-apartment-plan.js'

function plane(b,l,r,a,h,z,col,id='paint',base=.79,cap=.998){
  b.face(id,col,[l,a,z],[r,a,z],[r,h,z],[l,h,z],null,[base,base,cap,cap])
}
function returnWall(b,x,a,h,z,d,colour){
  b.face('paint',colour,[x,a,z],[x,a,d],[x,h,d],[x,h,z],null,[.48,.826,.925,.677])
}
function sill(b,l,r,y,z,d,col){
  b.face('paint',col,[l,y,d],[r,y,d],[r,y,z],[l,y,z],null,[.975,.975,.583,.583])
}
function soffit(b,l,r,y,z,d,col){
  b.face('paint',col,[l,y,z],[r,y,z],[r,y,d],[l,y,d],null,[.473,.473,.914,.914])
}

// Safety glass and a small stainless top rail. The lounge sits back
// beyond the outermost sun and weather protection slab.
function balcony(b,c,s,a,h,n,dy,seed){
  const {l,r,offset:z,salt,paint,columns}=c
  const w=r-l,d=.088,zGlass=.011
  const close=b.level===0
  const light=s.industrial||s.courtyard
  const fascia=light?s.wall:s.surround
  const room=close&&w>2.6
  const cap=s.rail
  elevation(b,l,a,r,h,z,5,salt,paint,n,columns,.468)
  returnWall(b,l,a,h,d,z,s.surround)
  returnWall(b,r,a,h,z,d,s.surround)
  soffit(b,l,r,h,z,d,s.industrial?s.warm:s.rails)
  const panes=Math.max(2,Math.round(w/1.333))
  const rib=w/panes
  for(let i=0;i<n;i++){
    const y=a+i*dy
    const front=y+(s.tall?.219:.257)
    const top=front+1.024
    const detail=close&&y<15.3
    const frame=detail||b.level===1&&y<8.5
    const feature=s.courtyard&&((i+(seed>>>8)+c.mark*3)%7===0)
    const privacy=(!s.industrial&&s.hand===0&&(i+salt)%7===2)||s.brick&&i%3===0
    plane(b,l,r,y-.011,front,d,feature?s.accent:fascia,'paint',.731)
    if(b.level<2){
      sill(b,l,r,front,z,d,0x8a857a)
      soffit(b,l,r,y-.011,z,d,s.industrial?s.warm:0xbab6aa)
    }else if(!i)sill(b,l,r,front,z,d,0x8a857a)
    if(y<1.87)continue
    // A panel stays below the rail even in low, narrow wings.
    const barrier=privacy?s.deep:0x88a4a8
    plane(b,l+.008,r-.008,front+.027,top,zGlass,barrier,privacy?'paint':'balustrade',.491,.868)
    if(b.level===2)continue
    plane(b,l,r,top-.022,top+.024,zGlass+.031,cap)
    if(close||y<7.5){
      plane(b,l,r,front,front+.046,zGlass+.012,s.metal)
      for(let j=1;j<panes;j++){
        const x=l+j*rib
        const cast=privacy||s.brick?.023:.011
        plane(b,x-cast,x+cast,front+.01,top,zGlass+.014,privacy?s.rail:s.rails)
      }
    }
    if(!frame)continue
    for(const x of [l+.046,r-.046]){
      plane(b,x-.023,x+.023,front+.018,top,zGlass+.027,cap)
    }
    const head=y+dy*.839
    plane(b,l,r,head-.023,head+.031,z+.021,s.metal)
    plane(b,l,r,front,front+.028,z+.071,s.rail)
    const x=l+w*.5
    plane(b,x-.039,x+.045,front,head,z+.066,s.metal)
    if(!room||privacy)continue
    if((salt+i)%5===0&&w>2.9){
      // Partly closed privacy screens give adjacent apartments a
      // different silhouette without a new wall material per suite.
      const screen=Math.min(w*.337,.971)
      const left=salt%3?r-screen-.023:l+.023
      const right=left+screen
      const height=y+dy-.061
      for(const y of [front+.032,height])plane(b,left,right,y-.027,y+.031,d-.017,s.metal)
      for(let j=0;j<8;j++){
        const xx=left+screen*(j+.5)/8
        plane(b,xx-.025,xx+.025,front+.025,height,d,s.industrial?s.warm:s.rail)
      }
    }else if(((salt+i*67)%13)<3){
      // Recessed balcony bench with a low back and angled bolster.
      const x=l+.791
      const far=z*.65
      const colour=[0x7e8382,0xb68661,0x667271,0xb7aa98][(salt+i)%4]
      plane(b,x-.591,x+.591,front+.19,front+.397,far+.134,0x68584d)
      sill(b,x-.598,x+.603,front+.398,far-.159,far+.144,0x9e8569)
      plane(b,x-.521,x+.521,front+.415,front+.736,far-.163,colour)
      for(const pos of [x-.539,x+.539]){
        plane(b,pos-.021,pos+.021,front,front+.223,far+.116,0x3e3b37)
      }
    }
  }
}

function bedroom(b,c,s,a,h,n,dy,seed){
  const {l,r,paint,offset:z,salt,columns,type}=c
  const w=r-l,picture=type==='picture'
  const transom=type==='landing'
  const wall=s.brick||s.courtyard
  elevation(b,l,a,r,h,z,picture?5:6,salt,paint,n,columns,.624)
  if(!b.level||transom){
    returnWall(b,l,a,h,0,z,s.surround)
    returnWall(b,r,a,h,z,0,s.surround)
  }
  if(b.level===2)return
  const close=b.level===0
  const centre=(l+r)*.5
  const offset=transom?.071:s.industrial?.088:.052
  const inside=w/columns
  const width=inside*(picture?.462:.371)
  for(let i=0;i<n;i++){
    const y=a+i*dy
    const detail=close&&y<11&&w>1.71
    const accent=s.courtyard&&(i+((seed>>>10)%4)+c.mark)%4===0
    if(accent){
      const length=Math.min(1.462,w*.56)
      const x=(i+c.mark)%2?r-length:l
      plane(b,x,x+length,y+.106,y+.262,.014,s.accent)
    }
    if(!detail&&!(transom||s.industrial&&y<8.5))continue
    if(transom){
      plane(b,l,r,y+.188,y+.247,.019,s.rails)
      plane(b,centre-.026,centre+.027,y+.188,y+dy,.012,s.metal)
      continue
    }
    for(let j=0;j<columns;j++){
      const x=l+inside*(j+.5),left=x-width,right=x+width
      const under=y+dy*(picture?.067:.264)
      const over=y+dy*(picture?.842:.812)
      const cap=wall?s.surround:s.metal
      const below=s.brick?0xb5a18d:cap
      plane(b,left-.039,right+.039,under-.069,under-.012,offset,below)
      sill(b,left-.039,right+.039,under-.012,z,offset,below)
      if(!detail)continue
      plane(b,left-.035,right+.033,over+.016,over+.056,offset,cap)
      soffit(b,left-.035,right+.033,over+.017,z,offset,cap)
      if(s.industrial||s.brick){
        returnWall(b,left,under,over+.029,offset,z,cap)
        returnWall(b,right,under,over+.029,z,offset,cap)
      }
      if(i===0&&s.industrial&&accent)plane(b,l,r,y+.35,y+.385,z+.044,s.accent)
    }
  }
}

function service(b,c,s,a,h,dy,n){
  const {l,r,paint}=c
  const w=r-l
  const clad=s.industrial||s.courtyard
  const id=b.level<2?clad?'batten':'plaster':'far'
  plane(b,l,r,a,h,0,paint,id,.586)
  if(b.level===2||w<1.38)return
  const inner=Math.min(.458,.11*w)
  for(let i=0;i<n;i++){
    const y=a+dy*i
    const head=y+.735*dy
    const low=head-Math.min(.793,dy*.437)
    plane(b,l+inner,r-inner,low,head,.018,0x263237)
    plane(b,l+inner,r-inner,low-.066,low,.071,s.rail)
    plane(b,l+inner,r-inner,head,head+.062,.071,s.rail)
    if(b.level||y>12.96)continue
    const count=Math.max(3,Math.floor((head-low)/.096))
    for(let j=0;j<count;j++){
      const top=low+(j+.5)*(head-low)/count
      plane(b,l+inner,r-inner,top-.016,top+.018,.063,0x626363)
    }
  }
}
function spine(b,c,s,a,h){
  const {l,r,type,paint,offset:d}=c
  const blade=type==='blade'
  const id=b.level>=2?'far':blade?'batten':s.brick&&paint===s.clad?'archBrick':'plaster'
  plane(b,l,r,a,h,d,paint,id,.694)
  if(d>0){
    if(b.level<2||d>.111){
      returnWall(b,l,a,h,0,d,paint)
      returnWall(b,r,a,h,d,0,paint)
    }
    if(b.level<2)sill(b,l,r,h,0,d,paint)
  }
  if(blade&&b.level===0&&r-l>.625){
    const count=Math.ceil((r-l)/.138)
    for(let i=0;i<count;i++){
      const x=l+(r-l)*(i+.5)/count
      plane(b,x-.028,x+.028,a,h,d+.072,s.industrial?s.warm:s.rail)
      if(s.industrial)returnWall(b,x-.028,a,h,d,d+.073,s.warm)
    }
  }
}
export function apartmentFront(b,e,p,start,height,rows,crown){
  const span=apartmentSpan(e,p,start,height,rows)
  if(!span)return false
  const {parts,dy,seed,zone}=span,s=p.suite
  for(const c of parts){
    if(c.type==='balcony')balcony(b,c,s,start,height,rows,dy,seed)
    else if(c.type==='window'||c.type==='picture'||c.type==='landing')
      bedroom(b,c,s,start,height,rows,dy,seed)
    else if(c.type==='service')service(b,c,s,start,height,dy,rows)
    else spine(b,c,s,start,height)
  }
  if(height-start<.27||e.w<.259)return true
  // Thin flush mortar lines continue through the panelised walls.
  const l=-e.w*.5,r=e.w*.5
  if(start>1&&b.level<2){
    plane(b,l,r,start-.101,start+.054,.079,s.industrial?s.warm:s.rail)
    soffit(b,l,r,start-.101,-.074,.081,s.rail)
  }
  if(crown){
    const top=height+.164
    const z=s.industrial||s.courtyard?.258:.192
    plane(b,l,r,height-.157,top,z,zone)
    if(b.level<2){
      sill(b,l,r,top,-.321,z,shade(s.rails,1.123))
      soffit(b,l,r,height-.157,-.148,z,s.rails)
      plane(b,l,r,top-.017,top+.022,z+.044,s.metal)
    }
  }
  return true
}
