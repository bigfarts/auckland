// The structural grid follows the surveyed face of each tower. Recess
// habitable bays inside the footprint so the roof, setback walls, footway
// and survey collision surface continue to meet at the same corners.
import {shade} from '../mesh.js'
import {hash} from './world.js'
import {terracePot} from './vegetation-pots.js'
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

function finishTag(c,s){
  const k=s.brick&&c.paint===s.clad?1:s.industrial&&c.paint!==s.wall?2:
    (s.courtyard||s.style==='city')&&c.paint!==s.wall?3:0
  // Negative row tags distinguish opaque infill materials in the
  // shared urban glass batch without allocating additional draws.
  return k?-(1+(k-1)*236+c.salt%236):c.salt
}

// The windows in cast panels sit on a smaller module than balcony
// doors. Horizontal and vertical mould joints read continuously around
// a curved building even where chord width differs from panel width.
function panelRoom(b,c,s,a,h,n,dy){
  const {l,r,salt}=c
  const x=(l+r)*.5,t=(r-l)*.371
  const left=x-t,right=x+t
  elevation(b,l,a,r,h,0,6,salt,s.wall,n,1,.738)
  if(b.level>1)return
  for(let i=0;i<n;i++){
    const y=a+i*dy
    if(b.level&&y>10.8)break
    const lo=y+.264*dy,hi=y+.812*dy
    plane(b,left-.035,right+.035,lo-.058,lo-.009,.043,s.rail)
    if(b.level||y>21.2)continue
    const d=.061
    sill(b,left-.031,right+.031,lo-.008,.006,d,s.rail)
    plane(b,left-.042,right+.042,hi-.006,hi+.057,d,s.metal)
    soffit(b,left-.043,right+.043,hi-.005,.001,d,s.rail)
    returnWall(b,left,lo,hi,d,.002,s.rail)
    returnWall(b,right,lo,hi,.002,d,s.rail)
    if((salt+i*19)%6===1){
      // Short, top-hung opening lights, hinged at the head.
      const k=hi-.043,j=k-dy*.133
      const l=left+.027,r=right-.027
      b.face('balustrade',s.deep,[l,j,.166],[r,j,.166],[r,k,.03],[l,k,.03])
      plane(b,l-.018,r+.018,j-.013,j+.025,.174,s.metal)
      for(const u of [l,r])b.face('paint',s.rail,
        [u-.017,j,.172],[u+.017,j,.172],[u+.017,k,.033],[u-.017,k,.033])
    }
  }
}

function mould(b,parts,a,h,n,dy,w,s){
  if(b.level>1)return
  const edge=w*.5
  for(let i=0;i<n;i++){
    const y=a+i*dy
    plane(b,-edge,edge,y-.021,y+.014,.011,0x696765)
    if(!b.level&&y<13)plane(b,-edge,edge,y-.034,y-.021,.018,0xe2ddcf)
  }
  for(const c of parts){
    if(c.type!=='post')continue
    const x=c.l<=-edge+.01?c.l+.018:c.r>=edge-.01?c.r-.018:(c.l+c.r)*.5
    plane(b,x-.011,x+.011,a,h,.017,0x777571)
    if(b.level)continue
    for(const k of [-1,1]){
      const u=x+k*.108
      if(u<c.l+.04||u>c.r-.04)continue
      if(c.salt%3===0)plane(b,u-.015,u+.016,a,h,.019,0xa7a5a3)
      for(let j=0;j<n&&a+j*dy<10.5;j++){
        const y=a+j*dy+.183
        plane(b,u-.036,u+.036,y-.038,y+.037,.026,s.rail)
        plane(b,u-.019,u+.019,y-.021,y+.019,.028,0x57544d)
      }
    }
  }
}

function glazedBand(b,c,s,a,h,n,dy,w){
  const {l,r,salt,columns}=c
  const t=w*.5
  elevation(b,l,a,r,h,.003,0,salt,s.metal,n,columns,.662)
  for(let i=0;i<n;i++){
    const y=a+i*dy
    const top=y+dy*.212
    plane(b,-t,t,y-.116,top,.055,s.wall,'paint',.745)
    if(b.level===2)continue
    plane(b,-t,t,top-.034,top+.019,.063,s.rail)
    if(!b.level)plane(b,-t,t,y-.122,y-.096,.063,s.rail)
  }
  if(!b.level)for(let i=0;i<=columns;i++){
    const x=l+(r-l)*i/columns
    plane(b,x-.024,x+.024,a,h,.069,s.metal)
  }
}

