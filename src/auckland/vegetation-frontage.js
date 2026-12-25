// Clipped hedges and uneven planted strips measured along parcel guides.
// A guide represents geometry only. It does not imply a planted hedge.
// Rebuild the small index with scripts/auckland/vegetation-frontage.py
// when regenerating the underlying parcels.
import {gardenEdges} from './streetscape-edges.js'
import rows from './vegetation-frontage-data.js'
import screens from './vegetation-screen-data.js'
import {hash,clamp,jitterSeed,nearSegment} from './world.js'
import {usableRoad} from './streetscape-verge.js'
import {survey} from './streetscape-survey.js'
import {gardenWalls,nearFixture,hedgeFaces} from './vegetation-hedgerows.js'

const decoded=new WeakMap()

export function roadsideHedges(tile){
  if(!tile.parcels?.length)return []
  let result=decoded.get(tile)
  if(result)return result
  const key=tile.i+'_'+tile.j
  result=[]
  decoded.set(tile,result)
  if(rows[key])decode(rows[key],tile,result,false)
  if(screens[key])decode(screens[key],tile,result,true)
  const measured=gardenEdges(tile)?.hedges
  if(measured)result.push(...measured)
  return result
}

function decode(code,tile,result,laser){
  const packet=atob(code),read=i=>packet.charCodeAt(i)
  const bytes=tile.parcels
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  for(let i=0;i+4<packet.length;i+=5){
    const id=read(i)+256*read(i+1)
    const range=read(i+2)+256*read(i+3),profile=read(i+4)
    const k=10*(id&8191)
    if(bytes[k+8]!==1)continue
    const ax=tile.x+view.getInt16(k,true)*.05,az=tile.z+view.getInt16(k+2,true)*.05
    const dx=tile.x+view.getInt16(k+4,true)*.05-ax,dz=tile.z+view.getInt16(k+6,true)*.05-az
    const span=Math.hypot(dx,dz)
    // Reversed station ranges indicate variable, untrimmed foliage.
    const start=range&127,end=(range>>7)&127,natural=start>end
    const a=.4*Math.min(start,end),b=.4*Math.max(start,end)
    if(b-a<5.245||b>span+.201)continue
    const tx=dx/span,tz=dz/span
    const shift=.15*((profile>>6)*4+(range>>14)-8)
    const x=ax+tx*(a+b)*.5,z=az+tz*(a+b)*.5
    const depth=.8+.2*(id>>13),height=.05*(profile&63)
    // A measured screen must still leave room for the offset crown.
    const screen=(bytes[k+9]>>2)*.04
    if(screen&&(height<screen+.255||depth<1.59||Math.abs(shift)<.299))continue
    result.push({x,z,tx,tz,shift,length:b-a,depth,height,natural,screen,laser})
  }
}

// A row runs parallel to the frontage. Grow it immediately inside the
// boundary so that a street-facing trim plane can also sit behind a rail
// or letterbox. Existing walls, footways and trunks win when space is
// tight. Never move a measured tree to accommodate a low return.
function alignment(world,row){
  const {x,z,tx,tz,shift,depth}=row
  const a=world.roadAt(x,z,11.43,usableRoad)
  if(!a||!(a.road.flags&128)||a.d<a.road.half+1.203||
     Math.abs(a.road.tx*tx+a.road.tz*tz)<.813)return
  const inside=(z-a.z)*tx-(x-a.x)*tz>0?1:-1
  // Leave a return on the public side of a solid screen unassigned.
  // For the looser rows require overlap with the private garden.
  if(row.screen&&inside*shift<=0||row.natural&&inside*shift<-.391*depth)return
  // Low-level laser profiles resolve the horizontal shelf separately
  // from the taller canopy. Preserve its offset and depth, even if the
  // outer trim projects a little past the lot line onto the berm.
  if(row.edge){
    // A measured garden strip gets its own space in the fence run.
    // Keep its centre on the garden side of the walking surface.
    const rz=depth*(row.clipped?.254:.369)
    const d=inside*Math.max(inside*shift,row.behind?rz*1.12+.34:row.clipped?rz+.384:rz*.89+.144)
    return {cx:x-tz*d,cz:z+tx*d,rz}
  }
  if(row.laser){
    if(inside*shift<-.23)return
    const d=inside*Math.max(inside*shift,.112)
    return {cx:x-tz*d,cz:z+tx*d,rz:depth*.446}
  }
  const rz=clamp(depth*.347,.352,.728)
  const d=inside*Math.max(inside*shift,rz*1.094+.332)
  return {cx:x-tz*d,cz:z+tx*d,rz}
}

