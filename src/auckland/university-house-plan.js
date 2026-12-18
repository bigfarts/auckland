import {frame} from './architecture-frame.js'

// NZ24_Auckland, BA32_1000_3604. The origin is the flagstaff on the
// line of the main cornice. Local +u follows that cornice to the SE.
// Negative v faces the front lawn. Heights are metres NZVD2016.
const x=1852.735,z=-725.825
export const angle=.94133
export const houseID=3972962
export const level=38.241
export const trim=0xe3c47d,wood=0xece6d7,bead=0xf1dfac,shadow=0x9a7950
export const frameWhite=0xf3f0e8,stone=0x999387,lead=0x696f6a,slate=0x484e4c
export const half=Math.PI*.5
const c=Math.cos(angle),s=Math.sin(angle)
export const housePoint=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v]
export const local=(a,b)=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s]
export const nearHouse=(a,b)=>Math.abs(a-x)<46&&Math.abs(b-z)<48
// Two ancillary outlines in the older building inventory occupy the
// terrace umbrellas and the marquee lawn. In the 2024 point cloud the
// latter is open turf, with no classified roof returns in either ring.
export const lawn=id=>id===3972960||id===3972964
const axes=[x,z,angle]
export const houseVolumes=[
  [3972960,axes,[]],[3972964,axes,[]],
  [houseID,axes,[
    [-15.837,.314,15.837,9.401,36.831,48.721],
    [-3.067,-.33,3.067,14.811,36.831,49.971],
    [-2.55,-5.844,2.55,-.332,41.846,42.511],
    [-23.349,.756,-15.837,16.856,36.823,47.76],
    [15.837,.756,23.349,16.856,36.823,47.739],
    [-23.295,16.823,7.85,32.978,36.817,45.676],
    [-15.837,9.402,15.837,20.565,36.824,42.155],
    [7.85,17.006,16.179,22.874,36.826,42.469],
    [23.349,7.894,36.572,16.371,36.762,41.825]
  ]]
]

// All elevations use the same joinery, expressed looking along +v.
// The street and distant meshes share these surveyed reference lines.
export function elevation(b,u=0,v=0,turn=0){
  const [a,,h]=housePoint(u,0,v)
  const yaw=angle+turn,C=Math.cos(yaw),S=Math.sin(yaw)
  const pos=(t,y,d)=>[a+C*t-S*d,y,h+S*t+C*d]
  const f=frame(b,[a,h,yaw],0)
  const full=b.level===0
  function surface(col,l,r,y,t,d,style=0){
    if(t-y<.001||r-l<.001)return
    if(f.far){
      f.face(col,[r,y,d],[l,y,d],[l,t,d],[r,t,d])
      return
    }
    const shift=style*128+64
    b.face('governmentBoards',col,pos(r,y,d),pos(l,y,d),pos(l,t,d),pos(r,t,d),
      [r+shift,y-level,l+shift,y-level,l+shift,t-level,r+shift,t-level],
      [.869,.869,.991,.991])
  }
  // A full thickness sill or cornice. End faces and the darker lower
  // return remain readable from right under the entrance canopy.
  function mould(l,r,y,t,d,back,col=trim,cap=col,ends=true){
    if(r<=l||t<=y||back<=d)return
    const low=[r,y,d],a=[l,y,d],h=[l,t,d],top=[r,t,d]
    f.face(col,low,a,h,top)
    if(f.far)return
    f.face(cap,top,h,[l,t,back],[r,t,back])
    f.face(col,a,low,[r,y,back],[l,y,back])
    if(!ends)return
    f.face(col,[l,y,back],[l,t,back],h,a)
    f.face(col,[r,y,back],low,top,[r,t,back])
  }
  return {...f,b,pos,yaw,surface,mould,full}
}

export const stairStart=-6.154,stairEnd=-5.057
export const tread=(stairEnd-stairStart)/3
export const stairRise=.162
export const porchEnd=-.332,porchWidth=2.367
export const terraceEdge=-3.129,terraceWidth=15.677
// Seats in the Staff Common Room terrace strips, following the low
// returns between the window wall and the shrub border. Positions and
// deployment of movable shade umbrellas inevitably vary between visits.
export const tables=[
  [-14.031,-1.491,.131,0],[-10.144,-1.553,-.063,1],[-6.706,-1.792,.19,0],
  [4.318,-1.675,-.121,0],[6.864,-1.566,.097,0],[9.917,-1.457,-.129,1]
]

// Keep the surrounding grass band out of the surveyed porch surface.
// The return plinth conceals the cut in the terrain mask.
export function houseCut(g){
  g.save()
  g.transform(c,s,-s,c,x,z)
  g.fillRect(-porchWidth+.04,stairEnd+.041,2*porchWidth-.08,porchEnd-stairEnd-.061)
  g.fillRect(-terraceWidth+.052,terraceEdge+.067,2*terraceWidth-.104,porchEnd-.097-terraceEdge)
  for(const side of [-1,1]){
    const start=side<0?-terraceWidth+.052:porchWidth+.029
    g.fillRect(start,porchEnd-.072,terraceWidth-porchWidth-.081,.311-porchEnd)
  }
  g.restore()
}

export function houseFloor(a,b,current=null){
  if(!nearHouse(a,b))return null
  const [u,v]=local(a,b)
  if(current!=null&&Math.abs(current-level)>1.26)return null
  if(v>=terraceEdge&&v<.314&&Math.abs(u)<terraceWidth)return level
  if(v<stairStart||v>porchEnd||Math.abs(u)>porchWidth)return null
  if(v<stairEnd){
    if(Math.abs(u)>2.151)return null
    return level-(2-Math.floor((v-stairStart)/tread))*stairRise
  }
  return level
}

export function houseArcade(id,a,b,r=.218){
  if(lawn(id))return true
  if(id!==houseID)return false
  const [u,v]=local(a,b)
  if(Math.abs(u)<=3.067+r)return v<porchEnd-r
  if(Math.abs(u)<=15.74+r)return v<.306-r
  // Recessed side windows sit back from the front balcony.
  return Math.abs(u)<23.727&&v<.753-r
}

export function houseBlocked(a,b,r=.218){
  if(!nearHouse(a,b))return false
  const [u,v]=local(a,b),t=Math.abs(u)
  if(t<3.137+r&&v>porchEnd-r&&v<.687)return true
  if(t<2.613+r&&t>2.196-r&&v>stairEnd-r&&v<porchEnd+r)return true
  if(t<2.32+r&&t>2.111-r&&v>stairStart-r&&v<stairEnd+r)return true
  if(t>3.023-r&&t<15.74+r&&v>.308-r&&v<.598)return true
  if(t>15.596-r&&t<23.285+r&&v>.761-r&&v<2.771)return true
  if(t>3-r&&t<terraceWidth+r&&v>=terraceEdge-r&&v<.21+r){
    for(const [x,z,a] of tables){
      const s=Math.sin(a),c=Math.cos(a)
      if(Math.abs((u-x)*c+(v-z)*s)<1.016+r&&Math.abs((v-z)*c-(u-x)*s)<.374+r)return true
    }
  }
  return false
}
