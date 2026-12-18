// B103. Older plaster range, new classroom wall and the screened frame
// on the Barracks Lawn. Roof hips and lift overrun follow the point cloud.
import {bay,front} from './university-clock-plan.js'
import {pane} from './university-clock-window.js'
import {sash,column,plaster,white,cut,shade,black,slate} from './university-classical.js'

const pi=Math.PI,metal=0x6c7274,zinc=0x939490,steel=0x4c5253,wall=0xdddcd1,lead=0x4b4c4e
const top=59.128,base=46.263,deck=43.496,mid=66.888

function roof(f){
  const a=7.981,b=44.802,l=59.869,r=73.833,t=62.442
  const point=[31.59,t,68.734]
  const tip=(p,q)=>f.face(zinc,p,q,point,null,27)
  tip([a,top,r],[b,top,r])
  tip([b,top,r],[b,top,l])
  tip([b,top,l],[a,top,l])
  tip([a,top,l],[a,top,r])
  f.box(31.221,61.729,69.282,2.818,2.121,3.18,steel,metal)
  f.box(31.251,63.802,69.286,2.937,.324,3.256,metal,zinc)
  f.box(3.129,55.271,mid,9.854,.611,13.903,cut,zinc)
  if(f.far)return
  f.box(-.548,55.672,64.114,1.188,1.187,1.008,shade,zinc)
  f.box(-.543,56.833,64.114,1.312,.288,1.221,plaster,cut)
  for(const p of [[a,top,r],[b,top,r],[b,top,l],[a,top,l]])f.line(p,point,.094,zinc,.146)
  if(f.coarse)return
  for(const u of [29.963,32.494])f.box(u,64.074,69.398,.176,.388,3.277,slate)
  // Folded metal side cheeks on the plant enclosure.
  for(let j=0;j<13;j++){
    const u=30.016+j*.196
    f.line([u,62.639,70.889],[u,63.781,70.889],.036,slate)
  }
  for(let j=0;j<16;j++){
    const z=60.273+j*.841
    f.line([-1.697,55.919,z],[8.01,55.919,z],.043,tin)
  }
}

