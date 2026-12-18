import {PI,rand,pick,shade,mix} from './mesh.js'
import {fittings,turned,spandrel} from './porch.js'
const chalk=0xfaf8ee,lead=0x484c4e,iron=0x63696b

export function sash(b,x,y,z,w,h,trim,small=false,venetian=false){
  const white=pick([chalk,0xf2f4ec,0xf4f3ed])
  b.box(x,y,z,w+.22,h+.22,.095,trim)
  b.box(x,y,z+.063,w+.07,h+.08,.073,white)
  b.box(x,y,z+.103,w-.068,h-.083,.033,0x313337)
  const col=pick([0x455969,0x414d51,0x303c3f,0x2e3535,0x5c686b])
  const a=x-(w-.1)*.5,c=x+(w-.1)*.5
  const v=y-(h-.125)*.5,q=y+(h-.125)*.5
  b.face('glass',col,[a,v,z+.137],[c,v,z+.137],[c,q,z+.137],[a,q,z+.137],[0,0,1,0,1,1,0,1])
  const bar=.048
  b.box(x,y+.01,z+.157,w,bar*1.65,.07,white)
  for(const side of [-1,1]){
    b.box(x+side*(w/2-.032),y,z+.162,.061,h,.07,white)
    b.box(x,y+side*(h/2-.023),z+.157,w,.053,.076,white)
  }
  if(!small&&!venetian&&rand()<.64){
    const n=w>1?3:2
    for(let i=1;i<n;i++)b.box(x+w*(i/n-.5),y+h*.25,z+.16,.026,h*.46,.03,white,'detail')
    b.box(x,y+h*.34,z+.158,w,.028,.036,white,'detail')
  }
  if(venetian){
    // Tilted slats, set just behind the moving sashes. A narrow dark
    // gap between the blades lets the glass show through each opening.
    const tone=pick([0xa09175,0xb3ab97,0x8e8779,0x666459])
    const drop=rand(.76,.987)*(h-.143)
    for(let i=.045;i<drop;i+=.0417){
      if(Math.abs(h*.5-i-.057)<.042)continue
      b.at(x,y+h*.5-i-.057,z+.147,0,()=>{
        b.box(0,0,0,w-.153,.0207,.0068,tone,'detail',.551)
      },-.314)
    }
    for(const s of [-1,1])b.box(x+s*w*.328,y+h*.5-.058-drop*.5,z+.151,.008,drop,.005,0xeae4ce,'detail')
  }else if(rand()<.42){
    const l=rand(.12,.59)*h
    b.box(x,y+h*.5-l*.5,z+.14,w-.12,l,.004,shade(0xc4bdb0,rand(.24,.68)))
    for(let a=.045;a<l;a+=.058)b.box(x,y+h*.5-a,z+.145,w-.12,.009,.009,0x7b786d,'detail')
  }
  b.box(x,y-h*.5-.074,z+.126,w+.34,.101,.26,white)
  b.box(x,y+h*.5+.11,z+.078,w+.32,.081,.21,white)
  b.box(x,y+h*.5+.168,z+.081,w+.41,.041,.24,white,'detail')
}

export function door(b,x,y,z,accent){
  const leaf=pick([0x42575e,0x793630,0x22302e,0x855332,0x314754,0x405453,0x284b5d])
  b.box(x,y+1.31,z,1.54,2.62,.128,accent)
  b.box(x,y+1.28,z+.064,1.38,2.56,.104,chalk)
  b.box(x,y+1.075,z+.13,.938,2.15,.054,leaf)
  b.box(x,y+2.36,z+.12,1.22,.275,.05,0x899695,'glass')
  for(const o of [-1,1]){
    b.box(x+o*.585,y+1.29,z+.132,.138,1.59,.06,0xbfcab9,'glass')
    for(const v of [.5,1.48]){
      b.box(x+o*.205,y+v,z+.166,.355,.79,.038,shade(leaf,1.4))
      b.box(x+o*.205,y+v,z+.194,.286,.715,.02,v>1?0x80918e:leaf,v>1?'glass':'paint')
    }
    b.box(x+o*.671,y+1.27,z+.174,.074,2.53,.08,chalk)
  }
  b.box(x+.36,y+1.017,z+.214,.057,.18,.053,0xb68a4e,'metal')
  b.pipe([x+.36,y+1.04,z+.23],[x+.36,y+1.04,z+.295],.035,0xd2b469,'metal')
  b.box(x+.96,y+2.05,z+.12,.121,.28,.16,lead,'detail')
  b.box(x+.96,y+2.05,z+.18,.107,.194,.12,0xfce9c1,'detail')
}

