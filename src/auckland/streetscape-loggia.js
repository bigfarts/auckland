// Northcote War Memorial, Lake Road / Onewa Road. Fitted to the visible
// roof and pergola in BA31_3049. No text, reliefs, crest or grille artwork.
import {monumentPoint} from './monument-sites.js'

const stone=0xd5d0c3,light=0xe2ddd2,shade=0xb5b1aa,deep=0x827f78
const marble=0xbfbcb4,grille=0x353230,clay=0xa14d38,wood=0x8c8074
const spring=2.411,cornice=3.978

// Rotate the same set of wall tools onto each face. Packed geometry
// only supports independent faces, so keep its positions in survey space.
function wall(b,m,side=0){
  const c=[1,0,-1,0][side],s=[0,1,0,-1][side]
  const at=(u,h,v)=>monumentPoint(m,c*u+s*v,h,c*v-s*u)
  function face(t,a,e,f,g,id='ashlar',uv,ao){
    b.face(id,t,at(...a),at(...e),at(...f),g&&at(...g),uv,ao)
  }
  function block(x,y,z,width,h,depth,t=stone,id='ashlar'){
    const l=x-width/2,r=x+width/2,a=z-depth/2,d=z+depth/2
    const low=[.8,.8,1,1]
    face(t,[l,y,d],[r,y,d],[r,h,d],[l,h,d],id,null,low)
    face(t,[r,y,a],[l,y,a],[l,h,a],[r,h,a],id,null,low)
    face(t,[r,y,d],[r,y,a],[r,h,a],[r,h,d],id,null,low)
    face(t,[l,y,a],[l,y,d],[l,h,d],[l,h,a],id,null,low)
    face(t,[l,h,d],[r,h,d],[r,h,a],[l,h,a],id)
    if(y>0)face(t,[l,y,a],[r,y,a],[r,y,d],[l,y,d],id)
  }
  return {face,block}
}

function portal(b,m,side){
  const {face,block}=wall(b,m,side)
  const depth=side%2?m.foot:m.depth
  const width=side%2?m.depth-m.wall:m.foot
  const near=b.level<2
  const back=depth-m.wall,r=side===2?1.157:m.door
  for(const k of [-1,1]){
    const centre=k*(width+r)/2,w=width-r
    block(centre,0,depth-m.wall/2,w,cornice,m.wall)
    if(!near)continue
    block(centre,0,depth-m.wall/2,w+.092,.14,m.wall+.156,shade)
    block(centre,.14,depth-m.wall/2,w+.05,.189,m.wall+.084,light)
    block(centre,spring-.168,depth-m.wall/2,w+.042,spring-.09,m.wall+.104,shade)
    block(centre,spring-.09,depth-m.wall/2,w+.091,spring,m.wall+.177,light)
    if(side===0){
      block(centre,.479,depth+.02,.53,1.97,.044,shade)
      block(centre,.511,depth+.05,.48,1.942,.025,0x3c3938)
    }
    if(!b.level){
      const l=centre-w/2,u=centre+w/2
      for(let h=.423;h<2.21;h+=.235){
        const d=depth+.003
        face(deep,[l,h,d],[u,h,d],[u,h+.008,d],[l,h+.008,d])
      }
    }
  }
  // Circular intrados, full depth of the wall, open below the spring.
  const n=b.level>=2?10:24
  const arc=(i,w,v)=>[-Math.cos(i*Math.PI/n)*w,spring+Math.sin(i*Math.PI/n)*w,v]
  for(let i=0;i<n;i++){
    const a=arc(i,r,depth),e=arc(i+1,r,depth)
    const p=arc(i,r,back),q=arc(i+1,r,back)
    face(stone,a,e,[e[0],cornice,depth],[a[0],cornice,depth])
    face(shade,q,p,[p[0],cornice,back],[q[0],cornice,back])
    face(shade,a,p,q,e)
    if(!near||side===2)continue
    const u=depth+.065
    const t=i%4===1?stone:light
    face(t,arc(i,r,u),arc(i+1,r,u),arc(i+1,r+.204,u),arc(i,r+.204,u))
    face(shade,arc(i,r,u),a,e,arc(i+1,r,u))
    face(stone,arc(i,r+.204,u),arc(i+1,r+.204,u),arc(i+1,r+.204,depth),arc(i,r+.204,depth))
    if(!b.level){
      face(deep,arc(i,r,u+.002),arc(i+.043,r,u+.002),
        arc(i+.043,r+.204,u+.002),arc(i,r+.204,u+.002))
    }
  }
  if(near&&side!==2){
    block(0,spring+r-.039,depth+.065,.196,spring+r+.252,.113,light)
    if(!b.level){
      const span=side%2?m.depth:m.foot,n=Math.round(2*span/.174)
      for(let j=0;j<n;j++)block(span*((j+.5)*2/n-1),3.87,depth+.071,.098,cornice,.105,shade)
    }
  }
}

