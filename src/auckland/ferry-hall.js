import {frame} from './architecture-frame.js'

// The same rain-shedding fritted panes and indirectly illuminated
// joinery are used at the air and ferry terminals.
export const inside='airportInside',pane='airportPane'
export const white=0xe2e3df,steel=0x667276,zinc=0x9ca7aa,silver=0xbac3c3
export const navy=0x163651,coal=0x23282d,pine=0xaa8761,ivory=0xd0d1ca
export const light='archLantern'
export function hallFrame(b){
  return {...frame(b,[0,0,0],0),b}
}

const h=(p,dh)=>[p[0],p[1]+dh,p[2]]
function offset(path,i,width){
  const unit=(a,b)=>{
    const x=b[0]-a[0],z=b[1]-a[1],r=1/Math.hypot(x,z)
    return [-z*r,x*r]
  }
  const mid=path[i]
  const left=i?unit(path[i-1],mid):unit(mid,path[i+1])
  const right=i===path.length-1?left:unit(mid,path[i+1])
  const d=width/(1+left[0]*right[0]+left[1]*right[1])
  return (v,y)=>[mid[0]+(left[0]+right[0])*d*v,y,mid[1]+(left[1]+right[1])*d*v]
}

// A continuous mitered ridge avoids a seam of daylight at the bend
// between the Devonport ticket hall and the pier. The same routine
// also serves the simpler straight roofs.
export function gable(f,path,width,eave,ridge,colour=silver){
  const edges=path.map((_,i)=>offset(path,i,width*.5))
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i]
    const length=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
    f.line(a(0,ridge+.043),b(0,ridge+.043),.138,zinc,.214)
    for(const side of [-1,1]){
      const quad=[a(side,eave),b(side,eave),b(0,ridge),a(0,ridge)]
      if(side<0)quad.reverse()
      f.face(colour,...quad,27)
      f.line(a(side,eave-.106),b(side,eave-.106),.287,ivory,.226)
      if(f.far)continue
      f.b.face(inside,ivory,...quad.reverse().map(p=>h(p,-.147)))
      if(!f.coarse){
        f.line(a(side,eave-.229),b(side,eave-.229),.162,steel,.161)
        const ends=[a(side,eave),b(side,eave),a(0,ridge),b(0,ridge)]
        const at=(s,t,dh)=>ends[0].map((x,j)=>(x*(1-s)+s*ends[1][j])*(1-t)+
          (ends[2][j]*(1-s)+s*ends[3][j])*t+(j===1?dh:0))
        const count=Math.ceil(length/4.21)
        for(let n=0;n<count;n++){
          const t=(n+.321)/count
          const rib=(a,b,w,tint=white)=>f.b.line(...a,...b,w,w,tint,inside)
          rib(at(t,0,-.287),at(t,1,-.287),.136)
          rib(at(t,.02,-.354),at(t,.984,eave-ridge-.354),.109)
          if(!f.b.level)for(let k=0;k<4;k+=2){
            const low=a=>(eave-ridge)*a-.349
            rib(at(t,k*.25,low(k*.25)),at(t,(k+1)*.25,-.329),.068,zinc)
            rib(at(t,(k+1)*.25,-.329),at(t,(k+2)*.25,low((k+2)*.25)),.068,zinc)
          }
        }
      }
    }
  }
  for(const at of [edges[0],edges.at(-1)]){
    const tri=[at(1,eave),at(-1,eave),at(0,ridge)]
    if(at===edges[0])tri.reverse()
    f.face(0xc3c7c4,...tri,null)
    if(!f.far)f.b.face(inside,ivory,...tri.reverse().map(p=>h(p,-.031)))
  }
}

