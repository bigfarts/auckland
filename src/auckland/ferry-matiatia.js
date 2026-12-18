import {hallFrame,gable,curtain,overhead,white,steel,silver,zinc,coal,inside,light,navy,ivory} from './ferry-hall.js'
import {mainRidge,axis,bay,datum,matiWalls,matiFittings} from './ferry-matiatia-site.js'
import {furnish} from './ferry-landing-furniture.js'

const point=(u,d,y)=>axis.point(u,d,y)
const angle=-Math.atan2(axis.s,axis.c)
const whiteCanvas=0xf1efdf

// Each bay of the tensioned roof is a ruled pair of curved ribs with
// an inset hem. Anchor positions follow the scallops on the OSM roof
// edge. The crown and depth come from the LiDAR roof and deck returns.
function fabric(f,p0,p1,q0,q1,count,rise,masts=true){
  const {b}=f
  const mix=(a,b,t)=>a+(b-a)*t
  const uv=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
  const n=f.far?2:f.coarse?3:b.level?5:8
  const m=f.far?2:f.coarse?3:b.level?6:11
  const dir=(p1[0]-p0[0])*(q0[1]-p0[1])-(p1[1]-p0[1])*(q0[0]-p0[0])
  const bar=(p,q,w,col=white)=>{
    if(f.coarse)f.line(p,q,w,col)
    else b.line(...p,...q,w,w,col,inside)
  }
  for(let i=0;i<=count;i++){
    function node(v,t,h=0){
      const k=(i+v)/count
      const back=uv(p0,p1,k),tip=uv(q0,q1,k)
      const sag=4*v*(1-v)
      const d=t-.119*sag*t*t
      const a=uv(back,tip,d)
      const y=6.452+rise*(Math.sin(t*1.767)*.923+t*.077)-sag*(.069+.389*t*t)
      return point(a[0],a[1],y+h)
    }
    for(let j=0;j<m;j++){
      const t=j/m,a=(j+1)/m
      if(!f.far)bar(node(0,t,-.096),node(0,a,-.096),.143,white)
      if(i===count)continue
      for(let k=0;k<n;k++){
        const u=k/n,v=(k+1)/n
        const vertices=[[u,a],[v,a],[v,t],[u,t]]
        if(dir<0)vertices.reverse()
        const q=vertices.map(([v,t])=>node(v,t))
        if(f.far)f.face(whiteCanvas,...q)
        else b.face('stationSail',whiteCanvas,...q,vertices.flatMap(([v,t])=>[v,t-.5]))
        if(j===m-1&&!f.coarse)bar(node(u,1,-.027),node(v,1,-.027),.058,ivory)
      }
    }
    if(f.far)continue
    if(i!==count)bar(node(0,0,-.14),node(1,0,-.14),.245,white)
    if(!masts||f.coarse)continue
    const top=node(0,.253,2.813)
    const foot=node(0,.253)
    foot[1]=datum
    const ankle=[foot[0],datum+.344,foot[2]]
    bar(foot,top,.127,white)
    bar(foot,ankle,.184,steel)
    bar(top,node(0,.997,.063),.031,steel)
    bar(top,node(0,.013,.063),.031,steel)
    bar(node(0,.027,-.25),node(0,.622,-.168),.033,silver)
    const lamp=node(0,.139,-.126)
    b.at(...lamp,angle,()=>{
      b.box(0,-.077,0,.387,.123,.189,coal,inside)
      b.box(0,.011,0,.355,.063,.163,0xfff2d5,light)
    })
  }
}

function hallRoof(f){
  gable(f,mainRidge,13.675,6.612,9.636,0xc2c8c5)
  gable(f,[bay(30.65,-.012),bay(30.65,-20.638)],16.38,6.611,10.585,0xcccfca)
  // The roof monitor casts a long dark ribbon beneath the metal cap.
  for(const [a,c] of [[4.733,27.396],[33.659,44.73]]){
    for(const s of [-1,1]){
      const side=s*1.477
      const q=[point(a,side,8.94),point(c,side,8.94),point(c,side,10.119),point(a,side,10.119)]
      if(s<0)q.reverse()
      f.glass(0x546b6e,0,Math.ceil((c-a)/1.697),1,...q)
      f.line(point(a,side,10.201),point(c,side,10.201),.249,zinc)
      const roof=[point(a,side,10.328),point(c,side,10.328),point(c,0,10.731),point(a,0,10.731)]
      if(s<0)roof.reverse()
      f.face(0xcbd0ce,...roof,27)
    }
  }
  for(const m of matiWalls)curtain(f,m,datum,6.617,m.side)
}

