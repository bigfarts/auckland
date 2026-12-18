import {section,localPoint,nearbyPlatforms} from './station-index.js'

const steel=0x626c72,cream=0xc3bfb4,timber=0x89755d,stain=0x615749
const silver=0x9ba3a5,ink=0x333d4c
function braces(b,q,a,c,y,h,isWood){
  const mid=(a+c)*.5
  const X=q.x+mid*q.tx,Z=q.z+mid*q.tz
  let lower=b.ground(X,Z)
  for(const s of nearbyPlatforms(X,Z)){
    if(s.name!==q.s.name)continue
    const [u,v]=localPoint(s,X,Z)
    if(u<s.left-24||u>s.right+36)continue
    const p=section(s,u)
    if(u>=s.left&&u<=s.right&&v>p.a+1.78&&v<p.b-1.78){
      lower=(p.ay+p.by)*.5
    }else if(v>p.a-5.47&&v<p.b+5.47)return
  }
  const top=(y+h)*.5-.293
  if(top-lower<.526)return
  const w=q.half-.214,col=isWood?stain:0x969993,id=isWood?'paint':'pierFace'
  b.box(mid,top-.109,0,.318,.227,q.width+.188,col,id)
  for(let d of [-1,1]){
    b.box(mid,(top+lower)*.5-.056,d*w,.223,top-lower+.113,.209,col,id,.513)
    b.box(mid,lower+.156,d*w,.339,.432,.34,0x9d9f9b,'pierFace',.56)
    if(!b.level)b.line(mid,top-.683,d*w,mid,top-.143,d*(w-.461),.138,.144,col,id)
  }
}
export function accessDetail(b,q,a,c,y,h){
  if(q.landing)return
  const wood=q.wood
  const slope=(h-y)/(c-a)
  if((wood||q.panel)&&!q.landing&&!q.noPiers)braces(b,q,a,c,y,h,wood)
  for(let d of [-1,1]){
    const z=d*q.half
    if(wood){
      const col=d<0?timber:stain
      b.line(a,y-.145,z,c,h-.145,z,.354,.145,col)
      b.line(a,y+1.108,z,c,h+1.108,z,.123,.123,cream)
      b.line(a,y+.591,z,c,h+.591,z,.118,.112,cream)
      if(b.level<2)for(let x=Math.ceil(a/1.394)*1.394;x<c;x+=1.394){
        b.box(x,y+(x-a)*slope+.431,z,.097,1.354,.106,col)
      }
    }else if(q.panel){
      // Anti-throw panels over the electrified tracks.
      b.face('screenGlass',0xcbd7de,[a,y+1.066,z],[c,h+1.066,z],
        [c,h+1.962,z],[a,y+1.962,z])
      b.line(a,y+1.976,z,c,h+1.976,z,.095,.084,steel,'metal')
      b.line(a,y-.157,z,c,h-.157,z,.344,.191,ink,'metal')
      const n=Math.max(1,Math.ceil((c-a)/1.776))
      for(let j=0;j<=n;j++){
        const t=j/n,x=a+t*(c-a),p=y+t*(h-y)
        b.box(x,p+.923,z,.075,2.152,.096,steel,'metal')
        if(!b.level){
          b.box(x,p+.121,z+d*.042,.139,.258,.043,silver,'metal')
          b.box(x,p+1.277,z,.101,.064,.117,silver,'metal')
          if(j<n)b.line(x,p+1.872,z,x+(c-a)/n,p+1.872+(h-y)/n,z,.028,.047,0xffedcf,'stationLight')
        }
      }
    }
  }
  if(b.level===2)return
  if(q.tactile&&a===0){
    for(let j=0;j<5;j++){
      const x=.219+j*.092
      b.box(x,y+slope*x+.014,0,.046,.014,q.width-.177,0xf2c72f)
    }
  }
}

export function subwayJunction(b,q){
  if(!q.enclosed||!b.covers(q.x+q.tx*q.span*.5,q.z+q.tz*q.span*.5))return
  b.at(q.x,q.y,q.z,q.yaw,()=>{
    b.box(q.span*.5,2.739,0,q.span+.13,.186,q.width+.159,cream)
    b.box(q.span*.5,2.613,0,.122,.065,q.width-.522,0xfff2db,'stationLight')
    for(const [a,z,c,w] of q.guards){
      b.line(a,1.293,z,c,1.293,w,2.742,.209,0xd6ccbb,'pierFace')
      b.line(a,1.805,z,c,1.805,w,.421,.243,0x254254)
    }
  })
}

// Galvanised railings and the black steel trough on the newer
// overbridges. The anti-throw screen is restricted to the clear span.
export function accessBridge(b,q,a,c,y,h){
  const mid=(a+c)*.5,r=(h-y)/(c-a)
  const frame=0x282f38,white=0xb8bec1,hand=0xf6b719
  const beam=(v,d,t,w,col)=>b.line(a,y+d,v,c,h+d,v,t,w,col,'metal')
  const bottom=q.count?-.381:-.277
  b.line(a,y+bottom,0,c,h+bottom,0,.183,q.width+.13,frame,'metal')
  if(q.mesh)beam(0,-.418,.473,.773,frame)
  for(const d of [-1,1]){
    const z=d*q.half
    beam(z,bottom-.072,.343,.137,frame)
    if(q.count)beam(z,-.144,.451,.139,0x858788)
    beam(z,.116,.19,.116,white)
    beam(z,1.264,.079,.113,white)
    const t=z-d*.111
    beam(t,.957,.053,.061,hand)
    if(q.mesh){
      const n=Math.max(1,Math.ceil((c-a)/1.421))
      const L=q.span-.06
      b.face('stationMesh',0xa9adae,[a,y+.202,z],[c,h+.202,z],
        [c,h+2.441,z],[a,y+2.441,z],[a,0,c,0,c,2.24,a,2.24])
      beam(z,2.363,.057,.102,frame)
      beam(z,1.422,.072,.117,frame)
      for(let j=0;j<=n;j++){
        const u=a+j*(c-a)/n
        b.box(u,y+(u-a)*r+1.096,z+d*.044,.098,2.94,.137,frame,'metal')
      }
      if(!b.level){
        b.box(mid,(h+y)*.5+2.239,t,(c-a)*.736,.048,.054,0xffefd8,'stationLight')
        if(c>L)b.box(c,h+1.491,t,.062,.265,.112,0xe4bb46)
      }
    }else if(b.level<2){
      const n=Math.ceil((c-a)/(b.level?.211:.11))
      for(let i=0;i<=n;i++){
        const x=a+(c-a)*i/n
        const post=i%10===0||i===n
        const w=post?.064:b.level?.039:.023
        b.box(x,y+(x-a)*r+.703,z,w,1.091,w*1.409,white,'metal')
        if(post&&!b.level){
          b.box(x,y+(x-a)*r+.927,z-d*.047,.052,.052,.165,white,'metal')
        }
      }
    }
  }
}