export function boards(b,w,h,body){
  const n=Math.round(h/.162),step=h/n
  for(let i=0;i<n;i++){
    const y=i*step,t=y+step
    const col=shade(body,rand(.94,1.03))
    const a=i/21,c=(i+1)/21,s=(i*.381966)%1,d=s+w/2.4
    b.face('siding',col,[-w/2,y,.032],[w/2,y,.032],[w/2,t,.004],[-w/2,t,.004],
      [a,s,a,d,c,d,c,s],[.955,.955,.84,.84])
    b.face('paint',shade(body,.56),[-w/2,y,.002],[w/2,y,.002],[w/2,y,.032],[-w/2,y,.032])
  }
}

export function veranda(b,left,right,y,d,doorX,roof,trim,ornate,rail){
  const w=right-left,x=(right+left)/2,z=d-.16
  b.box(x,y-.132,d*.5,w,.257,d,0x858077,'paint',.69)
  b.box(x,y-.135,d,w,.21,.092,chalk)
  const posts=[left+.12,doorX-.772,doorX+.772,right-.12].sort((a,b)=>a-b)
    .filter(p=>p>=left&&p<=right).filter((p,i,arr)=>i===0||p-arr[i-1]>.37)
  if(posts[0]>left+.35)posts.unshift(left+.12)
  if(posts.at(-1)<right-.35)posts.push(right-.12)
  const world=b.world(x,y,z)
  const key=Math.abs(Math.floor(world.x*7483+world.z*541.1))
  fittings(b,left,right,y,d,doorX,trim,posts,key)
  for(let i=0;i<posts.length;i++){
    const p=posts[i]
    if(ornate&&key%5<3)turned(b,p,y,z,trim)
    else b.box(p,y+1.32,z,.119,2.64,.119,chalk)
    b.box(p,y+.435,z,.16,.87,.16,chalk)
    for(const h of [.13,.84,2.21,2.51]){
      b.box(p,y+h,z,.21,.087,.21,trim,'detail')
      b.box(p,y+h+.07,z,.185,.061,.185,chalk,'detail')
    }
    if(i===0)continue
    const a=posts[i-1],m=(a+p)/2,span=p-a
    if(rail&&Math.abs(m-doorX)>.67){
      b.box(m,y+.93,z,span,.083,.15,trim)
      b.box(m,y+.149,z,span,.07,.09,chalk)
      for(let q=a+.146;q<p-.085;q+=.123)b.box(q,y+.537,z,.045,.738,.053,chalk)
    }
    if(ornate&&span>.88){
      for(const side of [-1,1]){
        const X=side===1?a:p
        spandrel(b,X,y,z,side,trim,key%3!==1)
      }
      for(let j=a+.1;j<p-.05;j+=.127)b.box(j,y+2.452,z,.066,.184,.056,chalk,'detail')
    }
  }
  b.box(x,y+2.56,z,w,.164,.17,chalk)
  b.box(x,y+2.685,d+.13,w+.29,.138,.15,trim)
  const roofline=[[0,3.24],[d*.75,2.98],[d+.08,2.81],[d+.18,2.69]]
  for(let j=0;j<3;j++){
    const [l,h]=roofline[j],[k,t]=roofline[j+1]
    b.face('roof',roof,[left-.14,y+t,k],[right+.14,y+t,k],[right+.14,y+h,l],[left-.14,y+h,l])
  }
}
