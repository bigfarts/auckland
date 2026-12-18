// Display heights and bay pitch are in metres. One run of laminated
// shelving uses the same artwork across its returns and its end caps.
import {shade} from '../mesh.js'
import {sample,contact,counter,panel,illuminated,silver,wood,enamel,ink} from './architecture-showroom-room.js'

const goods=[0xbc8139,0x7c3c24,0x465753,0xa9513e,0x9a8359,0x2f4446,0xbab6a2]
const sports=[0x343933,0x9a9895,0xe9e8e1,0xe9e8e1,0x1f2021,0x1f2021,0xbcbec1,0x60646d]
const cloth=[0x826b56,0x7b8b8c,0x293233,0xe8dac2,0xbc8f69,0xa79a8b,0xd3d4ce,0x485767,0x45564b]
const colours=[0xb57b44,0x8c4d2e,0x57816d,0x833b27,0x41859c,0xca9d44,0x742b2f]
const fastener=[0x6f6862,0xc8c6bc,0x202025,0xb1936c]

function fixture(b,x,z,w,h,d,c){
  contact(b,x,z,w+.069,d+.067)
  counter(b,x,h*.5,z,w,h,d,c,.526)
  if(!b.level)panel(b,x,.092,z+d*.5+.002,w-.038,.128,shade(c,.412))
}

function stockArea(kind,i){
  if(kind==='market')return [26,6+i%4*71,71,154+i%4*71,196]
  if(kind==='hardware')return [20,5+i%4*102,45,94+i%4*102,198]
  if(kind==='apparel')return [4,25+i%3*125,82,142+i%3*125,194]
  const cold=kind==='pharmacy'||i%5===1
  const tile=kind==='pharmacy'?7:1
  const u=cold?108+312*(i%2):3+104*(i%2?3:2)
  return [tile,u,cold?56:83,u+90,196]
}

function shelves(b,x,z,w,h,d,i,k){
  const c=k==='market'?wood:k==='hardware'?0x3d4240:fastener[i%4]
  fixture(b,x,z,w,h,d,c)
  const f=z+d*.5+.004,l=x-w*.5+.024,r=x+w*.5-.024,a=.147
  const art=stockArea(k,i)
  sample(b,l,r,a,h-.029,f,...art,i%3===1?0xdbe0d9:enamel)
  if(b.level)return
  counter(b,x,h,f-.048,w+.023,.043,.144,shade(c,1.39))
  const n=k==='market'?4:k==='hardware'?2:5
  for(let j=1;j<n;j++){
    const y=a+(h-a)*j/n
    panel(b,x,y,f+.009,w-.039,.019,c)
    panel(b,x-.207*w,y+.014,f+.012,w*.13,.032,i%3?enamel:0xe5c779)
  }
}

function rail(b,x,z,w,i){
  const frame=shade(silver,.58+.23*(i%3))
  contact(b,x,z,w,.601)
  counter(b,x,.068,z,w,.086,.526,ink)
  for(const t of [-1,1])counter(b,x+t*(w*.5-.036),.798,z,.024,1.549,.028,frame)
  counter(b,x,1.529,z,w,.033,.038,frame)
  if(b.level){
    counter(b,x,.989,z,w-.111,.914,.361,cloth[i%9])
    return
  }
  const n=Math.round(w/.116),pitch=(w-.133)/n
  for(let j=0;j<n;j++){
    const t=x+pitch*(j-(n-1)*.5),k=(i+Math.floor(j/3))%cloth.length
    const h=.713+.041*((3*i+j)%5),y=1.431-h*.5
    const c=shade(cloth[k],.944+.047*(j%3))
    // The folded ends have depth when seen along the rail.
    const a=t-pitch*.472,u=t+pitch*.472
    const f=z+.216+.011*(j%4),d=z-.206
    panel(b,t,y,f,u-a,h-.119,c)
    b.face('archAisle',c,[a,y-h*.5,d],[a,y-h*.5,f],[a,y+h*.5-.069,f],[a,y+h*.5-.059,d])
    b.face('archAisle',c,[u,y-h*.5,f],[u,y-h*.5,d],[u,y+h*.5-.059,d],[u,y+h*.5-.069,f])
    b.face('archAisle',c,[a,1.359,f],[u,1.359,f],[u,1.476,z],[a,1.476,z])
    if(!(j%3))panel(b,t,1.083,f+.003,pitch*.527,.084,enamel)
  }
}

