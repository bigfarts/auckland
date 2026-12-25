// Stepped front garden walls. Lay brick and concrete block courses
// horizontally even on an incline. The level of a pier is determined
// by the higher of its two adjoining panels, including any metalwork.
import {shade} from '../mesh.js'
import {cap} from '../joinery.js'
import {mix,noise} from './world.js'
import {veneerUV} from './architecture-veneer.js'

const clay=[0x9c5947,0xa35f46,0x965143,0x804c43,0xac7150,0x995f51,0x854636]
const buff=[0xcfab84,0xad8159,0xba8d65,0xae7964,0xb88d69]
const blocks=[0xb3aca0,0xbebbac,0xb0aba1,0xc6c2b8,0xb5b4ab]
const iron=[0x283130,0x2a2a2b,0x35403c,0x252c29]
export function wallTone(key,kind){
  const palette=kind==='block'?blocks:key%9===3?buff:clay
  return palette[(key>>>9)%palette.length]
}

// Use the same fired clay, filtered joints and tooled mortar as house
// walls. One firing lot and course datum apply to both faces and the
// piers. Damp shading follows the soil while the beds remain horizontal.
function brickFace(b,bond,a,c,low,top){
  const [x,z,u,left]=a,[s,t,v,right]=c
  const {datum,col}=bond
  function band(l,r,p,q,foot,head){
    const uv=veneerUV(bond,u,v,l-datum,p-datum)
    uv[3]+=r-l
    uv[5]+=q-p
    b.face('homeBrick',col,[x,l,z],[s,r,t],[s,q,t],[x,p,z],uv,[foot,foot,head,head])
  }
  if(b.level)return band(low,low,top,top,.534,.971)
  const l=Math.min(top-.027,left+.195),r=Math.min(top-.027,right+.195)
  band(low,low,l,r,.246,.879)
  band(l,r,top,top,.879,.971)
}

function upright(b,x,y,top,d,id,col,datum,bond,grade){
  const half=d*.5
  if(bond){
    // One 230 mm stretcher turns into two headers on the next face.
    // Offset by half a course horizontally at each return to avoid
    // thin slivers at the corners of a pier.
    const a=x-half,c=x+half
    const ring=[[a,half],[c,half],[c,-half],[a,-half]]
    const start=Math.round((x+bond.offset)/.24)*.24
    for(let j=0;j<4;j++){
      const u=start+.36*j
      brickFace(b,bond,[...ring[j],u,grade],[...ring[(j+1)%4],u+d,grade],y,top)
    }
    return
  }
  const v=y-datum,h=top-datum
  const uv=[0,v,d,v,d,h,0,h]
  for(const side of [-1,1]){
    const k=half*side
    b.face(id,col,[x-k,y,k],[x+k,y,k],[x+k,top,k],[x-k,top,k],uv,[.51,.51,.95,.95])
    b.face(id,col,[x+k,y,k],[x+k,y,-k],[x+k,top,-k],[x+k,top,k],uv,[.51,.51,.95,.95])
  }
}

// A header coping has separate fired-clay faces and a thin exposed joint.
// One continuous bed fills the 8 mm gaps and the small overhang underneath.
function headers(b,a,c,y,col,key){
  const m=(a+c)*.5
  const n=Math.max(1,Math.round((c-a)/.119))
  b.box(m,y+.029,0,c-a,.068,.226,0xad9e87,'aggregate',.64)
  for(let i=0;i<n;i++){
    const l=mix(a,c,i/n)+.004,r=mix(a,c,(i+1)/n)-.004
    if(r<=l)continue
    const h=y+.073+noise(l,y,key)*.004
    const z=.117+noise(l,h,key)*.003
    const tint=shade(col,.75+.394*noise(l,83,key))
    const top=[.86,1,1,.86]
    b.face('aggregate',tint,[l,h,z],[r,h,z],[r,h,-z],[l,h,-z],
      [.21*l,.2,.21*r,.2,.21*r,.34,.21*l,.34],top)
    for(const side of [-1,1]){
      const p=z*side,u=side>0?l:r,v=side>0?r:l
      b.face('aggregate',tint,[u,y,p],[v,y,p],[v,h,p],[u,h,p],
        [.412*l,.243,.412*r,.243,.412*r,.272,.412*l,.272],[.75,.72,1,1])
    }
  }
}

