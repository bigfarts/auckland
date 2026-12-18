// Timber villa details use the dimensions of the existing opening. The
// paired sashes run in separate tracks and look into the same room. A
// projecting drip and the deep lining around each jamb remain visible
// from a low angle along either side of a street.
import {shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'

const lead=0x393e3d
const linen=0xf7f6ed
const ivory=0xe8e8df
const glass=[0x405158,0x435359,0x3f555c,0x495757,0x526064]

function front(b,l,r,a,c,z,tint){
  if(r>l&&c>a)b.face('paint',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
}

function brass(b,x,y,z,shade){
  // Small keeper with an offset pull. Scale in metres.
  front(b,x-.052,x+.052,y-.031,y+.024,z+.001,lead)
  front(b,x-.044,x+.044,y-.024,y+.018,z+.003,shade)
  bead(b,x-.018,x+.019,y-.028,y+.009,z,z+.022,shade)
  bead(b,x-.004,x+.049,y-.014,y+.004,z+.013,z+.027,shade)
}

export function villaSash(b,p,win,z){
  const {x,y,w,h,l,r,a,c,seed}=win
  const frame=p.salt%3?linen:ivory
  const lock=p.salt%4===1?0xc8a66d:0x918474
  const colour=glass[(p.salt>>>0)%glass.length]
  const opening=seed>.802&&h>1.26&&!win.sliding
  const gap=opening?h*(.037+.746*(seed-.802)):0
  const two=p.salt%5!==2&&w>.832
  const sashColour=p.salt%7===5?shade(p.frame,1.087):frame
  const left=x-.5*w,right=x+.5*w,low=y-.5*h,high=y+.5*h
  const width=right-left
  // The raised lower sash exposes the same room, without a reflection
  // or raindrops below its bottom rail. A negative V marks the opening
  // until roomCoordinates packs the three portions of this window.
  front(b,l-.007,r+.007,a-.006,c+.006,z-.021,lead)
  if(gap)b.face('housePane',colour,
    [left,low,z+.009],[right,low,z+.009],[right,low+gap,z+.009],[left,low+gap,z+.009],
    [0,-2,1,-2,1,gap/h-2,0,gap/h-2])
  const sheet=(h1,h2,d,upper)=>{
    const v=(h1-low)/h,t=(h2-low)/h
    b.face('housePane',upper?colour:shade(colour,.886),
      [left,h1,d],[right,h1,d],[right,h2,d],[left,h2,d],
      [0,v,1,v,1,t,0,t])
    // The putty bevel sits just proud of the glass. The heavier centre
    // rails overlap in elevation when seen from outside.
    const top=upper?.049:.057,bottom=upper?.053:.079
    const bar=upper?.047:.052
    const face=d+.031
    for(const u of [left,right]){
      front(b,u-bar-.008,u+bar+.008,h1,h2,d+.003,ivory)
      bead(b,u-bar,u+bar,h1,h2,d+.007,face,sashColour)
    }
    bead(b,left,right,h1-.006,h1+bottom,d+.009,face+.009,sashColour)
    bead(b,left,right,h2-top,h2+.006,d+.009,face+.012,sashColour)
    if(two){
      const bars=upper&&p.salt%8===2&&width>1.182?3:2
      for(let k=1;k<bars;k++){
        const u=left+width*k/bars
        front(b,u-.022,u+.022,h1+bottom,h2-top,d+.006,ivory)
        bead(b,u-.013,u+.013,h1+bottom,h2-top,d+.011,d+.027,sashColour)
      }
      if(upper&&p.salt%8===2){
        const k=h2-.264*(h2-h1)
        bead(b,left,right,k-.014,k+.014,d+.013,d+.029,sashColour)
      }
    }
  }
  sheet(low+gap,y+gap,z+.009,false)
  sheet(y,high,z+.054,true)
  // Hollows of the two channels create a second shadow line beyond the
  // white architrave. Blue/green accent paint is confined to the jamb.
  for(const [u,d] of [[l,1],[r,-1]]){
    const t=u+d*.029
    bead(b,t-.024,t+.024,a+.023,c-.016,z+.076,.066,p.trim)
    front(b,t-.008,t+.008,a+.024,c-.038,.067,shade(p.trim,.695))
  }
  bead(b,l-.012,r+.012,c-.047,c+.018,z+.061,.067,p.trim)
  bead(b,l-.047,r+.047,a-.033,a+.011,z+.028,.161,p.trim)
  const sill=p.salt%4===3?p.frame:shade(p.trim,.89)
  front(b,l-.103,r+.103,a-.049,a-.029,.193,sill)
  if(!gap)brass(b,x,y+.014,z+.095,lock)
  else for(const side of [-1,1])front(b,x+side*w*.319-.044,x+side*w*.319+.044,low+gap+.023,low+gap+.036,z+.05,lock)
  // Hood moulding and small return ends drawn below the eave.
  if(!win.storey||c+.249>=win.base+win.storey||win.storey<2.818)return
  const stripe=p.salt%7<2?p.frame:shade(p.trim,.924)
  for(const x of [l-.063,r+.063]){
    bead(b,x-.052,x+.052,c-.016,c+.073,.132,.165,p.trim)
    front(b,x-.037,x+.037,c+.011,c+.037,.166,stripe)
  }
  bead(b,l-.174,r+.174,c+.152,c+.178,.046,.181,p.trim)
  front(b,l-.18,r+.18,c+.149,c+.155,.183,shade(stripe,.598))
  if(p.salt%3===1)bead(b,l-.198,r+.198,c+.181,c+.198,.031,.201,linen)
}

// Moulded frieze, bed moulds, a narrow fret motif and paired blocks under
// the soffit. Terminate the frieze at each real hip or interrupted eave.
export function cornice(b,p,e,skin,low,head,plan){
  if(b.level||p.period!=='villa'||e.w<1.723)return
  const {cx,cz,nx,nz,w}=e
  const h=t=>skin(cx+t*nz,cz-t*nx)-low
  if(Math.max(h(0),h(-w*.267),h(w*.267))>head+.115)return
  const l=-w*.5+.026,r=-l
  let gap=.433
  for(const q of plan.cuts)gap=Math.min(gap,head-q.c-.129)
  if(gap<.173)return
  const a=head-Math.min(.439,gap)
  const c=head-.173
  bead(b,l,r,a-.014,a+.026,.027,.124,p.trim)
  bead(b,l,r,a+.026,c,.027,.095,p.trim)
  bead(b,l,r,c-.029,c+.014,.051,.156,p.trim)
  recess(b,p.receiver,0,a-.011,r-l,.052,.131,.456)
  if(c-a<.126)return
  const count=Math.max(1,Math.round(w/(p.salt%3===0?.798:1.246)))
  const pitch=(w-.307)/count
  const cy=(a+c)*.5
  const shown=shade(p.trim,.872)
  for(let j=0;j<=count;j++){
    const x=l+.123+j*pitch
    const tall=c-a
    bead(b,x-.041,x+.041,cy-.5*tall,cy+.5*tall,.089,.184,p.trim)
    bead(b,x-.063,x+.063,c-.054,c+.009,.103,.218,linen)
    front(b,x-.036,x+.036,a+.033,c-.067,.185,shown)
    if(!j||p.salt%3===0||pitch<.742)continue
    const mid=x-pitch*.5
    const size=Math.min(.073,tall*.326)
    const diamond=(v,d,y,q)=>b.face('paint',q,[v-d,cy,y],[v,cy-size,y],[v+d,cy,y],[v,cy+size,y])
    diamond(mid,size*1.046,.101,shade(p.trim,.652))
    diamond(mid,size*.615,.109,p.trim)
    for(const sign of [-1,1]){
      const x=mid+sign*.158
      front(b,x-.067,x+.067,cy-.012,cy+.012,.099,shown)
    }
  }
}

// A few dozen triangles retain the sash silhouette, projecting sill
// and darker recessed glazing at walking distances beyond the reveal
// LOD. The glass dimensions and room coordinates are shared.
export function streetSash(b,p,x,y,w,h){
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,c=y+h*.5
  const trim=p.trim
  front(b,l-.122,r+.122,a-.126,c+.121,.027,shade(trim,.592))
  front(b,l-.101,r+.101,a-.087,c+.114,.043,trim)
  front(b,l-.029,r+.029,a-.028,c+.028,.057,lead)
  b.face('housePane',glass[(p.salt>>>0)%glass.length],[l,a,.069],[r,a,.069],[r,c,.069],[l,c,.069],
    [0,0,1,0,1,1,0,1])
  for(const u of [l,r]){
    front(b,u-.032,u+.035,a-.014,c+.021,.091,linen)
    const side=u===l?-1:1,X=u+side*.052
    b.face('paint',trim,[X,a,.064],[X,a,.132],[X,c,.132],[X,c,.064],null,[.419,.817,.842,.517])
  }
  for(const v of [a,y,c])front(b,l,r,v-.028,v+.028,.092,linen)
  if(p.salt%5!==2&&w>.832)front(b,x-.016,x+.016,a,c,.089,linen)
  bead(b,l-.136,r+.136,a-.088,a+.012,.031,.193,trim)
  bead(b,l-.151,r+.151,c+.067,c+.113,.043,.161,trim)
}

// Moulded timber panels, blue or amber leadlights, a raised fanlight,
// brass key escutcheon and mail slot. The stock door owns the moving
// leaf and the reflected glass. Profiles here only touch exposed faces.
export function leadlights(b,p,x,y,z){
  const trim=p.trim
  const brass=p.salt%3?0xad9264:0xbfbdb3
  const jewel=p.salt%4===2?0x758b8a:p.salt%4===1?0xa47651:0x6a7e85
  const clear=shade(0x83918a,.837)
  const outline=0x3e4745
  const panel=(u,h,w,H,d)=>{
    const l=u-w*.5,r=u+w*.5,a=h-H*.5,c=h+H*.5
    const points=[[l,a,d],[r,a,d],[r,c,d],[l,c,d]]
    const bevel=[[l-.017,a-.023,d+.008],[r+.017,a-.023,d+.008],
      [r+.017,c+.023,d+.008],[l-.017,c+.023,d+.008]]
    for(let i=0;i<4;i++)b.face('paint',i===2?0x4a4b43:0x565856,points[i],bevel[i],bevel[(i+1)%4],points[(i+1)%4])
  }
  const glass=(u,h,s,q,d,col)=>{
    const diamond=(w,t,z,colour)=>b.face('paint',colour,
      [u-w,h,z],[u,h-t,z],[u+w,h,z],[u,h+t,z])
    diamond(s,q,d,outline)
    diamond(s-.009,q-.018,d+.002,col)
  }
  for(const sign of [-1,1]){
    const a=x+sign*.205,u=x+sign*.585
    for(const h of [.5,1.48])panel(a,y+h,.287,.717,z+.205)
    for(const h of [.643,1.091,1.544,1.938])front(b,u-.067,u+.067,y+h-.009,y+h+.009,z+.166,outline)
    if(p.salt%4!==0){
      for(const h of [.869,1.319,1.742]){
        glass(u,y+h,.054,.148,z+.168,h>1?jewel:clear)
        front(b,u-.006,u+.006,y+h-.231,y+h-.134,z+.166,outline)
        front(b,u-.006,u+.006,y+h+.134,y+h+.219,z+.166,outline)
      }
    }
    if(p.salt%3===2)for(const h of [1.291,1.673]){
      front(b,a-.144,a+.144,y+h-.009,y+h+.009,z+.209,outline)
      glass(a,y+h,.074,.114,z+.213,jewel)
    }
  }
  const v=y+2.363
  for(let j=-2;j<=2;j++){
    const u=x+j*.226
    front(b,u-.008,u+.008,v-.136,v+.136,z+.154,outline)
    if(j<2)glass(u+.113,v,.066,.104,z+.156,j%2?jewel:clear)
  }
  for(const end of [-.566,.566])front(b,x+end-.047,x+end+.048,v-.134,v+.134,z+.154,jewel)
  for(const h of [2.183,2.539])bead(b,x-.639,x+.639,y+h-.023,y+h+.023,z+.13,z+.209,trim)
  if(p.salt%5===2){
    bead(b,x-.134,x+.134,y+.916,y+.982,z+.179,z+.212,brass)
    front(b,x-.103,x+.103,y+.936,y+.971,z+.215,lead)
    front(b,x-.109,x+.109,y+.948,y+.966,z+.22,brass)
  }
  bead(b,x+.338,x+.381,y+.907,y+.958,z+.236,z+.249,brass)
  front(b,x+.355,x+.364,y+.919,y+.944,z+.251,lead)
}

export function streetDoor(b,p,x,y,h){
  const leaf=[0x3e5256,0x743a30,0x274343,0x754c39,0x28465f][p.salt%5]
  const tall=h>2.712,top=y+(tall?2.627:2.237)
  const w=tall?.742:.586
  front(b,x-w,x+w,y,top,.043,lead)
  front(b,x-w+.026,x+w-.026,y+.021,top-.023,.058,p.trim)
  front(b,x-.48,x+.48,y,Math.min(y+2.154,top-.04),.073,leaf)
  for(const u of [x-.204,x+.204]){
    for(const v of [y+.485,y+1.474]){
      front(b,u-.164,u+.164,v-.398,v+.398,.084,shade(leaf,1.388))
      front(b,u-.131,u+.131,v-.356,v+.356,.097,v-y<1?leaf:0x6c7775)
    }
  }
  if(tall){
    front(b,x-.609,x+.609,y+2.214,y+2.491,.078,0x626a67)
    for(const q of [-1,1])front(b,x+q*.583-.068,x+q*.583+.068,y+.518,y+2.086,.081,0x71817c)
  }
  for(const u of [x-w,x+w])bead(b,u-.051,u+.051,y-.041,top,.051,.145,p.trim)
  bead(b,x-w-.093,x+w+.093,top-.016,top+.069,.051,.168,p.trim)
}
