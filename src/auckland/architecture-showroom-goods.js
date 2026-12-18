// Display heights and bay pitch are in metres.
import {shade,V,rgb} from '../mesh.js'
import {sample,contact,counter,panel,illuminated,silver,wood,enamel,ink} from './architecture-showroom-room.js'

const goods=[0xbc8139,0x7c3c24,0x465753,0xa9513e,0x9a8359,0x2f4446,0xbab6a2]
const sports=[0x343933,0x9a9895,0xe9e8e1,0xe9e8e1,0x1f2021,0x1f2021,0xbcbec1,0x60646d]
const cloth=[0x826b56,0x7b8b8c,0x293233,0xe8dac2,0xbc8f69,0xa79a8b,0xd3d4ce,0x485767,0x45564b]
const fastener=[0x6f6862,0xc8c6bc,0x202025,0xb1936c]

function fixture(b,x,z,w,h,d,c){
  contact(b,x,z,w+.069,d+.067)
  counter(b,x,h*.5,z,w,h,d,c,.526)
  if(!b.level)panel(b,x,.092,z+d*.5+.002,w-.038,.128,shade(c,.412))
}

// The ends of the aisles nearest the window catch a narrow light on
// bottle shoulders and the bright rolled lip of each dispensing tray.
const skincare=[0xb9d7d3,0xeeeadb,0x93501c,0x43522b,0xf0f0e5]
const wrappers=[0x637640,0xa53428,0xcc772d,0xdbb564,0x5e7992]
function counterStock(b,x,z,w,h,d,i,kind){
  const clinic=kind==='pharmacy'
  const produce=kind==='grocery'
  if(!b.quality||w<.815||d<.273||h>1.56||i%4===3||!(clinic||produce))return
  const front=z+d*.5-.016,y=h+.021
  const count=clinic?6:5
  const step=Math.min(clinic?.104:.148,w/(count+2))
  const origin=x-step*((i%3)-1)*.48
  const span=step*(count+.124)
  const tint=clinic?0x478ca4:wrappers[i%5]
  counter(b,origin,y+.019,front-.105,span,.038,.153,tint)
  for(let j=0;j<count;j++){
    const u=origin+(j-(count-1)*.5)*step
    const f=front-.101-.012*((i+j)%3)
    const code=i+Math.floor(j*.355)
    const t=(clinic?skincare:wrappers)[code%5]
    const height=.147+.028*(code%3)
    if(clinic){
      const radius=.391*step
      const top=y+height
      b.pipe([u,y+.038,f],[u,top,f],radius,t,'archAisle',radius,7,true)
      b.pipe([u,top,f],[u,top+.027,f],radius*.893,enamel,'archAisle',radius*.756,7,true)
      const label=f+radius+.002
      panel(b,u,y+.079,label,radius*1.442,.061,enamel)
      panel(b,u,y+.088,label+.002,radius*1.117,.014,tint)
    }else{
      counter(b,u,y+.038+height*.51,f,.948*step,height,.122,t)
      panel(b,u,y+.027+height*.681,f+.062,step*.711,height*.361,enamel)
      panel(b,u,y+.026+height*.701,f+.064,step*.482,height*.089,tint)
      panel(b,u,y+.061,f+.062,step*.845,.019,0xe8c659)
    }
  }
}

// Keep the section edges on the actual cabinet dividers in the atlas.
// A low aisle uses fewer shelf levels and more facings than a tall endcap.
function stockArea(kind,i,w,h){
  if(kind==='market'){
    const u=73*(i%6)
    return [26,u+1,71,u+145,199]
  }
  if(kind==='hardware'){
    const u=102*(i%5)
    return [20,u+2,47,u+100,199]
  }
  if(kind==='apparel')return [4,25+i%3*125,82,142+i%3*125,194]
  const n=h>1.67?6:h<1.325?4:5
  const tile=kind==='pharmacy'?7:1
  const wide=w>1.48&&h<1.654
  const unit=wide?Math.min(3,(i*3)%5):(i*3)%5
  const u=104*unit,span=wide?204:100
  return [tile,u+2,196.7-n*22.54,Math.min(510,u+span),196.7]
}

function railEdge(b,x,y,z,width,c,market){
  const l=x-width*.5,r=x+width*.5
  const top=y+.014,a=y-.016,f=z+(market?.062:.039)
  b.face('archAisle',c,[l,a,f],[r,a,f],[r,top,f],[l,top,f])
  b.face('archAisle',shade(c,1.136),[l,top,f],[r,top,f],[r,top,z],[l,top,z])
  return f
}