// Test three stations along the planting envelope so a crossing wall
// or clipped return cannot pass through its end. Surveyed hedges take
// precedence over this secondary inference.
function overlaps(obstacles,x,z,tx,tz,span,depth,count=obstacles.length){
  for(let k=0;k<count;k++){
    const e=obstacles[k]
    const m=depth+(e.k===7||e.kind==='hedge'?.755:e.k===6?.288:.19)
    if(nearSegment(x,z,e.ax,e.az,e.bx,e.bz)>(span+m)**2)continue
    if(!span)return true
    const r=m*m+span*span*.251
    for(let i=-1;i<=1;i++)
      if(nearSegment(x+i*tx*span,z+i*tz*span,e.ax,e.az,e.bx,e.bz)<r)return true
  }
  return false
}

// A shop apron can extend beyond the cut through the footpath. Keep
// the ends and corners of a measured clipped row off those paved pads.
function overApron(site,x,z,tx,tz,span,depth){
  if(!site.pads?.length)return false
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    if(!i&&!j)continue
    const u=span*1.107*i,v=depth*1.107*j
    if(site.paved(x+tx*u-tz*v,z+tz*u+tx*v))return true
  }
  return false
}

const colours=[
  [.816,.889,.737],[.886,.923,.718],[.829,.901,.874],[.786,.879,.741],
  [.898,.908,.801],[.947,.956,.71],[.834,.883,.823],[.967,.914,.789]
]