function sweep(b,c,s,a,h,n,dy,w){
  const {l,r,offset:z,paint,columns,salt}=c
  const left=-w*.5,right=w*.5
  elevation(b,l,a,r,h,z,5,salt,paint,n,columns,.632)
  if(b.level===2)return
  for(let i=0;i<n;i++){
    const y=a+i*dy
    const slab=y+dy*.123
    plane(b,left,right,y-.083,slab,.079,s.wall)
    plane(b,left,right,y-.073,y+.006,.096,s.rail)
    if(b.level)continue
    sill(b,left,right,slab,z,.079,s.rails)
    soffit(b,left,right,y-.082,z,.079,s.rails)
    for(let j=0;j<columns;j++){
      const x=l+(j+.5)*(r-l)/columns
      plane(b,x-.027,x+.027,slab,y+dy*.831,z+.074,s.rail)
    }
    if(y>1.846){
      plane(b,left,right,y+.873,y+.924,.06,s.rails)
      plane(b,left,right,slab+.013,y+.873,.046,s.deep,'balustrade')
    }
  }
}

// A small number of low loggias have a sheltered outdoor setting.
// All furniture sits behind the safety glazing, outside the door track.
// Use a folded seat (one visible face per fold) and slim steel legs.
function seat(b,x,y,z,turn,cloth){
  b.at(x,y,z,turn,()=>{
    const pipe=0x6a6a65
    sill(b,-.213,.213,.441,-.205,.204,cloth)
    plane(b,-.215,.215,.385,.441,.207,cloth)
    b.face('paint',cloth,[-.214,.435,-.196],[.214,.435,-.196],
      [.214,.831,-.265],[-.214,.831,-.265],null,[.452,.452,.946,.946])
    plane(b,-.23,.23,.816,.852,-.247,pipe)
    for(const sign of [-1,1]){
      const edge=sign*.207
      plane(b,edge-.016,edge+.016,.009,.581,.171,pipe)
      plane(b,edge-.017,edge+.017,.009,.82,-.203,pipe)
      sill(b,edge-.03,edge+.03,.582,-.227,.202,0x816049)
    }
  })
}
function furniture(b,s,c,y,i,seed){
  const {l,r,offset:z}=c
  const w=r-l
  if(y>12.1||z>-.739||w<2.58)return
  const key=hash(c.salt,i,seed)
  const left=key%2===1
  const x=left?l+1.024:r-1.024
  const center=z*.501
  if(key%7===0&&z<-.926){
    const seatTone=[0x8f694e,0xb7b2a3,0x3c4546,0x60574b,0x856154][(key>>>14)%5]
    seat(b,x-.619,y+.005,center,.534,seatTone)
    seat(b,x+.618,y+.005,center,-.671,seatTone)
    const top=y+.612
    plane(b,x-.027,x+.027,y+.028,top,center,0x545755)
    sill(b,x-.19,x+.19,y+.038,center-.14,center+.14,0x595c58)
    sill(b,x-.259,x+.259,top,center-.237,center+.237,s.rail)
    plane(b,x-.26,x+.26,top-.036,top,center+.238,s.rail)
  }
  // Use the same planted vessels as the terrace houses. Keep these
  // only on the first few floors, where individual leaves are visible.
  if(y<8.73&&((key>>>9)%11===0)){
    const size=(key&4)?.192:.213
    const plant=left?r-.363:l+.363
    terracePot(b,plant,y+.013,center,size,key)
  }
}

