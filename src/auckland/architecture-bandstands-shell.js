import {library,profile} from './architecture-albany-plan.js'
import {tram,gable,cover} from './architecture-tram-plan.js'
// Signed historical roof pages. A mismatched or already-claimed range
// must retain its own envelope, without adding a second one above it.
import {gardenShelters,shelterShape} from './architecture-park-shelter-plan.js'
import {pergola} from './architecture-pergola-plan.js'
import {frame} from './architecture-frame.js'
import {shapeHash} from './architecture-clearance.js'
import {domain,zoo,cornwall,stage,portals,fanPoint,stageHeight,bandRing} from './architecture-bandstands-plan.js'

const spans={
  '-8_-2':[226322,297504,199391,62,3141005483,gardenShelters[0]],
  '-4_-13':[77131,101391,72267,160,2878214057,library],
  '1_0':[71313,93993,58498,305,1240478350,domain],
  '-3_0':[118354,156414,112257,102,516909746,zoo],
  '2_3':[62472,81594,20535,110,1724849105,cornwall],
  '14_19':[190165,249315,185697,65,4136534195,stage]
}

export function oldStages(i,j,p,n,len,rows){
  const page=spans[i+'_'+j]
  if(page?.[0]!==n||page[1]!==len)return rows
  const [,,first,count,hash,platform]=page,end=first+count
  if(hash!==shapeHash(p,n,first,count)||rows?.some(q=>q.first<end&&q.end>first))return rows
  return [...(rows??[]),{first,end,platform}].sort((a,b)=>a.first-b.first)
}

// The original signed Cornwall page has no vertices for the glass
// shelter. Append its compact canopy once, along with the other verified
// structure on the same page. Fresh builds use the individual plan.
function vineTunnel(b){
  const [x,z]=pergola.axis
  b.cell(x,z)
  const {face}=frame(b,pergola.axis,0)
  const arch=[[-4.3,1.12],[-3.96,2.66],[-2.77,3.16],[0,3.089],
    [3.18,2.76],[4.02,2.16],[4.09,.88],[2.98,.68],[2.69,2.15],
    [0,2.43],[-2.97,2.17],[-3.12,.62]]
  const pt=(u,[v,y])=>[u,88.568-.0203*u+y+(y>2.76&&u===-6?.33:0),v]
  for(const [l,r] of [[-9.6,-6],[-6,10.41]]){
    for(let i=0;i<arch.length;i++){
      const a=arch[i],c=arch[(i+1)%arch.length]
      face(i<6?0x43552f:0x28361d,pt(l,a),pt(l,c),pt(r,c),pt(r,a))
    }
  }
  for(const u of [-9.6,10.41])for(let i=0;i<5;i++){
    const q=[arch[i],arch[11-i],arch[10-i],arch[i+1]].map(p=>pt(u,p))
    if(u>0)q.reverse()
    face(0x354225,...q)
  }
}

function gardenShell(s,{face,box,line}){
  const {corners,posts,beams,slats}=shelterShape(s)
  const {peak,run,colour:c,post,deck,pad:[left,right,r]}=s
  box((right+left)/2,deck-.34,0,right-left,.34,r*2,c.stone)
  for(let j=0;j<4;j++){
    const a=corners[j],b=corners[(j+1)%4]
    face(c.sheet,a,b,[0,peak,0],null,25)
    line(a,b,.175,c.rail,.09)
  }
  line([0,peak,0],[0,s.spire,0],.072,c.wood)
  for(const [u,v,h,w] of posts){
    box(u,deck,v,w,s.cap-deck,w,c.pier)
    const top=u>post?h:s.eave
    box(u,s.cap,v,.44,top-s.cap,.44,c.light)
  }
  for(const u of beams)box(u,run.top-.397,0,.21,.197,2*post+.6,c.wood)
  for(const v of slats)box((post+run.end)*.5,run.top-.2,v,run.end-post,.2,.12,c.wood,c.wood,true)
}