// Flat-bar fencing with square uprights. A low-set double rail and
// small spear heads are reserved for older villa and bungalow gardens.
function ironwork(b,a,c,y,h,s){
  const len=c-a
  if(len<.079)return
  const panel=s.boards?.screen
  const col=panel?.colour??iron[s.key%iron.length]
  const traditional=s.legacy&&(s.key&8)
  const top=y+h-.03
  const cross=traditional?top-.102:top
  const low=y+.067
  const n=Math.max(1,Math.round(len/(panel?.pitch??.121)))
  b.box((a+c)*.5,low,0,len,.026,.038,col,'metal')
  b.box((a+c)*.5,cross,0,len,.041,.043,col,'metal')
  if(traditional&&!b.level)b.box((a+c)*.5,cross-.088,0,len,.019,.036,col,'metal')
  for(let i=0;i<n;i++){
    const x=mix(a,c,(i+.5)/n),w=.009
    if(b.level){
      b.face('far',col,[x-w,low,0],[x+w,low,0],[x+w,top,0],[x-w,top,0])
      continue
    }
    const head=traditional?top-.035:top
    for(const sign of [-1,1]){
      const k=sign*w
      b.face('metal',col,[x-k,low,k],[x+k,low,k],[x+k,head,k],[x-k,head,k])
      b.face('metal',col,[x+k,low,k],[x+k,low,-k],[x+k,head,-k],[x+k,head,k])
    }
    if(traditional){
      const tip=[x,top+.031,0]
      for(const sign of [-1,1]){
        const k=sign*.021
        b.face('metal',col,[x-k,head,.47*k],[x+k,head,.47*k],tip)
        b.face('metal',col,[x+k,head,.47*k],[x+k,head,-.47*k],tip)
      }
    }
  }
}

// Framed horizontal slats between masonry piers. A retracted sliding
// leaf sits behind the fence, leaving the kerb crossing unobstructed.
function screenPanel(b,l,r,y,h,z,screen){
  const {pitch,colour}=screen
  const w=r-l,m=(l+r)*.5
  if(b.level){
    b.box(m,y+h*.5,z,w,h,.056,shade(colour,.89),'metal')
    return
  }
  for(const x of [l+.022,r-.022])b.box(x,y+h*.5,z,.044,h,.067,colour,'metal')
  for(const v of [y+.019,y+h-.019])b.box(m,v,z,w,.038,.068,colour,'metal')
  const count=Math.max(1,Math.round((h-.078)/pitch)),step=(h-.078)/count
  for(let i=0;i<count;i++){
    const v=y+.039+(i+.5)*step
    b.box(m,v,z,w-.071,step*.83,.026,colour,'metal',.814)
  }
}