function apse(b,m,f){
  const {face,block}=f
  const r=m.apse,n=b.level>=2?10:24
  const base=-m.depth,front=base+m.wall
  const arc=(i,w,h)=>[w*Math.sin(i*Math.PI/n),h,base-w*Math.cos(i*Math.PI/n)]
  for(let i=-n/2;i<n/2;i++){
    const j=i+1
    face(stone,arc(i,r,-.52),arc(i,r,2.76),arc(j,r,2.76),arc(j,r,-.52))
    face(shade,arc(i,1.154,.131),arc(j,1.154,.131),arc(j,1.154,2.76),arc(i,1.154,2.76))
    face(marble,arc(j,r,2.76),arc(i,r,2.76),[0,2.76,base])
    face(deep,arc(i,r,2.69),arc(j,r,2.69),[0,2.69,base])
    face(marble,arc(j,1.154,.131),arc(i,1.154,.131),[0,.131,base])
  }
  block(0,-.26,base+m.wall/2,2.32,.137,m.wall,shade)
  block(0,spring,base+m.wall/2,2.314,3.618,m.wall-.028,shade)
  if(b.level===3)return
  // The rear opening is closed. The side and front portals remain clear.
  for(let j=-7;j<=7;j++)block(j*.15,.119,front-.071,.025,spring,.033,grille,'metal')
  for(const h of [.197,.527,2.172,2.357])block(0,h,front-.071,2.304,h+.049,.049,grille,'metal')
}

function roof(b,m,f){
  const {block}=f
  const w=2.419,r=.641,eave=4.399,high=m.top-.044
  const length=Math.hypot(w,high-eave)
  block(0,cornice,0,4.576,4.081,5.808,light)
  block(0,4.081,0,4.797,4.236,6.031,stone)
  block(0,4.236,0,4.686,4.345,5.971,shade)
  block(0,4.345,0,2*w,eave,2*(w+r),0x6d554d,'paint')
  for(let i=0;i<4;i++){
    const {face}=wall(b,m,i)
    const a=i%2?w+r:w,d=i%2?w:w+r,s=i%2?r:0
    face(clay,[-a,eave,d],[a,eave,d],[s,high,d-w],s?[-s,high,d-w]:null,
      'panTiles',[-a,0,a,0,s,length,-s,length])
    if(b.level<2){
      const start=monumentPoint(m,(i<2?1:-1)*w,eave,(i===0||i===3?1:-1)*(w+r))
      const end=monumentPoint(m,0,high-.029,(i===0||i===3?1:-1)*r)
      b.pipe(start,end,.071,0xb15e45,'panTiles',.07,8)
    }
  }
  block(0,high-.056,0,.145,m.top,2*r+.116,0xad5b44,'panTiles')
}

function pergola(b,m,{block}){
  const [front,back]=m.rows
  for(const z of m.rows){
    for(const x of m.posts)for(const s of [-1,1])
      block(s*x,-1.292,z,m.post*2,2.551,m.post*2)
    block(0,2.551,z,14.828,2.831,.187,wood,'paint')
  }
  for(const u of [2.281,3.662,5.056,6.421])for(const k of [-1,1])
    block(k*u,2.684,(front+back)/2,.103,2.965,3.523,wood,'paint')
  if(b.level===3)return
  for(const z of [-3.943,-4.554,-5.203])block(0,2.689,z,14.537,2.788,.087,wood,'paint')
  for(const h of [.107,.243,.401,.562,.733])block(0,h,back,13.656,h+.026,.035,grille,'metal')
  for(const x of [-5.438,-4.421,-3.367,-.98,0,.98,3.367,4.421,5.438])
    block(x,-.688,back,.048,.782,.055,grille,'metal')
}

export function northcote(b,m){
  const f=wall(b,m)
  for(const [x,z,w,d,y] of m.pads)f.block(x,-1.292,z,2*w,y,2*d,marble)
  for(const [x,z,w,d] of m.edges)f.block(x,-1.292,z,2*w,.126,2*d,shade)
  const [a,c,d,e]=m.apronCorners
  f.face(marble,e,c,a)
  f.face(marble,e,d,c)
  for(let i=0;i<3;i++){
    const p=m.apronCorners[i+1],q=m.apronCorners[(i+2)%4]
    f.face(shade,[q[0],-1.2,q[2]],[p[0],-1.2,p[2]],p,q)
  }
  for(let i=0;i<4;i++)portal(b,m,i)
  apse(b,m,f)
  roof(b,m,f)
  pergola(b,m,f)
}