export function stageShell(b,s,packed=false){
  if(s===pergola)return vineTunnel(b)
  if(s===tram)return shelterShell(b)
  if(s===library)return libraryShell(b)
  if(s===cornwall&&packed)vineTunnel(b)
  const [x,z]=s.axis
  b.cell(x,z)
  const {face,line,box}=frame(b,s.axis,0)
  if(s.kind==='gardenShelter')return gardenShell(s,{face,box,line})
  if(s===stage){
    const {left:l,right:r,front:v,back:a}=s
    box((l+r)/2,s.deck-1.12,(a+v)/2,r-l,1.12,v-a,0x817b76)
    for(const [u,t,U,T,p,q,P,Q] of portals){
      const left=[U,stageHeight(U,T)+.391,T],right=[P,stageHeight(P,Q)+.391,Q]
      line([u,20.81,t],left,.277,0x506177)
      line([p,20.81,q],right,.277,0x506177)
      line(left,right,.285,0x506177)
    }
    for(let i=0;i<8;i++){
      const a=fanPoint(i,10),c=fanPoint(i,0)
      face(0x939897,a,fanPoint(i+1,10),fanPoint(i+1,0),c,25)
      line(a,c,.147,0xbcb8b3)
    }
    return
  }
  const wood=s===zoo,iron=s===domain
  const beam=iron?0xd2cdbd:wood?0xcfc9bb:0x1c493e
  const roof=iron?s.roof.filter((_,i)=>i%3===0||i===16):s.roof
  const layers=iron?[[.14,71.69],[.534,71.932],[.624,72.361],[.531,72.776],[.105,73.099]]:
    wood?[[.713,15.421],[.713,15.883],[.782,15.986],[.143,16.412],[.063,16.637]]:
    [[.578,97.89],[.103,98.433]]
  const strip=(j,r,h)=>{
    const ring=bandRing(s,r)
    return [ring[j],ring[(j+1)%8]].map(([u,v])=>[u,h,v])
  }
  const y=s.deck,[eaves,h]=s.roof[0]
  for(let j=0;j<8;j++){
    const span=(r,h,t,k,col,mode=18)=>{
      const [a,c]=strip(j,r,h),[u,v]=strip(j,t,k)
      face(col,a,c,v,u,mode)
    }
    const [p,q]=strip(j,s.rim,y)
    span(s.rim,y-2.41,s.rim,y,s.base)
    face(s.base,p,q,[0,y,0])
    const [bottom]=strip(j,s.post,y),[head]=strip(j,s.post,s.soffit)
    line(bottom,head,wood?.28:.176,beam)
    if(s===cornwall?!(j%2):j)
      span(s.post,y+.25,s.post,y+.84,iron?0x2c3834:beam)
    span(s.post,s.soffit,eaves,h-.14,wood?0x685440:beam)
    span(eaves,h-.14,eaves,h,0x635849)
    for(const row of [roof,layers])for(let k=1;k<row.length;k++){
      span(...row[k-1],...row[k],row===roof||wood?s.colour:0x898683,25)
    }
    const [r,t]=layers.at(-1)
    face(0x7b7c78,...strip(j,r,t),[0,t,0])
  }
  if(s===cornwall)line([0,98.344,0],[0,98.868,0],.092,0x545862)
}

// Two independent stamped ranges share this sheet. A change in the
// Domain mesh must neither suppress nor duplicate the Symonds shelter.
export function oldTram(i,j,p,n,len,rows){
  if(i!==1||j!==0||n!==71313||len!==93993)return rows
  const first=69339,end=69511
  if(shapeHash(p,n,first,end-first)!==4116291599||rows?.some(q=>q.first<end&&q.end>first))return rows
  return [...(rows??[]),{first,end,platform:tram}].sort((a,b)=>a.first-b.first)
}

function shelterShell(b){
  const [x,z]=tram.axis
  b.cell(x,z)
  const {face,line,box}=frame(b,tram.axis,0)
  const red=0x965443,light=0xcdbda8,iron=0x3c4852
  box(0,69.95,-1.4,9.76,4.94,2.48,red)
  box(0,74.83,1.12,3.08,.29,2.56,light)
  for(const s of [-1,1]){
    box(s*3.21,69.95,1.11,3.34,5.02,2.58,red)
    for(const u of [1.74,2.78,4.66])box(u*s,72.17,2.398,.371,3.24,.244,light)
    box(s*3.73,73.56,2.416,1.08,1.31,.061,0x473535)
    line([0,77.078,2.23],[s*2.78,75.752,2.23],.181,light,.33)
  }
  for(let i=1;i<gable.length;i++){
    const [u,h]=gable[i-1],[w,t]=gable[i]
    face(0x63666a,[u,h,2.31],[w,t,2.31],[w,t,-2.64],[u,h,-2.64],25)
    face(red,[u,74.81,-2.64],[u,h,-2.64],[w,t,-2.64],[w,74.81,-2.64])
    const crest=k=>k===0?77.065:Math.abs(k)<3?75.73:75.48
    face(red,[u,74.911,2.4],[w,74.911,2.4],[w,crest(w),2.4],[u,crest(u),2.4])
  }
  line([0,77.03,2.23],[0,77.92,2.23],.227,light)
  for(const v of [2.4,3.65]){
    const p=v+1.25
    face(iron,[-2.94,cover(p),p],[2.94,cover(p),p],[2.94,cover(v),v],[-2.94,cover(v),v],25)
  }
}

function libraryShell(b){
  const {half:a,rear,front,axis,gate}=library
  b.cell(axis[0],axis[1])
  const {box,face,line}=frame(b,axis,0)
  const white=0xd1cfc0,brown=0x4a3231,tile=0x615149
  box(0,21.473,(rear+front)/2,2*a,4.15,front-rear,white)
  box(0,22.522,4.733,2.712,3.02,1.764,brown)
  box(0,23.14,5.642,1.443,2.016,.063,0x342828)
  for(let j=0;j<2;j++){
    const [v,h]=profile[j],[w,t]=profile[j+1]
    face(tile,[-a,t,w],[a,t,w],[a,h,v],[-a,h,v])
    const s=j?1:-1
    const wing=[[0,27.165,2.62],[0,27.165,5.98],[s*1.617,25.541,5.98],[s*1.617,25.541,4.36]]
    if(s<0)wing.reverse()
    face(tile,...wing)
    const end=[[s*a,25.57,rear],[s*a,25.57,front],[s*a,27.986,1.889]]
    if(s>0)end.reverse()
    face(white,...end)
    box(s*1.253,21.691,gate,.753,2.753,.878,0x6d6355)
    for(let i=0;i<3;i++)box(s*(1.76+.804*i),23.65,3.876,.119,1.78,.061,brown)
    line([0,27.165,5.98],[s*1.617,25.541,5.98],.139,brown)
  }
  face(brown,[-1.617,25.541,5.98],[1.617,25.541,5.98],[0,27.165,5.98])
  box(0,24.08,gate,1.804,.386,.878,0x6d6355)
}