export function frontageHedges(site,place){
  const {block:b,world}=site
  let walls,obstacles,fixed
  const band=b.size*.5+1.78
  for(const s of world.near(b.cx,b.cz,band+25.4))for(const row of roadsideHedges(s)){
    const {x,z,tx,tz,length,height,natural,depth}=row
    if(Math.abs(x-b.cx)>band+Math.abs(tx)*length*.5||
       Math.abs(z-b.cz)>band+Math.abs(tz)*length*.5)continue
    const frame=alignment(world,row)
    if(!frame)continue
    let {cx,cz,rz}=frame
    // The colour and surface survey uses samples 44.3 cm apart.
    // Require a broad strip (four samples), or a separately measured
    // low laser shelf, before fitting the garden side of the foliage.
    const side=(cz-z)*tx-(cx-x)*tz
    const room=depth*.5+Math.sign(side)*row.shift-Math.abs(side)
    const inner=!row.edge&&(row.laser||depth>=1.8)&&room>=0
    if(!walls){
      walls=(site.lotWalls??=gardenWalls(b,world)).walls
      fixed=walls.length
      obstacles=walls.concat(survey(b,4).lines.filter(e=>e.k>=4&&e.k<=8))
    }
    // A setback can put a hedge wholly behind the observed strip.
    // Restore its axis where the midpoint clears the pavement and
    // fixed walls. At this length the midpoint is in the path queries
    // of both cells. Do not use plants owned by just one of them.
    if(room<-.25&&length<=12){
      const X=x-tz*row.shift,Z=z+tx*row.shift
      const radius=Math.max(1,depth*.5)+.08
      if(site.clear(X,Z,radius)&&!overlaps(walls,X,Z,tx,tz,0,radius,fixed)&&
         !nearFixture(site,X,Z,radius)){
        cx=X;cz=Z
      }
    }
    const key=hash(x,z,68319),rnd=jitterSeed(key)
    const hue=colours[key%colours.length],light=rnd(6.08,8.54)
    // A broad raised strip needs overlapping side branches. Keep the
    // open habit for narrow crowns, and a shorter form for low beds.
    // Species are estimated from the measured height and depth.
    const tall=natural&&height>1.55
    const form=!natural?'hedge':!tall?'hebe':depth>=1.68?'griselinia':'karamu'
    // Griselinia reaches 92–94% of its height parameter across LODs.
    const top=form==='griselinia'?1.092:1.024
    const yaw=Math.atan2(-tz,tx)
    const pitch=row.clipped?.834:row.edge?.717+rz*.388:row.laser?.66+rz*.823:natural?.862+rz*.587:.77+rz*.432
    const n=Math.ceil(length/pitch),step=length/n
    const phase=rnd(0,6.283)
    // The dense template reaches its full height. A broad measured
    // shelf already includes the outer growth at the top of the row.
    const trimHeight=row.clipped?height-.127:height
    // Isolated returns can be a vine on a fence. Require room for an
    // adjacent plant on this same surveyed line. Check the neighbour
    // across block boundaries too, so a row does not disappear there.
    const occupied=[],ready=[],next=!natural&&hedgeFaces(key)
    for(let i=0;i<n;i++){
      const face=natural?undefined:next()
      const t=(i+.5)*step-length*.5
      let X=cx+tx*t,Z=cz+tz*t
      if(Math.abs(X-b.cx)>band||Math.abs(Z-b.cz)>band)continue
      const u=jitterSeed(key+i*7541)
      let span=step*(row.laser?u(.572,.598):tall?u(.688,.745):u(.602,.647)),r=rz*u(.959,1.031)
      // The clipped templates have square corners. The open shrubs
      // have a measured radial bound, including the outer leaf tips.
      let extent,margin
      for(let pass=0;pass<=(row.clipped||inner?1:0);pass++){
        if(pass&&inner){
          // When a wall or pavement prevents full depth, keep the
          // same station and height. Leave at least half a pitch on
          // each side. Move at most one station of the source grid
          // towards the inner shoulder, with the same clearance tests.
          span*=natural?.87:.92
          r*=natural?.8:.688
          const radius=natural?(tall?.947:1.107)*Math.max(span,r):r*1.107
          const d=Math.sign(side)*clamp(room-radius,0,.4)
          X-=tz*d;Z+=tx*d
        }else if(pass){span*=.816;r*=.688}
        extent=natural?(tall?.947:1.107)*Math.max(span,r):1.107*Math.hypot(span,r)
        margin=extent+.067
        if(site.vacant(X,Z,Math.max(r,span))&&
           !overlaps(obstacles,X,Z,tx,tz,natural?0:span*1.09,natural?extent:r*1.094)&&
           site.clear(X,Z,margin,margin+.09)&&!site.paved(X,Z)&&!nearFixture(site,X,Z,margin)&&
           (!(row.laser||row.edge)||!overApron(site,X,Z,tx,tz,span,r)))break
        margin=0
      }
      if(!margin)continue
      const h=natural?Math.min(3.36,height*(top+Math.sin(i*1.173+phase)*.097+u(-.083,.062))):
        trimHeight*(1.014+Math.sin(i*.947+phase)*.021+u(-.013,.009))
      // The denser broadleaf has longer lateral shoots. Fit its full
      // crown inside the same clearance disc at every distance.
      const cap=form==='griselinia'?extent/1.163:Infinity
      ready[i]={X,Z,face,span:Math.min(span,cap),r:Math.min(r,cap),h,margin,shade:light+u(-.33,.345)}
    }
    for(let i=0;i<n;i++){
      if(!ready[i]||!ready[i-1]&&!ready[i+1])continue
      const {X,Z,h,r,span,margin,shade,face}=ready[i]
      const angle=natural?yaw+phase+2.4*i:yaw
      if(!b.covers(X,Z)||!place(site,form,X,Z,h,r,{span,face,yaw:angle,hue,light:shade,bed:natural,
        bank:true,wall:margin+.09,margin}))continue
      b.crowns.at(-1).frontage=true
      if(row.laser||row.edge){
        if(row.laser)b.crowns.at(-1).screenReturn=true
        else {
          b.crowns.at(-1).edgeReturn=true
          if(row.clipped)b.crowns.at(-1).twoTiers=true
        }
        // Do not superimpose inferred under-canopy shrubs on a resolved strip.
        const resolved=site.screens??=[]
        resolved.push({x:X,z:Z,tx,tz,along:span*1.08,across:r*1.08})
      }
      occupied.push({x:X,z:Z,ax:X-span*tx,az:Z-span*tz,bx:X+span*tx,bz:Z+span*tz,
        length:2*span,kind:'hedge',height:h})
    }
    // Keep later flower beds and garden accents off this strip.
    walls.push(...occupied)
    obstacles.push(...occupied)
  }
}