function shoeBench(b,x,z,w,h,d,i){
  const count=Math.round(h/.291),n=Math.max(2,Math.round(w/.413))
  const f=z+d*.5+.005
  fixture(b,x,z,w,h,d,0x353433)
  for(let j=0;j<count;j++){
    const y=.087+(h-.145)*j/count
    if(!b.level)counter(b,x,y,f+.074,w,.026,.19,0x85827d)
    for(let k=0;k<n;k++){
      const t=x+w*((k+.5)/n-.5)
      const c=sports[(i+3*k+j)%8]
      const a=t-.118,u=t+.122
      panel(b,t,y+.044,f+.128,.254,.039,(k+i)%4?enamel:ink)
      b.face('archAisle',c,[a,y+.061,f+.126],[u,y+.061,f+.126],
        [u-.014,y+.149,f+.091],[a+.021,y+.094,f+.117],null,[.743,.731,1,1])
      if(!b.level)panel(b,t+.06,y+.091,f+.127,.081,.018,c>0x909090?ink:silver)
    }
  }
}

function clothRolls(b,x,z,w,h,d,i){
  fixture(b,x,z,w,h,d,wood)
  const f=z+d*.5+.024,n=Math.max(3,Math.round(w/.14)),step=(w-.062)/n
  for(let j=0;j<n;j++){
    const x0=x+step*(j-(n-1)*.5)
    const tone=cloth[(i+j+3*Math.floor(j/5))%cloth.length]
    const y=h-.044*((i+j)%4)
    if(!b.level){
      b.pipe([x0,.121,f],[x0,y,f],step*.47,tone,'archAisle',step*.47,6,true)
      panel(b,x0,.287,f+.071,.112,.063,enamel)
    }else panel(b,x0,.5*y+.067,f+.013,step*.916,y-.14,tone)
  }
}

function screen(b,x,y,z,w,i){
  const h=w*.597
  counter(b,x,y,z,w,h,.055,ink)
  const l=x-w*.48,r=x+w*.48,a=y-h*.461
  const bg=[0x87afb9,0xc7ae93,0x587da3,0x516582][i%4]
  illuminated(b,x,y,z+.03,w*.966,h*.931,bg)
  for(let j=0;j<2;j++){
    const tone=j?0x33403a:0x6f8b8d
    const vertex=(u,high)=>[l+(r-l)*u,high?y+h*(.21-j*.156-.129*Math.cos(u*7.37+i+j)):a,z+.033+j*.003]
    for(let k=0;k<5;k++)b.face('archAisle',tone,vertex(k*.2),vertex((k+1)*.2),vertex((k+1)*.2,1),vertex(k*.2,1))
  }
}
function laptop(b,x,z,w,i){
  const c=i%2?ink:0xa7abae
  counter(b,x,.909,z,w,.054,.433,c)
  screen(b,x,1.064,z-.146,w*.929,i)
  if(!b.level)panel(b,x,.843,z+.316,w*.383,.082,enamel)
}

function digital(b,x,z,w,i,rear){
  if(rear){
    const n=Math.max(1,Math.floor(w/.968)),step=w/n
    const y=i%2?1.625:1.563
    for(let j=0;j<n;j++){
      const t=x+(j-(n-1)*.5)*step
      screen(b,t,y,z,Math.min(1.237,step-.049),i+j)
    }
    fixture(b,x,z+.187,w,.841,.426,ink)
    sample(b,x-w*.5+.027,x+w*.5-.027,.192,.824,z+.404,19,41,124,166,172)
  }else{
    fixture(b,x,z,w-.082,.804,.566,0xb9b8ae)
    counter(b,x,.837,z,w,.093,.742,enamel)
    const n=Math.max(1,Math.floor(w/.674)),step=w/n
    for(let j=0;j<n;j++)laptop(b,x+(j-(n-1)*.5)*step,z,Math.min(.463,step*.691),i+j)
  }
}

