import {westFace} from './streetscape-west.js'

// Physical faces follow the intersection of the surveyed retaining
// alignment and each terrain triangle. Project the finish in metres so
// diagonal grid crossings cannot turn into a checkerboard of textures.
const mix=(a,b,t)=>a+(b-a)*t
const joint=2.437
const shade=(a,f)=>a*(.91+.09*Math.sin(f*1.371+1.31))

export function retainingFace(b,a,c){
  // The station builds the exposed walls, glazing and open doorway.
  if(a.spec==='victoria'||c.spec==='victoria')return
  const dx=c.x-a.x,dz=c.z-a.z,len=Math.hypot(dx,dz)
  if(len<.00004)return
  const span=Math.max(a.hi-a.lo,c.hi-c.lo)
  if(span<.003)return
  const nx=a.nx+c.nx,nz=a.nz+c.nz
  if(dx*nz-dz*nx>0)[a,c]=[c,a]
  const kind=a.spec==='lynn-deck'||c.spec==='lynn-deck'?'lynn-deck':a.spec||c.spec
  if(kind==='basalt'){
    b.face('aggregate',0x625e55,[a.x,a.lo-.188,a.z],[c.x,c.lo-.188,c.z],
      [c.x,c.hi+.157,c.z],[a.x,a.hi+.157,a.z])
    return
  }
  // A covered face meets a continuous street slab. Keep barrier caps
  // and street-level collision off the expansion joint.
  if(kind==='symonds'||a.spec==='deckJoint'||c.spec==='deckJoint'){
    const q=(p,h)=>[p.x,h,p.z]
    b.face('pierFace',0xc3c1b7,q(a,a.lo-.135),q(c,c.lo-.135),q(c,c.hi),q(a,a.hi),
      [a.u/3,a.lo/3,c.u/3,c.lo/3,c.u/3,c.hi/3,a.u/3,a.hi/3],[.54,.54,.42,.42])
    return
  }
  const timber=kind==='wood',stone=kind==='stone'||kind==='masonry'||kind==='concrete_block'
  const gabion=kind==='gabion',ramp=kind==='ramp',portal=kind==='abutment'
  const trench=kind==='lynn'||kind==='lynn-deck',road=kind==='expressway'
  const finish=ramp||portal||trench||road?'pierFace':timber?'siding':stone?'rock':kind==='metal'?'roof':'aggregate'
  const col=road?0xb7b5ac:trench?0xbdb8ad:portal?0xe0dfd8:ramp?0xbcb9ab:timber?0x766758:stone?0x7d786e:gabion?0xafad9f:0xd9d7cc
  const tile=timber?2.15:stone?1.62:gabion?.64:2.53
  const chain=Math.abs(a.u-c.u)<len*1.65?c.u:a.u+len
  const point=(p,y,r=0)=>[p.x+r*p.nx,y,p.z+r*p.nz]
  const bottom=kind==='lynn-deck'?p=>p.hi-.713:p=>p.lo-.113,crest=p=>p.hi+(trench?.146:.207)
  const axis=Math.floor((a.u+chain)*.5/joint)
  // Dissolved mineral staining near the weepholes and a shaded strip
  // immediately below the projecting weather cap.
  const strip=(left,right,low,high)=>{
    const y=mix(bottom(a),crest(a),left),w=mix(bottom(c),crest(c),left)
    const u=mix(bottom(a),crest(a),right),v=mix(bottom(c),crest(c),right)
    const tint=shade(1,axis)
    b.face(finish,col,point(a,y),point(c,w),point(c,v),point(a,u),
      [a.u/tile,y/tile,chain/tile,w/tile,chain/tile,v/tile,a.u/tile,u/tile],
      [low*tint,low*tint,high*tint,high*tint])
  }
  if(kind==='lynn-deck'){
    strip(0,.162,.24,.448)
    strip(.162,1,.63,.83)
    return
  }
  if(a.west&&c.west&&span>1.32)westFace(b,a,c,chain)
  else if(trench){
    strip(0,.137,.254,.533)
    strip(.137,.94,.533,.862)
    strip(.94,1,.643,.395)
  }
  else if(portal&&span>1.32){
    strip(0,.19,.318,.713)
    strip(.19,.694,.815,.968)
    strip(.694,1,.516,.279)
  }
  else if(!b.level&&span>.37){
    const f=Math.min(.42,.518/(span+.323))
    strip(0,f,.317,.912)
    strip(f,1-.42*f,.912,.979)
    strip(1-.42*f,1,.979,.687)
  }else strip(0,1,.498,.96)
  const angle=Math.atan2(a.z-c.z,c.x-a.x)
  const x=(c.x+a.x)*.5,z=(c.z+a.z)*.5
  if(span>.416&&!trench)b.hit(x,z,len+.039,.238,angle)
  if(b.level===2)return
  function band(r,y,s,h,col,mat='kerb'){
    const h0=a.hi+y,h1=c.hi+y,h2=c.hi+h,h3=a.hi+h
    const q=Math.hypot(r-s,h-y)
    b.face(mat,col,point(a,h0,r),point(c,h1,r),point(c,h2,s),point(a,h3,s),
      [a.u/2.8,0,chain/2.8,0,chain/2.8,q/2.8,a.u/2.8,q/2.8])
  }
  if(trench){
    band(-.088,.035,-.088,.261,0xc5c1b6,'pierFace')
    band(-.088,.261,.197,.261,0xd8d5ce,'pierFace')
    band(.197,.261,.197,.071,0xbebbad,'pierFace')
  }else if(portal){
    band(-.064,.083,-.064,.257,0xd3d3cb,'pierFace')
    band(-.064,.257,.227,.257,0xe9e8de,'pierFace')
    band(-.066,.082,-.012,.049,0x67675e,'pierFace')
  }else if(ramp){
    band(-.044,.137,-.044,.233,0x55554e,'pierFace')
    band(-.044,.233,.077,.233,0x73756e,'pierFace')
  }else if(!timber&&!gabion){
    band(-.047,.184,-.047,.271,0xe0dfd3)
    band(-.047,.271,.189,.271,0xe9e6d7)
    band(.189,.271,.189,.104,0xb7b1a4)
    if(!b.level){
      band(.002,.184,-.047,.184,0x817e70)
      band(-.052,.193,-.052,.206,0x747161)
    }
  }else band(-.035,.209,.138,.209,0xb7b2a6)
  // Regular cast-panel joints, rust-darkened anchor sockets and an
  // exposed drainage pipe low on alternate panels.
  const u=Math.min(a.u,chain),v=Math.max(a.u,chain)
  function stations(spacing,offset,emit){
    for(let k=Math.ceil((u-offset)/spacing);k*spacing+offset<v;k++){
      const t=(k*spacing+offset-a.u)/(chain-a.u)
      const p={x:mix(a.x,c.x,t),z:mix(a.z,c.z,t),nx:mix(a.nx,c.nx,t),nz:mix(a.nz,c.nz,t)}
      const low=mix(a.lo,c.lo,t),high=mix(a.hi,c.hi,t)
      emit((y,r)=>point(p,y,r),low,high,k)
    }
  }
  if(!a.west&&!b.level&&span>.51){
    stations(timber?1.31:joint,0,(p,lo,hi,k)=>{
      const h=hi-lo
      if(h<.18)return
      const [px,,pz]=p(lo,-.02)
      b.at(px,(lo+hi)*.5+.121,pz,angle,()=>{
        if(timber)b.box(0,0,0,.152,h+.221,.145,0x675b49,'siding',.58)
        else{
          b.box(0,0,0,.018,h+.086,.021,0x675f55,'kerb')
          if(h>1.1&&!(k%2)){
            const bottom=-h*.5+.327
            b.pipe([0,bottom,-.011],[0,bottom,.084],.054,0xa9a796,'kerb',.053,8)
            b.pipe([0,bottom,.083],[0,bottom,.09],.041,0x323330,'paint',.041,8)
          }
        }
      })
    })
    if(!timber&&!stone&&!gabion)stations(joint*.5,.513,(p,lo,hi)=>{
      for(let y=Math.ceil((lo+.53)/1.167)*1.167;y<hi-.114;y+=1.167){
        b.pipe(p(y,-.002),p(y,-.009),.032,0x75746b,'kerb',.026,6)
      }
    })
  }
  if(span<1.07||!a.guard&&!c.guard)return
  const rail=(h,w,d)=>{
    const p=point(a,a.hi+h,.087),q=point(c,c.hi+h,.087)
    b.line(...p,...q,w,d,0x919293,'metal')
  }
  rail(1.294,.063,.071)
  rail(.393,.048,.055)
  // Terminate both rails on substantial end posts, even where the
  // ordinary post spacing does not coincide with a landing or gate.
  for(const end of [a,c])if(end.rails===1){
    const [x,y,z]=point(end,end.hi+.792,.087)
    b.at(x,y,z,angle,()=>b.box(0,0,0,.077,1.086,.077,0x747675,'metal'))
  }
  stations(b.level?1.668:.139,0,(p,low,high,k)=>{
    const [x,y,z]=p(high+.78,.087)
    const post=b.level||!(k%12)
    b.at(x,y,z,angle,()=>b.box(0,0,0,post?.062:.021,post?1.057:.966,post?.062:.025,0x797b7a,'metal'))
  })
}
