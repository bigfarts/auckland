import {sentinel,shelters,towerHalf,deck} from './architecture-takapuna-plan.js'
import {towerWall} from './architecture-tower-wall.js'
import {terraceDetail} from './architecture-sentinel-terrace.js'

const body=0xdcd9cf,cement=0xcac7be,frame=0x596265,steel=0x858b89
const west=-30.341,east=15.371,front=15.609,rear=-53.235,top=25.61

// Square strips alternate over and under in the aluminium screens.
// At a distance the silver infill retains the same inset and shadow.
function screen(w,l,r,y,t,flip){
  const inset=-.112
  w.fill(l,r,y,t,inset,0x424748)
  if(w.b.level>1)return
  const n=Math.max(1,Math.round((r-l)/.417)),m=Math.max(1,Math.round((t-y)/.412))
  const col=[0x939799,0x8a8f93,0xa1a4a6]
  for(let i=0;i<n;i++){
    const a=l+(r-l)*i/n+.02,d=l+(r-l)*(i+1)/n-.02
    if(!w.close){w.fill(a,d,y,t,-.045,col[(i+flip)%3],'metal');continue}
    const z=j=>((i+j+flip)%2?-.079:.017)
    for(let j=0;j<m;j++){
      const g=y+(t-y)*j/m,h=y+(t-y)*(j+1)/m,x=z(j),u=z(j+1)
      w.poly([[a,g,x],[d,g,x],[d,h,u],[a,h,u]],col[(i+flip)%3],0,'metal')
    }
    for(let j=(flip+i)%2;j<m;j+=2){
      const g=y+(t-y)*j/m
      w.fill(a-.024,d+.024,g+.089,Math.min(t,g+.269),.024,steel,'metal')
    }
  }
}

function side(b,p,q,count,head,entry,parking=false){
  const w=towerWall(b,sentinel,p,q,body,frame),width=w.e.w
  const span=width/count
  for(let j=0;j<count;j++){
    const l=span*j,r=span*(j+1),door=entry===j
    const [x,,z]=w.pos((l+r)/2,0)
    const base=w.far?16:b.ground(x,z)
    const left=l+(j?.367:.638),right=r-(j===count-1?.638:.367)
    const sill=base+(door?.084:.365)
    if(!w.far){
      w.fill(l,left,13,21.08)
      w.fill(right,r,13,21.08)
      w.window(left,right,13,20.53,{top:21.08,sill,depth:door?.754:.295,
        seed:j+31,door,lights:door?4:Math.max(3,Math.round(span/1.29)),room:parking,alcove:parking})
      if(parking){
        for(let x=left+.18;x<right;x+=.215)w.fill(x-.022,x+.022,sill,20.53,-.198,frame)
      }
    }else w.fill(l,r,13,21.08,0,0x586965)
    const a=l+(j?.276:.504),d=r-(j===count-1?.504:.276)
    w.fill(l,a,21.08,head)
    w.fill(d,r,21.08,head)
    w.window(a,d,21.08,head-.525,{top:head,sill:21.795,depth:.112,insert:(x,u,y,h)=>screen(w,x,u,y,h,j)})
  }
}

function awning(b,f,x,z,u,v,height,bays){
  const horizontal=u-x>v-z
  const width=horizontal?u-x:v-z
  const pos=(i,c,y)=>horizontal?[x+i,y,c?v:z]:[c?x:u,y,z+i]
  const p=[x,height,v],q=[u,height,v],r=[u,height,z],s=[x,height,z]
  if(f.far)f.face(0x94aeaa,p,q,r,s)
  else{
    const glass=(a,c,d,e)=>b.face('screenGlass',0x7f9e98,...[a,c,d,e].map(fpt=>{
      const [x,y,z]=fpt,[u,v]=sentinel.point(x,z)
      return [u,y,v]
    }))
    glass(p,q,r,s)
    glass(s,r,q,p)
  }
  const n=Math.round(width/1.377)
  for(const back of [false,true])f.line(pos(0,back,height-.093),pos(width,back,height-.093),.188,frame,.109)
  if(f.coarse)return
  for(let j=0;j<=n;j++){
    const i=width*j/n
    f.line(pos(i,false,height-.097),pos(i,true,height-.097),.168,frame,.086)
  }
  // Land each brace on a pier between windows. The wider front
  // canopy carries around the corner beyond the end of its wall.
  const length=horizontal?east-x:width
  for(let j=0;j<=bays;j++){
    const i=Math.max(.283,Math.min(length-.283,length*j/bays))
    const outside=pos(i,horizontal,height-.093)
    const foot=pos(i,!horizontal,height-1.012)
    f.line(outside,foot,.098,steel)
    f.box(foot[0],foot[1]-.139,foot[2],horizontal?.203:.113,.278,horizontal?.113:.203,frame)
  }
}