function produce(b,x,z,w,i){
  fixture(b,x,z,w,.781,.983,0x8e6b42)
  const front=z+.495,n=Math.max(2,Math.floor(w/.677)),step=w/n
  const itemWidth=(step-.032)
  sample(b,x-w*.5,x+w*.5,.264,.776,front,26,141,118,418,181)
  if(b.level)return
  for(let k=0;k<n;k++){
    const t=x+(k-(n-1)*.5)*step
    const c=colours[(i+k*3)%colours.length],a=t-itemWidth*.5,r=t+itemWidth*.5
    counter(b,t,.84,z-.212,itemWidth,.165,.418,wood)
    const region=k*.125
    for(let j=0;j<2;j++){
      const v=z+.482-j*.466,y=.781+.144*j
      const u=-128*(8+26)-region
      b.face('archAisle',enamel,[a,y,v],[r,y,v],[r,y+.067,v-.446],[a,y+.067,v-.446],
        [u,.489,u-.12,.489,u-.12,.671,u,.671])
      counter(b,t,y+.022,v,itemWidth,.047,.028,c)
      panel(b,t,y,v+.031,itemWidth*.282,.091,enamel)
    }
  }
}

function goodsRack(b,x,z,w,h,d,i){
  fixture(b,x,z,w,h,d,0x3c3d3f)
  const n=Math.max(2,Math.round(w/.39)),pitch=(w-.041)/n
  for(let k=0;k<n;k++){
    const x0=x+(k-(n-1)*.5)*pitch
    const c=goods[(i+k)%goods.length]
    const h0=.249+.048*((i+k)%4)
    const f=z+d*.5+.006
    if(!b.level)counter(b,x0,h+h0*.5,z,pitch-.021,h0,d*.98,c)
    sample(b,x0-pitch*.481,x0+pitch*.481,.19,h-.029,f,19,24+31*k,53,54+31*k,185,c)
    panel(b,x0,h-.044,f+.005,pitch*.56,.097,enamel)
  }
}

function merchandise(b,s,rows){
  const {l,r,d,h,kind,seed}=s
  const n=Math.max(2,Math.round((r-l)/1.609)),step=(r-l-.13)/n
  for(let j=0;j<n;j++){
    const x=l+.065+step*(j+.5)
    const i=(seed%19)+j
    const z=-d+.332,w=step-.042
    const top=Math.min(h-.341,1.982+(i%2)*.145)
    if(kind==='electrical')digital(b,x,z,w,i,true)
    else if(kind==='fabric')clothRolls(b,x,z,w,top,.425,i)
    else if(kind==='shoes')shoeBench(b,x,z,w,top,.451,i)
    else if(kind==='general')goodsRack(b,x,z,w,top-.324,.479,i)
    else shelves(b,x,z,w,top,.491,i,kind)
    if(!b.level&&i%5===4){
      const banner=kind==='market'?0x778434:kind==='pharmacy'?0xe8c632:kind==='apparel'?ink:goods[i%7]
      panel(b,x,h-.229,z+.196,w,.279,banner)
      panel(b,x,h-.209,z+.2,w*.567,.049,enamel)
    }
  }
  for(const [side,[a,r]] of rows.entries()){
    const count=Math.max(1,Math.round((r-a)/2.328)),span=(r-a)/count
    if(span<.691)continue
    for(let j=0;j<count;j++){
      const x=a+(j+.5)*span
      const i=(seed>>>14)%31+j+3*side
      const w=Math.min(2.039,span*.891),z=-1.461-.128*(i%4)
      if(kind==='apparel')rail(b,x,z,w,i)
      else if(kind==='electrical')digital(b,x,z,w,i,false)
      else if(kind==='market')produce(b,x,z,w,i)
      else if(kind==='fabric')clothRolls(b,x,z,w,.984,.471,i)
      else if(kind==='shoes')shoeBench(b,x,z,w,.894,.411,i)
      else if(kind==='general')goodsRack(b,x,z,w,.799,.577,i)
      else if(kind==='grocery'&&!(i%3))produce(b,x,z,w,i)
      else shelves(b,x,z,w,1.182+.172*(i%3),.546,i,kind)
      if(d<5.4||b.level||i%4===3)continue
      const farZ=-d+.5*d*.773
      if(kind==='apparel')rail(b,x,farZ,w,i+1)
      else if(kind==='grocery'||kind==='general'||kind==='pharmacy'||kind==='hardware'){
        const height=1.436+.128*(i%4)
        const front=farZ+.871
        shelves(b,x,front,.851,height,.073,i+3,kind)
        b.at(x,0,farZ,Math.PI*.5,()=>shelves(b,0,0,1.703,height,.789,i+7,kind))
      }
    }
  }
}
export {merchandise}