function shelves(b,x,z,w,h,d,i,k){
  const market=k==='market',tools=k==='hardware'
  const c=market?0x303434:tools?0x3d4240:fastener[i%4]
  fixture(b,x,z,w,h,d,c)
  const f=z+d*.5+.004,l=x-w*.5+.024,r=x+w*.5-.024,a=.147
  const art=stockArea(k,i,w,h)
  const top=h-.029
  sample(b,l,r,a,top,f,...art,i%3===1?0xdbe0d9:enamel)
  if(b.level)return
  counter(b,x,h,f-.048,w+.023,.043,.144,shade(c,1.39))
  counterStock(b,x,z,w,h,d,i,k)
  const n=market?4:tools?3:art[0]===4?5:Math.round((art[4]-art[2])/22.54)
  for(let j=1;j<n;j++){
    const t=tools?(j===1?.249:.543):j/n
    const y=a+(top-a)*t
    if(!b.quality){
      panel(b,x,y,f+.009,w-.039,.019,c)
      continue
    }
    const z0=railEdge(b,x,y,f,w-.039,c,market)
    const x0=x+w*(.376-.124*((i+3*j)%7))
    const label=market?0x22282a:k==='pharmacy'||tools?0xeec441:enamel
    const rule=market?enamel:ink
    const width=Math.min(.244,w*(market?.147:.101))
    panel(b,x0,y,z0+.002,width,market?.079:.056,label)
    panel(b,x0-.092*width,y+.011,z0+.004,width*.489,.008,rule)
    if(market)panel(b,x0+.157*width,y-.009,z0+.004,width*.236,.011,rule)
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

const fresh=[0xad3426,0xe49521,0xadb946,0x436334,0xd4c23a,0xb6b6a5,0x72835b]

// Rounded tops break the straight silhouette of the tilted bins. Their
// lower halves are hidden inside the crop of the same fruit below.
const shoulder=[[-.294,.79,.361],[.213,.923,.863],[.718,.654,1.048],[.868,.226,.93]]
function fruit(b,x,y,z,r,colour,key,bin){
  const g=b.batch('archAisle'),first=g.p.length/3,skin=rgb(colour)
  const melon=bin>=5,apple=bin===0
  const n=melon?12:9
  const aspect=melon?.832:bin===2||bin===3?1.167:.986
  // Shared ring vertices keep the profile smooth and let the highlight
  // roll across several facets even on a small fruit.
  for(const [rise,radius,light] of shoulder){
    const taper=bin===2?1.-.338*rise:1.
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n+key,s=Math.sin(a),c=Math.cos(a)
      const rib=melon&&j%2?.914:1.
      const d=r*radius*taper*rib
      const height=r*(rise*aspect+.049*s)
      const normal=V(radius*s,rise/aspect,radius*c).normalize()
      const ao=light*(.983+.122*c-.079*s)*rib
      b.vert(g,V(x+s*d,y+height,z+c*d),normal,skin,0,0,ao)
    }
  }
  const top=g.p.length/3,h=r*(apple?.773:melon?.786:aspect*.967)
  b.vert(g,V(x,y+h,z),V(0,1,0),apple||melon?rgb(0x5f4d28):skin,0,0,.941)
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    for(let q=first;q<top-n;q+=n){
      g.i.push(q+j,q+k,q+k+n,q+j,q+k+n,q+j+n)
    }
    g.i.push(top-n+j,top-n+k,top)
  }
}

function produce(b,x,z,w,i){
  const pale=0xc3a078,dark=0x3b3631
  fixture(b,x,z,w,.781,.983,pale)
  const front=z+.495,n=Math.max(2,Math.floor(w/.677)),step=w/n
  const itemWidth=step-.032
  if(b.level)return
  // Stiles on the pale plywood bins sit under the divisions above.
  panel(b,x,.191,front,w-.033,.039,dark)
  for(let k=0;k<n;k++){
    const t=x+(k-(n-1)*.5)*step
    const a=t-itemWidth*.5,r=t+itemWidth*.5
    panel(b,a-.015,.455,front,.031,.618,wood)
    counter(b,t,.84,z-.212,itemWidth,.165,.418,pale)
    for(let j=0;j<2;j++){
      const v=z+.482-j*.466,y=.781+.144*j
      const bin=(k+3*i+j)%7
      const index=bin>=5?4:[3,6,4,0,3][bin]
      const row=bin>=5?0:bin===1||bin===0?2:3
      const u=-128*(8+26)-(index*73+1)/512
      const uv=1-(71+row*32+24)/256
      b.face('archAisle',enamel,[a,y,v],[r,y,v],[r,y+.067,v-.446],[a,y+.067,v-.446],
        [u,uv,u-.136,uv,u-.136,uv+.088,u,uv+.088])
      counter(b,t,y+.022,v,itemWidth,.057,.028,pale)
      const card=j?y+.046:y-.054
      const labelWidth=Math.min(.243,itemWidth*.633)
      sample(b,t-labelWidth*.5,t+labelWidth*.5,card-.046,card+.046,v+.021,
        26,bin*73+2,10,bin*73+71,34)
      if(!b.quality)continue
      const pumpkins=bin>=5,count=pumpkins?3:5
      const radius=Math.min(pumpkins?.114:.071,itemWidth/(count*2))
      const jump=Math.min(itemWidth/count,radius*2.239)
      for(let q=0;q<count;q++){
        const offset=jump*(q-(count-1)*.5)
        const depth=.115+.047*((i+q*2+j)%3)
        const high=y+.15*depth+.238*radius
        const c=shade(fresh[bin],.839+.115*((i+j+q)%4))
        fruit(b,t+offset,high,v-depth,radius,c,.527*(q+i),bin)
      }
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
    // The overhead board repeats every five bays. Shift the wall stock
    // one section each run so successive boards label different aisles.
    const labelled=kind==='grocery'||kind==='pharmacy'||kind==='hardware'
    const bay=labelled?i+Math.floor(i/5):i
    if(kind==='electrical')digital(b,x,z,w,i,true)
    else if(kind==='fabric')clothRolls(b,x,z,w,top,.425,i)
    else if(kind==='shoes')shoeBench(b,x,z,w,top,.451,i)
    else if(kind==='general')goodsRack(b,x,z,w,top-.324,.479,i)
    else shelves(b,x,z,w,top,.491,bay,kind)
    if(!b.level&&i%5===4){
      if(labelled){
        const [tile,u]=stockArea(kind,bay,w,top)
        const y=kind==='hardware'?42.5:51.5
        sample(b,x-w*.469,x+w*.469,h-.334,h-.124,z+.198,tile,u+1,y-5.9,Math.min(510,u+97),y+5.9)
      }else{
        const banner=kind==='market'?0x778434:kind==='apparel'?ink:goods[i%7]
        panel(b,x,h-.229,z+.196,w,.279,banner)
        panel(b,x,h-.209,z+.2,w*.567,.049,enamel)
      }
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
