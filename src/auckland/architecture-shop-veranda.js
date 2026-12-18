// Clear roll-down weather screens enclose the dining veranda. Fold each
// return in a narrow concertina beside its post. The transparent face,
// the edge beads and the furniture behind it are physically separate.
import {shade} from '../mesh.js'

const graphite=0x373936,metal=0x66645f,chalk=0xdedbce

export function cafeScreen(b,l,r,base,head,trim,closed=true){
  const x=(l+r)*.5,d=r-l,y=(base+head)*.5
  if(closed){
    const a=base+.137,c=head-.083
    const m=a+.65*(c-a)
    const colour=0x62706f
    const p=(t,y,z)=>[l+d*t,y,z]
    const n=b.level?1:4
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n
      const wave=u=>.044+.019*Math.sin(u*Math.PI)
      b.face('balustrade',colour,p(u,a,.017),p(v,a,.017),p(v,m,wave(v)),p(u,m,wave(u)))
      b.face('balustrade',colour,p(u,m,wave(u)),p(v,m,wave(v)),p(v,c,.026),p(u,c,.026))
    }
    b.box(x,base+.088,.036,d,.137,.048,0x48423c)
    b.box(x,head-.061,.037,d,.124,.069,0x6c6459)
    for(const e of [l,r]){
      b.box(e,y,.053,.037,head-base,.072,0x504d44)
      if(!b.level)b.box(e,y,.093,.009,head-base,.008,0x85827a)
    }
  }
  b.box(x,head+.042,.015,d,.113,.151,trim)
  if(!b.level){
    b.pipe([l,head-.016,.127],[r,head-.016,.127],.046,0xbdb4a0,'paint',.046,8)
    for(const e of [l+.071,r-.071])b.box(e,head-.001,.094,.056,.153,.139,graphite)
    if(!closed)for(let i=0;i<5;i++){
      const u=l+i*.031
      const colour=i%2?graphite:0x47443f
      b.box(u,y,.079,.029,head-base-.096,.074+i*.003,colour)
    }
  }
}

export function diningBay(b,x,y,z,index){
  b.at(x,y,z,0,()=>{
    const dark=index%3===2
    const tone=dark?0x504a42:chalk
    b.box(0,.723,0,1.234,.072,.689,0x96755b)
    b.box(0,.647,0,1.13,.086,.541,0x87674e)
    for(const side of [-1,1]){
      const a=side*.473
      b.box(a,.322,0,.062,.663,.492,metal)
      if(b.level)continue
      b.at(a,0,.553,side*.173+Math.PI,()=>{
        b.box(0,.45,0,.451,.061,.448,tone)
        b.at(0,.698,-.208,0,()=>b.box(0,0,0,.469,.139,.052,tone),-.14)
        for(const t of [-1,1]){
          b.box(.193*t,.528,-.179,.044,.292,.037,tone)
          for(const u of [-1,1])
            b.line(.158*t,.43,.154*u,.23*t,.006,.21*u,.031,.033,0x9b7d5b)
        }
      })
    }
    if(!b.level){
      b.pipe([.323,.762,-.128],[.323,.864,-.128],.063,chalk,'paint',.073,8)
      b.pipe([-.209,.758,.067],[-.209,.772,.067],.103,chalk,'paint',.137,10)
      b.box(0,.93,-.166,.217,.321,.033,0x767266)
    }
  })
}

// Octagonal fabric gores have separate facets and an exposed seam on
// each brace. Clear a standing visitor under the rim above the benches.
function parasol(b,h,r,seed){
  const n=8
  const rim=h-.344
  b.pipe([0,-.04,0],[0,h+.068,0],.028,metal,'metal',.024,8)
  const point=(i,w,y)=>{
    const a=(i+.5)*Math.PI*2/n
    return [w*Math.cos(a),y,-w*Math.sin(a)]
  }
  const colour=seed%2?0x565853:0x484a49
  for(let i=0;i<n;i++){
    const a=point(i,r,rim),k=point(i+1,r,rim),top=[0,h,0]
    b.face('paint',shade(colour,i%3?.978:1.05),top,a,k)
    b.face('paint',shade(colour,.668),top,k,a)
    if(b.level)continue
    const t=point(i,r*.974,rim-.013)
    b.pipe([0,h-.018,0],t,.016,metal,'metal',.013,6,false)
    b.pipe([0,h-.424,0],point(i,r*.41,h-.164),.012,metal,'metal',.011,5,false)
    b.pipe(a,k,.009,colour,'paint',.009,5,false)
  }
}

export function picnicSetting(b,x,z,yaw,r,seed){
  const q=b.worldPoint(x,0,z)
  const y=b.ground(q.x,q.z)+.143-q.y
  b.hit(x,z,2.297,1.714,yaw)
  if(b.level>1)return
  b.at(x,y,z,yaw,()=>{
    const teak=seed%2?0x97745a:0x937257
    for(const s of [-1,1]){
      const u=.786*s
      b.box(u,.316,0,.093,.122,1.512,teak)
      for(const t of [-1,1])b.line(u,.74,t*.329,u,-.05,t*.74,.115,.098,teak)
      b.box(0,.416,.68*s,2.34,.079,.31,teak)
    }
    for(let i=0;i<5;i++)b.box(0,.77,(i-2)*.163,2.311,.071,.155,shade(teak,.909+.041*i))
    b.box(0,.651,0,1.61,.117,.11,teak)
    parasol(b,2.602,r,seed)
  })
}