function terrace(b,f){
  const cap=(x,z,r,d,y,col)=>f.face(col,[x,y,d],[r,y,d],[r,y,z],[x,y,z])
  const rise=(x,z,r,d)=>f.face(cement,[x,top,z],[r,top,d],[r,deck,d],[x,deck,z])
  const back=-13.892
  cap(west,rear,-19.38,14.586,deck,0x8d9188)
  cap(-19.38,rear,-towerHalf,towerHalf,deck,cement)
  cap(-towerHalf,rear,10.442,back,deck,body)
  cap(10.442,-37.8,11.937,back,deck,body)
  f.face(body,[10.442,deck,-37.8],[11.937,deck,-37.8],[10.442,deck,-39.02])
  cap(-towerHalf,back,east,front,top,cement)
  cap(-19.38,towerHalf,-towerHalf,front,top,cement)
  rise(-19.38,14.586,-19.38,towerHalf)
  rise(-19.38,towerHalf,-towerHalf,towerHalf)
  rise(-towerHalf,towerHalf,-towerHalf,back)
  rise(-towerHalf,back,11.937,back)
  for(const [i,[x,z,r,d,h]] of shelters.entries()){
    const steel=0x4e5355
    f.box((x+r)/2,h-.195,(z+d)/2,r-x,.195,d-z,steel,0x606469,true)
    for(const a of [x+.145,r-.145])for(const c of [z+.145,d-.145])f.box(a,deck,c,.18,h-deck-.19,.18,steel)
    if(i===0)f.box((x+r)/2,deck,(z+d)/2,r-x-.39,h-deck-.197,d-z-.4,frame)
    if(i===1||i===2){
      f.box(r-.17,deck,(z+d)/2,.56,3.552,d-z-.34,body)
      f.box(x+2.265,h,(z+d)/2,2.065,.842,2.273,frame)
    }
    if(i===3)f.box((x+r)/2,h,d-.473,r-x,.963,1.059,steel,frame)
    if(!f.coarse&&i!==0)for(let a=x+.119;a<r;a+=.29)f.strip([a,h+.018,z],[a,h+.018,d],.055,frame,[0,1,0])
  }
  cap(-24.817,-47.916,-19.866,12.18,deck+.046,0x757c58)
  cap(-19.853,-47.916,-13.68,-13.897,deck+.043,0x888f64)
  terraceDetail(b,f)
  const rail=(p,q,y)=>{
    const w=towerWall(b,sentinel,p,q,body,frame)
    w.fill(0,w.e.w,y,y+.182)
    w.fill(0,w.e.w,y+.182,y+1.091,0,0xa5b6b3,'screenGlass')
    w.fill(0,w.e.w,y+1.08,y+1.135,.014,frame)
    if(!f.coarse)for(let x=.14;x<w.e.w;x+=1.492)w.fill(x-.023,x+.023,y,y+1.14,.021,frame)
  }
  rail([-19.38,front],[east,front],top)
  rail([east,front],[east,back],top)
  rail([11.937,back],[11.937,-37.8],deck)
  rail([10.442,-39.02],[10.442,rear],deck)
  rail([10.442,rear],[west,rear],deck)
  rail([west,rear],[west,14.586],deck)
  rail([west,14.586],[-19.38,14.586],deck)
}

export function sentinelDeck(b,f){
  side(b,[-19.38,front],[east,front],6,top,3)
  side(b,[east,front],[east,-13.892],5,top,1)
  side(b,[11.937,-13.892],[11.937,-37.8],4,deck,1)
  side(b,[10.442,-39.02],[10.442,rear],2,deck,0)
  side(b,[10.442,rear],[west,rear],7,deck,5,true)
  side(b,[west,14.586],[-19.38,14.586],2,deck,1,true)
  for(const [a,c] of [[ [west,rear],[west,14.586] ],[ [-19.38,14.586],[-19.38,front] ],
    [ [east,-13.892],[11.937,-13.892] ],[ [11.937,-37.8],[10.442,-39.02] ]]){
    const w=towerWall(b,sentinel,a,c,cement,frame)
    w.fill(0,w.e.w,13,a[0]===west||a[0]===11.937?deck:top)
  }
  awning(b,f,-19.38,front,19.21,19.228,21.322,6)
  awning(b,f,east,-13.892,19.21,front,21.322,5)
  awning(b,f,11.937,-37.8,15.367,-13.892,21.232,4)
  awning(b,f,10.442,rear,13.074,-39.02,21.132,2)
  awning(b,f,west,14.586,-19.38,19.228,21.262)
  awning(b,f,-24.41,-55.922,10.442,rear,21.239)
  terrace(b,f)
}
