// Gate and tidal steps beside the heritage kiosk at the west end of
// Te Wānanga. The two flights are visible in the BA32 3503 ortho and
// David St George's oblique view of the built wharf for Isthmus.
import {west,westPoint,westLight,kiosks} from './quay-plaza.js'

const blue=0x2e6689,trim=0x487793,steel=0x474f52

// The blue wrought iron rail continues along the original harbour
// edge, separated from the weathering steel of the new balustrade.
export function heritageFence(b,p,level,oval=false){
  const [x,z,u,v]=p,len=Math.hypot(u-x,v-z)
  const n=Math.max(1,Math.round(len/(oval?1.75:2.108)))
  const at=t=>{
    const a=x+(u-x)*t,c=z+(v-z)*t
    return [a,typeof level==='number'?level:level(a,c),c]
  }
  const yaw=Math.atan2(z-v,u-x)
  for(let i=0;i<=n;i++){
    const a=at(i/n)
    if(b.level){
      b.at(...a,yaw,()=>{
        b.box(0,.488,0,.101,1.041,.101,blue)
        b.box(0,.965,0,.148,.086,.148,trim)
      })
    }else{
      b.at(...a,yaw,()=>{
        b.box(0,.084,0,.148,.164,.148,blue)
        b.box(0,.17,0,.135,.04,.135,trim)
        b.box(0,.842,0,.118,.047,.118,trim)
        b.box(0,1.024,0,.118,.041,.118,blue)
        b.pipe([0,1.041,0],[0,1.086,0],.046,trim,'paint',.021,7)
      })
    }
    if(i===n)break
    const c=at((i+1)/n)
    const rail=(t,h,w,col)=>b.line(a[0],a[1]+t,a[2],c[0],c[1]+t,c[2],h,w,col)
    if(b.level){
      rail(.125,.054,.057,blue)
      rail(.879,.052,.059,blue)
    }else if(oval){
      // The old Quay Street rail has an oval medallion and a curved
      // lower bar in every bay. Keep these independent of its grade.
      const curve=(count,fn)=>{
        let last=fn(0)
        for(let j=1;j<=count;j++){
          const next=fn(j/count)
          b.line(...last,...next,.021,.024,blue)
          last=next
        }
      }
      const pt=(t,y)=>{
        const a=at((i+t)/n)
        a[1]+=y
        return a
      }
      curve(12,t=>pt(.5-.476*Math.cos(t*Math.PI),.876-.753*Math.sin(t*Math.PI)))
      curve(16,t=>pt(.5+.095*Math.cos(t*Math.PI*2),.963+.063*Math.sin(t*Math.PI*2)))
      for(const t of [.155,.291,.446,.5,.554,.709,.845]){
        b.line(...pt(t,.133),...pt(t,.878),.019,.019,blue)
      }
      rail(1.039,.031,.044,blue)
    }else{
      const m=Math.round(len/(n*.124))
      for(let j=1;j<m;j++){
        const [x,h,z]=at((i+j/m)/n)
        b.box(x,h+.531,z,.024,.821,.024,blue)
      }
      rail(.953,.031,.048,trim)
    }
  }
}

function steps(b,start,finish,y,rise,count){
  const t=(finish-start)/count,w=west.half
  const colour=y>2?0x94928b:0x918473
  for(let j=0;j<count;j++){
    const from=-start-j*t,to=from-t
    const h=y-j*rise,h1=j===count-1?h-.016:h-rise
    if(b.level){
      b.face('harbourPile',colour,[-w,h,from],[w,h,from],[w,h,to],[-w,h,to],null,[.72,.72,1,1])
      b.face('harbourPile',0x726652,[w,h,to],[w,h1,to],[-w,h1,to],[-w,h,to],null,[.97,.63,.63,.97])
      for(const s of [-1,1]){
        const x=w*s
        b.face('harbourPile',0x605948,[x,h,from],[x,h,to],[x,h1-.37,to],[x,h-.37,from])
      }
    }else{
      b.line(-w,h-.022,to,w,h-.022,to,.044,.012,0xae9d83,'harbourPile')
      if(h>2)b.line(-w,h+.002,to+.012,w,h+.002,to+.012,.007,.021,0xaea18b,'harbourPile')
    }
  }
  if(b.level){
    b.face('harbourPile',0x534d44,[-w,y-.37,-start],[-w,y-count*rise-.37,-finish],
      [w,y-count*rise-.37,-finish],[w,y-.37,-start])
  }
}