function landingRoof(f){
  const {b}=f
  const outer=(t,d,h)=>point(t,d,5.874+Math.sin(Math.PI*d)*.631+h)
  const n=f.coarse?2:9
  for(let i=0;i<n;i++){
    const pos=(t,v,h=0)=>{
      const p=outer(t,v,h),q=point(t,v*6.697,p[1])
      return q
    }
    const d=i/n,e=(i+1)/n
    const q=[pos(-5.166,e),pos(.693,e),pos(.693,d),pos(-5.166,d)]
    if(f.far)f.face(whiteCanvas,...q)
    else b.face('stationSail',whiteCanvas,...q,[0,e-.5,1,e-.5,1,d-.5,0,d-.5])
    if(!f.far)for(const t of [-5.101,.678])f.line(pos(t,d,-.093),pos(t,e,-.093),.166,white)
  }
  for(const d of [0,6.51]){
    f.line(point(-4.879,d,datum),point(-4.879,d,5.861),.149,white)
    f.line(point(-5.235,d,5.798),point(.635,d,5.798),.147,white)
  }
  const u=point(-27.061,3.465,5.204)
  const v=point(-31.935,3.465,5.204)
  f.line(u,v,.177,zinc,2.779)
  if(!f.far)for(const t of [-27.4,-31.66]){
    f.line(point(t,2.328,1.815),point(t,2.328,5.195),.11,white)
    f.line(point(t,2.328,4.793),point(t,4.721,5.152),.096,white)
  }
}

export function matiWharf(b){
  const f=hallFrame(b)
  hallRoof(f)
  landingRoof(f)
  fabric(f,[.294,6.295],[62.827,6.356],[.294,12.096],[62.827,12.096],10,2.529)
  fabric(f,[38.739,-13.676],[62.693,6.502],[45.621,-19.238],[67.001,2.027],5,1.439,false)
  if(f.far)return
  const tile=(u,v,d,e)=>{
    const q=[point(u,e,2.884),point(v,e,2.884),point(v,d,2.884),point(u,d,2.884)]
    b.face('airportFloor',0xaaa9a5,...q,[u,e,v,e,v,d,u,d],[.966,.953,.921,.929])
  }
  tile(.527,50.433,-6.247,6.187)
  tile(22.683,38.629,-19.774,-6.247)
  if(f.coarse)return
  furnish(f,matiFittings)
  const sign=(t,d,y,word,w,sub,face=-Math.PI*.5)=>
    overhead(b,...point(t,d,y),angle+face,word,w,sub,d>6.3?8.82:6.521)
  sign(3.271,9.412,5.781,'Waiheke Island',3.723,'Mātiatia Wharf')
  sign(39.641,9.396,5.877,'Exit',2.753,'Buses and taxis')
  sign(44.932,3.134,5.648,'Mātiatia',3.465,'Buses and taxis')
  sign(44.933,3.134,5.648,'Ferries',3.465,'Downtown Auckland',Math.PI*.5)
  sign(12.798,9.568,5.819,'Ferries',3.116,'Downtown Auckland',Math.PI*.5)
  b.at(...point(0,0,0),angle,()=>{
    b.box(56.999,6.197,6.227,12.529,.478,.439,silver,inside)
    b.box(56.999,6.197,1.721,12.529,.478,9.081,white,inside)
    for(let i=0;i<10;i++){
      const t=2.743+i*4.811
      b.box(t,6.103,.252,.154,.169,2.761,white,inside)
      b.box(t,5.97,.252,.112,.077,2.673,0xfff5d4,light)
    }
    for(const [a,c] of [[.582,8.763],[13.597,25.58],[31.448,39.304],[46.638,50.419]]){
      const l=c-a,t=(c+a)*.5
      b.box(t,6.161,6.354,l,.598,.243,white,inside)
      b.box(t,3.222,6.309,l,.793,.152,ivory,inside)
      if(!b.level)for(let j=0;j<6;j++)b.box(t,5.927+j*.084,6.491,l,.024,.047,silver,inside)
    }
    for(const t of [8.831,13.63,25.517,31.395,39.31,46.611,50.408,56.627,62.652]){
      b.box(t,4.596,6.284,.159,3.63,.159,silver,inside)
      b.box(t,3.124,6.284,.204,.631,.204,steel,inside)
    }
    for(const [t,word] of [[4.636,'Mātiatia'],[19.522,'Tickets'],[35.213,'Waiting room']]){
      b.box(t,5.673,6.401,2.911,.433,.143,navy,inside)
      b.label(word,t,5.691,6.48,2.79,.269,white,navy,'backlit')
    }
  })
}
