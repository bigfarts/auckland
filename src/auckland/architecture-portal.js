// A shop entrance recessed between glazed showcases. Preserve a single
// parallax coordinate and tenant across the two returns, display windows,
// transom and front door. Opening depth is constrained by the bay width.
import {shade} from '../mesh.js'
import {clamp,noise} from './world.js'
import {bead} from './architecture-panelling.js'

const asphalt=0x4f504b
const nickel=0xb3ae9b
const white=0xe3ded2
const tile=[0x706b5f,0x756557,0x686a67,0x666863,0x888b86]

export function portalPlan(b,p,span,frame,seed,candidate){
  if(!candidate||b.level||frame<2.197||span<1.112||span>2.492)return null
  const early=p.characterRow
  const bevel=clamp((span-.998)*.319,.041,.226)
  const depth=clamp((span-.836)*.623+.144,early?.361:.244,early?.507:.422)
  return {bevel,depth,early,seed}
}

function grade(b,x,z,base){
  const at=b.worldPoint(x,0,z)
  return clamp(b.ground(at.x,at.z)+.162-at.y,base-.166,base+.123)
}
function threshold(b,l,r,base,d,q){
  const u=l+q.bevel,v=r-q.bevel
  const z=.356
  const lowL=grade(b,l,z,base),lowR=grade(b,r,z,base)
  const h=base+.023
  const surface=tile[q.seed%tile.length]
  const point=(t,a)=>{
    const outerX=l+(r-l)*t,insideX=u+(v-u)*t
    const y=lowL+(lowR-lowL)*t
    return [outerX+(insideX-outerX)*a,y+(h-y)*a,z-(z+d)*a]
  }
  const a=point(0,0),c=point(1,0),m=point(1,1),n=point(0,1)
  b.face('paint',surface,a,c,m,n,null,[.81,.81,.42,.42])
  b.face('paint',asphalt,[l,base-.317,z],[r,base-.317,z],c,a)
  b.face('paint',surface,[l,base-.31,z],a,n,[u,base-.31,-d])
  b.face('paint',surface,[v,base-.31,-d],m,c,[r,base-.31,z])
  // Individually laid tiles follow the crossfall at the pavement.
  const rows=4,cols=Math.max(4,Math.floor((r-l)/.174))
  const trim=(t,a)=>{
    const v=point(t,a)
    v[1]+=.007
    return v
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=(i+.017)/cols,y=(i+.983)/cols
    const a=(j+.017)/rows,c=(j+.983)/rows
    const border=q.early&&q.seed%3===0&&(i===0||i===cols-1||!j)
    const col=border?i%2===j%2?white:asphalt:shade(surface,.796+.29*noise(i,j,q.seed))
    b.face('paint',col,trim(x,a),trim(y,a),trim(y,c),trim(x,c),null,[.921-.39*a,.921-.39*a,.921-.39*c,.921-.39*c])
  }
}

// A street-level entrance without a recessed porch still needs an aisle.
// Store the door bay in the same spare UV lanes as a recessed portal so
// that the room and its shelves remain still on a change of detail level.
export function flatEntryGlass(b,left,right,entry,count,base,head,z,stock,salt,glass){
  const door=entry>=0&&entry<7&&count<64?entry+1:0
  const u=(32+stock)*512+door*64
  const v=((salt&15)*64+clamp(count,1,63))*128
  b.face('urbanGlass',glass,[left,base,z],[right,base,z],[right,head,z],[left,head,z],
    [u,v,u+count,v,u+count,v+1,u,v+1],[.618,.618,.946,.946])
}

export function entryGlass(b,q,left,right,entry,count,base,top,head,stock,salt,glass,frame,cases){
  const size=(right-left)/count
  const {bevel:t,depth:d}=q||{bevel:0,depth:0}
  const l=left+entry*size,r=l+size,x=l+t,v=r-t
  // Spare UV lanes retain each vertex's depth in centimetres and identify
  // the entrance bay. This keeps counters aligned across angled returns.
  const door=entry<7&&count<64?entry+1:0
  const u=(32+stock)*512+door*64
  const y=((salt&15)*64+clamp(count,1,63))*128
  const z=.067,rear=z-d
  const ceiling=Math.min(head,top+.048)
  const field=(a,c,h,k,m,n,backed=false)=>{
    if(c-a<.0001||k-h<.0001)return
    const inA=Math.round((z-m)*100)*2,inB=Math.round((z-n)*100)*2
    // The recess and front door also see the fitted display. A
    // distinct tag keeps the deep shelves aligned across the jambs.
    const key=u+(backed?32:cases?64:0)*512
    const s=key+(a-left)/size,t=key+(c-left)/size
    const i=y+(h-base)/(head-base),j=y+(k-base)/(head-base)
    b.face('urbanGlass',glass,[a,h,m],[c,h,n],[c,k,n],[a,k,m],[s,i+inA,t,i+inB,t,j+inB,s,j+inA],[.618,.618,.946,.946])
  }
  const west=cases?.[0]??z,east=cases?.[1]??z
  field(left,l,base,head,west,west,west<z)
  field(r,right,base,head,east,east,east<z)
  if(!q){
    field(l,r,base,head,z,z)
    return {width:size,shift:0}
  }
  field(x,v,base,ceiling,rear,rear)
  field(l,x,base,ceiling,z,rear)
  field(v,r,base,ceiling,rear,z)
  field(l,r,ceiling,head,z,z)
  b.face('paint',frame,[l,ceiling,z],[x,ceiling,rear],[v,ceiling,rear],[r,ceiling,z],null,[.823,.487,.487,.823])
  const dark=shade(frame,.614)
  const bright=shade(frame,1.142)
  for(const [a,c] of [[l,x],[r,v]]){
    const h=base-.067
    b.line(a,h,z,c,h,rear,.187,.067,dark)
    b.line(a,base+.034,z,c,base+.034,rear,.041,.082,frame)
    b.line(a,ceiling-.014,z,c,ceiling-.014,rear,.077,.046,dark)
    bead(b,c-.049,c+.049,base,ceiling,rear-.039,rear+.071,frame)
    bead(b,c-.029,c+.029,base+.087,ceiling-.047,rear+.071,rear+.088,bright)
    if(q.early){
      const line=base+.204
      b.line(a,line,z,c,line,rear,.046,.038,nickel)
      b.face('paint',dark,[a,base,z+.003],[c,base,rear+.003],[c,line,rear+.003],[a,line,z+.003])
    }
  }
  threshold(b,l,r,base,d-.083,q)
  return {width:v-x,shift:d}
}
