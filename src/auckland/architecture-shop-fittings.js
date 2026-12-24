// Glazed ceramic kickboards and aluminium flashings protect the low
// shop windows. Keep every support above walking headroom, on the wall
// or against the canopy. Existing threshold and footpath remain clear.
import {shade} from '../mesh.js'

const palette=[0x85968d,0xd1cdbb,0x8797a3,0xc4c1ad,0x879393,0xb0aba2]
const aluminium=0xadaea7

function front(b,l,r,a,c,z,tone,v=.86){
  b.face('paint',tone,[l,a,z],[r,a,z],[r,c,z],[l,c,z],null,[v,v,1,1])
}

// A small enamel plate is fixed to the door leaf, including when the
// entry is recessed behind the adjacent shop windows. Allow for a dark
// return and the two through-fixings at opposite ends of the plate.
export function civicTrim(b,x,y,w){
  const l=x-w*.5,r=x+w*.5
  front(b,l-.011,r+.011,y-.095,y+.084,.081,0x353836)
  front(b,l-.009,r+.009,y-.085,y+.085,.086,0xc1bcaa)
  for(const u of [l+.008,r-.008]){
    front(b,u-.005,u+.005,y-.006,y+.006,.097,aluminium)
  }
}

// Sheet metal returns, slip joints and retaining strips on a small
// neighbourhood shop lightbox. Leave the middle clear for the one
// mapped name. No additional supplier names, prices or logos.
export function dairyTrim(b,l,r,low,high,z,span,ink,colour,seed){
  const ht=high-low
  const width=r-l
  if(width<1.78||ht<.277)return
  const edge=shade(colour,.554)
  const metal=seed&1?aluminium:shade(colour,.793)
  const border=seed%3===1?ink:metal
  const rail=Math.min(.039,ht*.067)
  front(b,l,r,high-rail-.009,high-rail,z+.009,edge)
  front(b,l,r,high-rail,high,z+.012,metal)
  front(b,l,r,low,low+rail,z+.012,border)
  front(b,l,r,low-.016,low,z+.008,edge)
  const n=Math.ceil(width/2.45)
  for(let j=1;j<n;j++){
    const x=l+width*j/n
    front(b,x-.004,x+.005,low+rail,high-rail,z+.003,shade(colour,.727))
    front(b,x-.014,x+.014,high-rail,high,z+.016,edge)
  }
  const gap=(width-span)*.5
  if(gap<.355||seed%4===2)return
  const stripe=seed%3===1?.118:.183
  for(const a of [l+.053,r-gap+.105]){
    const end=a+gap-.158
    front(b,a,end,low+ht*stripe,low+ht*(stripe+.062),z+.008,ink)
    if(seed%3)front(b,a,end,low+ht*(stripe+.088),low+ht*(stripe+.11),z+.008,ink)
  }
}

export function kickColour(seed){
  return palette[(seed>>>13)%palette.length]
}

export function shopKick(b,l,r,base,sill,seed){
  const high=sill-.026
  const wide=r-l
  const tone=kickColour(seed),hard=shade(tone,1.162)
  const low=base-.058
  const count=Math.max(3,Math.round(wide/.168))
  const rows=Math.max(1,Math.round((high-low)/.127))
  const dx=wide/count,dy=(high-low)/rows
  const grout=shade(tone,.456)
  front(b,l,r,low-.179,low,.184,0x665e54,.593)
  front(b,l,r,low,high,.184,tone)
  for(let j=0;j<rows;j++){
    const y=low+j*dy
    front(b,l,r,y,y+.0047,.187,grout)
    front(b,l,r,y+dy-.017,y+dy-.003,.188,j===rows-1?shade(grout,1.332):hard)
  }
  for(let j=0;j<count;j++){
    const x=l+j*dx
    front(b,x,x+.005,low,high,.189,grout)
    if((j+seed)%6===1)front(b,x+.005,x+.012,low,high,.19,hard)
  }
  const trim=seed%3===2?0x6c7672:aluminium
  // Across the joint to the next shop-window unit, a removable trim.
  front(b,l-.022,l+.021,low-.043,high,.195,trim)
  front(b,l+.014,l+.021,low-.043,high,.197,shade(trim,.687))
}

export function awningLining(b,l,r,h,d,wide,tint,seed){
  // Recessed joints in the fibre cement soffit between the shop windows
  // and the fascia. Set out from the edges to avoid clipping light boxes.
  const n=Math.min(12,Math.max(2,Math.round(wide/1.211)))
  const low=h-.033
  const trim=shade(tint,.633)
  const strip=(x,w,z,d,col,y=low)=>b.face('paint',col,
    [x,y,z],[x+w,y,z],[x+w,y,d],[x,y,d],null,[.732,.732,.964,.964])
  for(let i=1;i<n;i++){
    const x=l+i*wide/n
    strip(x-.004,.008,.096,d-.104,0x5b5a55)
  }
  if(d>1.8){
    const z=d*.63
    strip(l,wide,z,.009+z,0x696965)
  }
  for(const side of [-1,1]){
    const x=side<0?l+.043:r-.09
    strip(x,.046,.184,d-.086,aluminium,h-.038)
    b.face('paint',trim,[x,h-.11,.184],[x,h-.11,d-.086],[x,h-.04,d-.086],[x,h-.04,.184])
    strip(x,.042,.189,d-.086,tint,h-.11)
  }
  const y=h-.079
  strip(l,wide,d-.089,d+.039,trim,y+.041)
  front(b,l,r,y,y+.019,d+.041,aluminium)
  // Short gutter straps and the folded end caps under the fascia.
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*wide/n
    front(b,x-.017,x+.017,y-.006,y+.089,d+.046,trim)
    if((i+seed)%2===0)front(b,x-.009,x+.009,y+.027,y+.042,d+.049,aluminium)
  }
}