export function lantern(f,x,z,w,d,eave,rise){
  const a=x-w*.5,c=x+w*.5,l=z-d*.5,r=z+d*.5
  const ring=(s,y)=>[[a+s,y,r-s],[c-s,y,r-s],[c-s,y,l+s],[a+s,y,l+s]]
  const low=eave-4.418
  const bottom=ring(.486,low),glass=ring(.486,eave-.617)
  const roof=ring(0,eave),mid=ring(w*.212,eave+rise*.307)
  const deck=ring(w*.228,eave+rise*.369),top=[x,eave+rise,z]
  f.box(x,eave-.627,z,w,.628,d,0xafb3af)
  f.box(x,eave+rise*.307-.022,z,w*.576,rise*.062+.055,d-w*.424,steel,zinc)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.glass(0x849899,1,8,1,bottom[i],bottom[j],glass[j],glass[i])
    f.face(0xc6cac8,roof[i],roof[j],mid[j],mid[i],27)
    f.face(0xd0d3ce,deck[i],deck[j],top,null,27)
    f.line(roof[i],mid[i],.176,zinc)
    f.line(deck[i],top,.187,zinc)
    if(f.coarse)continue
    f.line(glass[i],glass[j],.277,white)
    f.line(bottom[i],bottom[j],.315,white)
    f.line(bottom[i],glass[i],.394,white)
    const bar=(a,b,t)=>a.map((n,k)=>n+(b[k]-n)*t)
    for(let k=1;k<8;k++)f.line(bar(bottom[i],bottom[j],k/8),bar(glass[i],glass[j],k/8),.091,white)
  }
  if(!f.far){
    f.b.face(inside,ivory,...bottom.toReversed())
    f.line(top,h(top,.775),.147,zinc)
  }
}

// Wall normals point to the outside. The glass remains transparent
// close up, then the distant window shader takes over per real bay.
export function curtain(f,m,base,high,side,form=0){
  const {l,x,z,c,s}=m
  const y=base
  const point=(u,h,d=0)=>[x+c*u-s*d,h,z+s*u+c*d]
  const w=Math.max(1,Math.round(l/1.821))
  const h=high-y
  const left=side<0?l:0,right=l-left
  const low=y+.234,top=high-.241
  if(f.coarse){
    f.glass(0x738985,form,w,1,point(left,low),point(right,low),point(right,top),point(left,top))
    f.line(point(0,y+.104),point(l,y+.104),.26,steel,.141)
    f.line(point(0,high-.117),point(l,high-.117),.268,zinc,.168)
    return
  }
  const b=f.b
  b.at(x,y,z,-Math.atan2(s,c),()=>{
    b.box(l*.5,.088,0,l,.298,.185,steel,inside)
    b.box(l*.5,h-.099,0,l,.357,.181,zinc,inside)
    const span=l/w
    for(let i=0;i<=w;i++){
      const t=i*span
      b.box(t,h*.5,0,.077,h,.121,coal,inside)
      if(!b.level)b.box(t,h*.5,side*.066,.016,h,.017,silver,'metal')
    }
    for(const at of [1.179,Math.min(2.566,h-.341)]){
      b.box(l*.5,at,0,l,.052,.103,coal,inside)
    }
  })
  for(let i=0;i<w;i++){
    const a=l*i/w,t=l*(i+1)/w
    const p=side<0?t:a,q=side<0?a:t
    b.face(pane,0x88a2a4,point(p,low),point(q,low),point(q,top),point(p,top),
      [p,0,q,0,q,top-low,p,top-low])
  }
}

export function overhead(b,x,y,z,angle,word,width,sub,ceiling=y+.849){
  if(b.level>1)return
  b.at(x,y,z,angle,()=>{
    b.box(0,0,0,width,.622,.108,navy,inside)
    b.box(0,.296,.061,width,.036,.039,0x72cbd5,light)
    b.label(word,0,sub?.102:0,.066,width-.183,sub?.303:.391,white,navy,'backlit')
    if(sub)b.label(sub,0,-.166,.068,width-.152,.179,0xa3e9df,navy,'backlit')
    const stem=Math.max(.132,ceiling-y-.307)
    for(const s of [-1,1])b.box(s*width*.371,.307+stem*.5,0,.041,stem,.036,coal,inside)
  })
}