const tin=0x868789
function flank(b,sign){
  const minor=sign<0
  const z=minor?59.957:73.79
  const f=bay(b,0,z,minor?pi:0)
  const p=x=>sign*x
  const bounds=(a,h)=>minor?[-h,-a]:[a,h]
  const [a,h]=bounds(-1.888,35.766)
  f.plane(wall,a,h,41.767,55.801,.0,false,.61)
  f.string(a,h,46.473,46.599,.092,cut)
  f.string(a,h,55.689,55.953,.114,white,-.212,true)
  const xSlots=minor?[.198,2.901,6.316,9.394,12.509,16.391,21.96,25.027,28.048,31.647,34.207]:
    [.328,2.902,6.237,9.163,12.448,15.543,18.666,21.872,25.038,28.018,31.426,34.497]
  for(const u of xSlots){
    const x=p(u),w=u>31.667?.974:1.193
    sash(f,x,w,47.569,50.027,.01,{hood:false})
    sash(f,x,w,51.709,53.821,.023,{hood:false})
    if(u>4.516)sash(f,x,w,44.254,46.126,.019,{hood:false})
  }
  // Roof storey set back from the surviving parapets.
  const [c,d]=bounds(9.778,35.802)
  const width=d-c,n=13
  f.plane(lead,c,d,55.179,59.045,-.529)
  for(let i=0;i<n;i++){
    const x=c+(i+.5)*width/n
    pane(f,x,width/n-.062,55.939,58.819,-.493,i+41)
    if(!f.coarse)f.post(x+.5*width/n,55.736,58.835,.071,-.387,black,-.531)
  }
  f.string(...bounds(7.936,36.208),58.762,59.158,.193,zinc,-.836,true)
  if(minor)for(const u of [8.101,35.754]){
    const upper=bay(b,u,mid,u<20?front:-front)
    upper.plane(lead,-6.456,6.456,55.734,59.072,0)
  }
  // Vertical glazed seam immediately before the contemporary extension.
  pane(f,p(36.147),.978,43.293,58.952,-.149,61)
  const [g,j]=bounds(36.672,44.788)
  f.plane(metal,g,j,base,top,0)
  f.plane(steel,...bounds(36.672,42.074),41.831,base,-.4)
  f.post(p(44.73),base-.149,top,.217,.073,zinc)
  f.string(g,j,base-.057,base+.076,.074,steel)
  f.string(g,j,top-.166,top+.071,.089,zinc)
  if(f.far)return
  for(let i=0;i<10;i++){
    const x=g+(i+.5)*(j-g)/10
    f.insert(x,(base+top)*.5,.804,top-base-.181,.021,i%3===0?0x747977:0x777c7c)
    f.post(x-.388,base+.072,top-.171,.033,.057,steel)
    for(let h=base+1.451+i%4*.647;h<top-.031;h+=3.371)
      f.string(x-.371,x+.389,h,h+.036,.047,steel)
  }
  for(let i=0;i<4;i++){
    const x=p(37.364+i*1.313)
    pane(f,x,1.293,43.573,46.107,-.363,16+i)
    if(!f.coarse)f.post(x-.633,43.565,46.194,.057,-.228,steel,-.381)
  }
  if(!minor){
    // Shallow projection towards the lane and the historic drain.
    const left=4.117,right=10.764
    f.box((left+right)*.5,42.671,.749,right-left,13.433,1.559,plaster,zinc)
    for(const h of [44.016,47.578,51.863])for(const x of [5.383,7.429,9.419])
      sash(f,x,.748,h,h+1.751,1.541,{hood:false})
  }
  if(!f.coarse){
    for(const h of [46.455,50.361,54.695]){
      f.string(...bounds(35.715,36.659),h-.342,h+.244,-.052,black)
      if(f.detail)for(let j=0;j<7;j++)f.string(...bounds(35.724,36.668),
        h-.326+j*.081,h-.304+j*.081,-.015,steel,-.055)
    }
    for(const u of [.02,11.163,23.27,35.513])f.post(p(u),42.966,55.699,.106,.193,white)
  }
}
function veil(f,x,w,k,y,h){
  // Curved mesh between the upright tension rails. Interpolate the
  // weave continuously through the seams, one strip per subdivision.
  if(f.far){
    f.insert(x,y+h*.5,w,h,.019,0x414855)
    f.insert(x,y+h*.086,w,h*.172,.033,0x788587)
    return
  }
  const n=f.coarse?2:7,key=2*(k+121)
  const point=t=>[x+w*(t-.5),.267-.233*4*t*(1-t)]
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const [u,d]=point(a),[v,g]=point(b)
    f.b.face('oldArtsPane',0x656f7a,f.xyz(u,y,d),f.xyz(v,y,g),f.xyz(v,y+h,g),f.xyz(u,y+h,d),
      [key+a,4,key+b,4,key+b,5,key+a,5],[.692,.692,.922,.922])
    if(!f.coarse)f.line([u,y+h*.182,d+.006],[v,y+h*.182,g+.006],.039,lead)
  }
}

function easternScreen(b){
  const f=bay(b,44.313,mid,-front)
  f.plane(lead,-6.676,6.801,base,top,-.623)
  f.string(-6.959,6.934,base-.113,base+.102,.621,metal,-1.312,true)
  f.string(-6.974,6.924,top-.171,top+.092,.577,metal,-1.876,true)
  const w=3.821,h=(top-base-.724)/3
  for(let i=-1;i<=1;i++){
    const x=i*w
    for(let j=0;j<3;j++){
      const y=base+.34+j*h
      veil(f,x,w-.115,3*i+j+8,y,h-.151)
      if(f.far)continue
      f.string(x-w*.5,x+w*.5,y-.126,y-.037,.348,lead,-.618)
      f.string(x-w*.5,x+w*.5,y-.043,y+.011,.369,metal,-.619)
      if(!f.coarse)for(const side of [-1,1]){
        const u=x+side*(w*.496-.116)
        f.string(u-.128,u+.128,y-.169,y-.047,.459,black,-.139)
      }
    }
  }
  for(let i=0;i<=3;i++){
    const x=(i-1.5)*w
    f.post(x,base+.059,top-.119,.196,.383,lead,-.699)
    if(!f.coarse)f.post(x,base+.058,top-.223,.089,.431,zinc,.291)
  }
  for(const s of [-1,1]){
    const x=s*6.842
    f.post(x,base-.006,top,.205,.551,metal,-3.287)
    if(!f.coarse)f.post(x+s*.103,base,top,.044,.619,zinc,-.006)
  }
}