// Safety glass and a small stainless top rail. The lounge sits back
// beyond the outermost sun and weather protection slab.
function balcony(b,c,s,a,h,n,dy,seed){
  const {l,r,offset:z,salt,paint,columns}=c
  const w=r-l,d=.088,zGlass=.011
  const close=b.level===0
  const light=s.industrial||s.courtyard
  const fascia=s.framed&&c.mark===2&&s.hand!==2?s.accent:
    s.system==='ribbon'?s.rail:light?s.wall:s.surround
  const room=close&&w>2.6
  const cap=s.rail
  elevation(b,l,a,r,h,z,5,finishTag(c,s),paint,n,columns,.468)
  soffit(b,l,r,h,z,d,s.industrial?s.warm:s.rails)
  const panes=Math.max(2,Math.round(w/1.333))
  const rib=w/panes
  for(let i=0;i<n;i++){
    const y=a+i*dy
    const front=y+(s.framed?.356:s.strong?.297:s.tall?.219:.257)
    const top=front+1.024
    const detail=close&&y<15.3
    const frame=detail||b.level===1&&y<8.5
    const feature=s.courtyard&&((i+(seed>>>8)+c.mark*3)%7===0)
    const privacy=(!s.system&&!s.industrial&&s.hand===0&&(i+salt)%7===2)||s.brick&&i%3===0
    plane(b,l,r,y-.011,front,d,feature?s.accent:fascia,'paint',.731)
    if(b.level<2){
      sill(b,l,r,front,z,d,0x8a857a)
      soffit(b,l,r,y-.011,z,d,s.industrial?s.warm:0xbab6aa)
    }else if(!i)sill(b,l,r,front,z,d,0x8a857a)
    if(y<1.87)continue
    // A panel stays below the rail even in low, narrow wings.
    if(s.strong){
      plane(b,l,r,front,top,.043,s.wall)
      if(!b.level)sill(b,l,r,top,-.084,.043,s.rails)
      continue
    }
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
    }else furniture(b,s,c,front,i,seed)
  }
}

function bedroom(b,c,s,a,h,n,dy,seed){
  const {l,r,paint,offset:z,columns,type}=c
  const w=r-l,picture=type==='picture'
  const transom=type==='landing'
  const wall=s.brick||s.courtyard
  elevation(b,l,a,r,h,z,picture?5:6,finishTag(c,s),paint,n,columns,.624)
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
    if(s.framed&&!transom){
      const tone=c.mark===3?s.metal:c.mark%3?s.clad:s.wall
      const head=y+dy*.874
      plane(b,l,r,head,y+dy+.007,.031,tone)
      if(close||y<14){
        soffit(b,l,r,head,z,.032,tone)
        plane(b,l,r,head-.038,head+.006,.043,s.rail)
      }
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
      if(i===0&&s.courtyard&&accent)plane(b,l,r,y+.35,y+.385,z+.044,s.accent)
    }
  }
}

function service(b,c,s,a,h,dy,n){
  const {l,r,paint}=c
  const w=r-l
  const clad=s.industrial||s.courtyard
  const id=b.level<2?clad?'batten':'plaster':'far'
  plane(b,l,r,a,h,0,paint,id,.586)
  if(w<1.38||dy<.468)return
  if(b.level===2){
    for(let i=0;i<n;i++){
      const y=a+dy*i
      plane(b,l+.133,r-.133,y+.416*dy,y+.723*dy,.041,0x334349)
    }
    return
  }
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
  if(d>0)sill(b,l,r,h,0,d,paint)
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
  // One full-height reveal between each pair of actual planes. Joining
  // both to the datum separately lost the shallow offsets on coarser
  // meshes and put two coincident faces behind adjacent projecting fins.
  let last=null,z=0
  for(const c of parts){
    const d=c.type==='ribbon'?.003:s.system==='panel'&&c.type==='window'?0:c.offset
    if(last&&z!==d){
      const left=c.type==='balcony'?Math.max(.088,z):z
      const right=last?.type==='balcony'?Math.max(.088,d):d
      const colour=d<0||z<0?s.surround:z>d?last.paint:c.paint
      returnWall(b,c.l,start,height,left,right,colour)
    }
    z=d
    last=c
    if(c.type==='ribbon')glazedBand(b,c,s,start,height,rows,dy,e.w)
    else if(s.system==='panel'&&c.type==='window')panelRoom(b,c,s,start,height,rows,dy)
    else if(c.type==='sweep')sweep(b,c,s,start,height,rows,dy,e.w)
    else if(c.type==='balcony')balcony(b,c,s,start,height,rows,dy,seed)
    else if(c.type==='window'||c.type==='picture'||c.type==='landing')
      bedroom(b,c,s,start,height,rows,dy,seed)
    else if(c.type==='service')service(b,c,s,start,height,dy,rows)
    else spine(b,c,s,start,height)
  }
  if(height-start<.27||e.w<.259)return true
  if(s.system==='panel')mould(b,parts,start,height,rows,dy,e.w,s)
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