export function kioskSteps(b){
  const {x,z,y,angle,half,gate,landing,toe,end}=west
  const low=1.517
  const positions=[-half+.046,half-.046]
  b.at(x,0,z,angle,()=>{
    if(b.level){
      b.box(0,y-.249,-(gate-.458)/2,half*2,.498,gate+.458,0xb2aba0,'harbourPile',.46)
      b.box(0,low-.26,-(landing+toe)/2,half*2,.52,toe-landing,0x918570,'harbourPile',.42)
      for(const d of [.622,gate-.286,landing+.23,toe-.26])for(const s of [-1,1]){
        const top=d<landing?y-.43:low-.43
        b.pipe([1.472*s,-1.62,-d],[1.472*s,top,-d],.18,0x605844,'harbourPile',.162,6)
      }
    }
    steps(b,gate,landing,y-(y-low)/12,(y-low)/12,12)
    steps(b,toe,end,low-.158,.158,18)
    if(b.level){
      b.box(0,y-.181,-gate,half*2,.362,.084,0x978a77,'harbourPile')
      // The central standard lights the gate, with a handrail fixed
      // down the first flight and fender posts outside both flights.
      b.pipe([0,y,-gate],[0,y+westLight[2],-gate],.046,steel,'paint',.033,9)
      b.pipe([0,y+westLight[2]-.216,-gate],[0,y+westLight[2]-.128,-gate],.071,steel,'paint',.122,9)
      b.pipe([0,y+westLight[2]-.128,-gate],[0,y+westLight[2]+.109,-gate],.142,0xe1e2d6,'paint',.167,10)
      b.pipe([0,y+westLight[2]+.109,-gate],[0,y+westLight[2]+.172,-gate],.178,0x798489,'paint',.071,10)
      for(const s of [-1,1]){
        for(const [dist,h] of [[6.42,3.364],[10.225,2.939],[14.818,2.89]]){
          if(s<0&&dist<7)continue
          const u=(half+.179)*s
          b.pipe([u,-1.831,-dist],[u,h,-dist],.161,0x877758,'harbourPile',.143,7)
          b.pipe([u,h,-dist],[u,h+.052,-dist],.144,0xb9b3a0,'harbourPile',.117,7)
        }
      }
      b.pipe([0,y+.879,-gate],[0,low+.951,-landing],.047,blue,'paint',.047,7)
      for(const t of [.14,.525,.951]){
        const d=gate+(landing-gate)*t,h=y+(low-y)*t
        b.pipe([0,h-.175,-d],[0,h+.957,-d],.037,blue,'paint',.037,6)
      }
    }else{
      b.box(0,y+.42,-gate,.25,.844,.261,blue)
      for(const s of positions){
        for(const t of [.36,.76])b.box(s,y+t,-gate+.037,.146,.068,.079,steel)
      }
    }
    for(const s of positions){
      heritageFence(b,[s,-gate,s,.008],y)
      heritageFence(b,[s,-gate,s*.094,-gate],y)
    }
  })
  heritageFence(b,[...westPoint(half-.046,0),1431.36,-1523.02],y)
  heritageFence(b,[1431.36,-1523.02,1431.36,-1521.45],y)
}

// The smaller eastern stair and the original masonry return sit inside
// the opening by the former ticket office, behind the steel blades.
export function eastLanding(b){
  const {x,z,r}=kiosks[0]
  b.at(x,0,z,-r,()=>{
    const block=(x,y,z,w,h,d,c)=>b.box(x,y+h*.5,z,w,h,d,c,'harbourPile',.63)
    if(b.level){
      block(1.3,-1.41,-3.238,14.65,4.28,.911,0x6f6454)
      block(4.128,-1.41,-4.207,9.497,4.256,2.071,0x8a7c60)
      block(4.128,2.83,-4.273,9.617,.164,2.177,0x827964)
      block(-3.359,-1.41,-4.355,5.326,1.571,1.786,0x665c4e)
      for(let i=0;i<17;i++){
        const h=.197+i*.165
        block(-5.863+i*.31,.092,-4.446,.316,h,1.765,0x898272)
      }
      for(const x of [-5.878,-1.094,2.981,7.316]){
        block(x,-1.19,-5.351,.225,4.047,.239,0x6d6553)
      }
    }else{
      for(let i=0;i<9;i++)block(-.045+i*1.04,2.995,-5.073,1.022,.122,.629,0xaca594)
      for(const x of [.074,7.168]){
        block(x,3.058,-5.048,.344,.094,.34,0x4e4535)
        b.pipe([x,3.143,-5.048],[x,3.449,-5.048],.119,0xc5c1ac,'paint',.114,8)
        b.pipe([x,3.432,-5.048],[x,3.493,-5.048],.174,0xb0afa6,'paint',.171,8)
      }
      for(let i=0;i<9;i++)block(.061+i*1.048,1.041,-5.292,.924,.355,.112,0x7f7566)
    }
  })
}