function hub(b){
  const f=bay(b,42.083,mid,-front)
  f.plane(slate,-6.589,6.587,42.157,base-.062,0)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=s*(2.776+i*1.531)
    f.glass(0x6d797d,16,1,1,[x-.773,deck,.053],[x+.773,deck,.053],
      [x+.773,46.141,.053],[x-.773,46.141,.053],42)
    if(!f.far){
      f.post(x+.741,deck,46.173,.053,.109,lead)
      f.string(x-.753,x+.768,44.349,44.369,.08,cut)
      if(i===1)f.post(x-.582,44.203,44.773,.031,.158,steel)
    }
  }
  f.plane(white,-2.228,2.223,deck-.066,base-.038,.429)
  if(!f.far){
    for(const s of [-1,1])f.post(s*2.225,deck-.029,46.172,.08,.431,white)
    const [x,y,z]=f.xyz(0,44.918,.468)
    b.at(x,y,z,-f.yaw,()=>{
      b.label('Ask Auckland',0,0,0,1.719,.321,0x184267,white,'vinyl')
    })
    if(f.detail)for(let i=0;i<16;i++){
      const t=pi*(.583+.834*i/16),q=t+pi*.834/16
      f.face(0x256b9b,[Math.cos(t)*1.131,44.918+Math.sin(t)*.647,.473],
        [Math.cos(t)*1.221,44.918+Math.sin(t)*.706,.473],
        [Math.cos(q)*1.221,44.918+Math.sin(q)*.706,.473],
        [Math.cos(q)*1.131,44.918+Math.sin(q)*.647,.473])
    }
  }
  for(const s of [-1,1])
    column(f,s*6.107,deck,1.851,base-deck,.231,white,false)
  f.box(0,46.152,1.25,13.776,.169,2.987,metal,zinc,true)
  if(!f.coarse)for(let i=-8;i<=8;i++)
    f.box(i*.786,46.131,1.244,.035,.022,2.831,lead,metal,true)
}

function terrace(b){
  const f=bay(b)
  f.box(42.979,41.638,mid,2.651,deck-41.638,13.443,cut,0xc7c4b9)
  if(f.far)return
  const step=.326,span=1.866
  for(let i=0;i<6;i++){
    const y=deck-i*.16,u=44.303+step*(i+.5)
    f.box(u,y-.507,mid,step+.003,.507,span*2,0x898d87,0xc6c4b9)
    if(f.detail)f.box(u+.142,y-.033,mid,.052,.035,span*2,0xa6a69e)
  }
  for(const s of [-1,1]){
    const v=mid+s*span
    const width=6.731-span
    for(let i=0;i<3;i++){
      const y=deck-.32*i,u=44.303+step*(2*i+1)
      f.box(u,y-1.241,v+s*width*.5,.653,1.241,width,0xabaaa0,0xcecec3)
    }
    f.box(44.204,42.003,mid+s*6.665,4.111,deck+.156-42.003,.174,cut,plaster)
    if(f.coarse)continue
    const a=[44.192,44.309,v],h=[46.124,43.487,v]
    f.line(a,h,.043,slate)
    for(const p of [a,h])f.line(p,[p[0],p[1]-.925,v],.048,slate)
    f.line([43.762,44.309,v],a,.047,slate)
    f.line(h,[46.483,43.487,v],.047,slate)
  }
}

export function studentCentre(b){
  const f=bay(b)
  roof(f)
  for(const s of [-1,1])flank(b,s)
  easternScreen(b)
  hub(b)
  terrace(b)
}