export function gardenWall(b,e,lo,hi,s,join,scoria){
  const {kind,h,col,key}=s
  const stone=kind==='basalt',brick=kind==='brick',block=kind==='block'
  const screen=s.boards?.screen
  const rail=screen?.height||s.rail||0,plain=s.boards?.plain
  const pier=screen?.pier??(stone?.293:brick?.23:block?.278:.273)
  const id=stone?'aggregate':brick?'homeBrick':block?'archBlock':'plaster'
  const depth=stone&&s.boards?.thickness
  const w=depth||(plain&&kind==='wall'&&s.boards.thickness)||(stone?.226:brick?.211:block?.191:.197)
  // Mortar belongs to the bed behind each stone. At block scale
  // retain the average face colour when the relief is omitted.
  const paint=stone?(!b.level&&s.boards?.mortar)||shade(col,.761):col
  const brickCap=brick&&!screen&&key%4!==1
  const cope=depth?.064:plain?.026:brickCap?.075:stone?.061:.053
  const trim=brick||block?key%2?0xbdb3a4:0xd4c9b5:stone?shade(col,1.139):shade(col,.952)
  const ground=e.ground
  const span=hi-lo
  const L=ground(lo),R=ground(hi)
  const pitch=stone?1.941:rail?2.348:2.722
  // A surveyed flush plaster panel has a continuous head up to
  // the observed step, without intermediate piers or mouldings.
  const n=screen?screen.stops.length+1:plain?1:Math.max(1,Math.min(Math.ceil(span/.843),
    Math.ceil(Math.max(span/pitch,Math.abs(R-L)/.236))))
  // 76 mm stretchers plus 10 mm of mortar.
  const course=brick?.086:block?.2:.046
  const datum=ground((lo+hi)*.5)+h-cope-rail
  const offset=(brick?.24:.242)*(key%5)
  const bond=brick?{salt:key,modern:s.legacy===false,datum,col,offset}:null
  const posts=[]
  for(let j=0;j<=n;j++){
    const x=screen&&j>0&&j<n?lo+screen.stops[j-1]:mix(lo,hi,j/n)
    const y=j===0?L:j===n?R:ground(x)
    posts.push({x,y,high:y+h-.038})
  }
  for(let i=0;i<n;i++){
    const p=posts[i],q=posts[i+1]
    const a=p.x,c=q.x,m=(a+c)*.5,len=c-a
    const base=ground(m)
    const z=w*.5
    const centre=base+h-cope-rail
    const rise=Math.max(p.y,q.y,base)+.132
    const top=datum+course*Math.max(Math.round((centre-datum)/course),Math.ceil((rise-datum)/course))
    const lower=Math.min(p.y,q.y,base)-.273
    const shoulder=top+cope
    p.high=Math.max(p.high,shoulder+rail)
    q.high=Math.max(q.high,shoulder+rail)
    // Keep joints on successive bays in register. The rear of the
    // wall uses the same scale and weathered kick as the street face.
    const scale=brick||block?1:stone?.404:.5
    const j=(lower-datum)*scale,t=(top-datum)*scale
    const u=a*scale+offset,v=c*scale+offset
    const ao=stone?[.621,.621,.82,.82]:[.497,.517,.948,.946]
    if(brick){
      brickFace(b,bond,[a,z,u,p.y],[c,z,v,q.y],lower,top)
      brickFace(b,bond,[c,-z,v,q.y],[a,-z,u,p.y],lower,top)
    }else{
      b.face(id,paint,[a,lower,z],[c,lower,z],[c,top,z],[a,top,z],[u,j,v,j,v,t,u,t],ao)
      b.face(id,paint,[c,lower,-z],[a,lower,-z],[a,top,-z],[c,top,-z],[v,j,u,j,u,t,v,t],ao)
    }
    if(!b.level&&stone){
      const seed=key+Math.floor(m*2)
      if(depth){
        // A freestanding pier is exposed on all sides. The relief
        // generator assumes a 226 mm core centred on its local Z axis.
        const skin=(x,d,yaw,span,k)=>b.at(x,0,d,yaw,()=>
          scoria(b,-span*.5,span*.5,lower,top,seed+k,1,s.boards))
        skin(m,z-.113,0,len,0)
        skin(m,.113-z,Math.PI,len,41)
        skin(a+.113,0,-Math.PI*.5,w,82)
        skin(c-.113,0,Math.PI*.5,w,123)
      }else scoria(b,a,c,lower,top,seed)
    }
    if((plain||stone)&&!rail){
      // Stone walls use only end piers. The short returns close the
      // risers where the level of the coping changes along a slope.
      b.face(id,col,[a,lower,-z],[a,lower,z],[a,top,z],[a,top,-z])
      b.face(id,col,[c,lower,z],[c,lower,-z],[c,top,-z],[c,top,z])
    }
    const l=a+(i===0||!stone||rail?pier*.5:0)
    const r=c-(i===n-1||!stone||rail?pier*.5:0)
    if(brickCap&&!b.level&&r-l>.092)headers(b,l-.012,r+.012,top,col,key)
    else b.box(m,top+cope*.476,0,len+.004,cope+.003,w+.043,
      brickCap?shade(col,.91):trim,stone?'rock':'aggregate',.779)
    if(!plain&&!stone&&!b.level){
      const d=shade(col,brick?.607:.735)
      b.box(m,top-.015,0,len,.024,w+.012,d,brick?'aggregate':'plaster')
      if(!block&&!brick){
        b.box(m,top-.083,0,len,.104,w+.023,shade(col,1.032),'plaster',.887)
        const l=Math.min(base+.116,top-.18)
        b.box(m,(l+lower)*.5,0,len,l-lower,w+.021,shade(col,.824),'plaster',.429)
      }
    }
    if(screen&&!screen.bars)screenPanel(b,l,r,shoulder,rail,0,screen)
    else if(rail)ironwork(b,l-.006,r+.006,shoulder,rail,s)
  }
  for(let i=0;i<=n;i++){
    if(plain||join&&!i||stone&&i>0&&i<n&&!rail)continue
    const {x,y,high}=posts[i]
    const top=high+(stone?.061:.073)
    const foot=Math.min(y-.194,top-.28)
    upright(b,x,foot,top,pier,stone?'rock':id,col,datum,bond,y)
    if(b.level)b.box(x,top+.032,0,pier+.048,.071,pier+.048,trim)
    else if(brickCap&&(key&4)){
      b.box(x,top+.028,0,pier+.024,.058,pier+.024,shade(col,.904),'aggregate',.692)
      b.box(x,top+.079,0,pier+.049,.058,pier+.049,shade(col,.648),'aggregate')
    }else cap(b,x,top,pier,trim,true)
  }
  if(screen?.slide){
    const [width,height,n]=screen.slide,z=-pier*.5-.108
    const left=lo+.022,step=width/n
    const y=Math.max(ground(left,z),ground(left+width,z))+.045
    for(let j=0;j<n;j++)screenPanel(b,left+j*step,left+(j+1)*step,y,height,z,screen)
    b.hit(left+width*.5,z,width,.086)
  }
  // Retain the full clearance of the overhanging pier caps.
  b.hit((lo+hi)*.5,0,hi-lo,screen?pier+.042:brick?.282:Math.max(pier,w+.032))
}
