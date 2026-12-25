import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {spencer,block,basin,link,deck,hall,north,poolBack,poolFront,west,courtEnd} from './architecture-spencer-plan.js'
import {towerWall} from './architecture-tower-wall.js'
import {spencerFront} from './architecture-spencer-front.js'
import {basinFloor} from './architecture-basin-floor.js'

const concrete=0xd6d1c8,cement=0xc2bdb4,frame=0x484e4e
export function plate(f,ring,h,col,below=false){
  const p=i=>[ring[i][0],h,ring[i][1]]
  const path=ring.map(([u,v])=>new Vector2(u,v))
  for(const [a,c,d] of ShapeUtils.triangulateShape(path,[]))
    f.face(col,p(a),p(below?c:d),p(below?d:c))
}

function parapet(b,f,ring,height,col){
  for(const [i,p] of ring.entries()){
    const w=towerWall(b,spencer,p,ring[(i+1)%ring.length],col,frame)
    w.fill(0,w.e.w,deck,height)
  }
  plate(f,ring,height,col)
}

// The lower doors and punched openings are estimates.
function south(w,i){
  const span=w.e.w,entry=i===12||i===13
  const count=span>6?2:1,step=span/count
  for(let k=0;k<count;k++){
    const l=k*step,r=l+step,a=l+.231,d=r-.231
    const door=entry&&(i===12?k===1:k===0)
    const [x,,z]=w.pos((l+r)*.5,0)
    const grade=w.far?19.3:w.b.ground(x,z)
    const sill=grade+(door?.117:.486)
    const head=22.812
    w.fill(l,a,15.62,23.94)
    w.fill(d,r,15.62,23.94)
    w.window(a,d,15.62,head,{top:23.94,sill,depth:door?.583:.292,
      seed:i*17+k,door,room:!door,lights:3})
    const margin=.69
    w.fill(l,l+margin,23.94,deck)
    w.fill(r-margin,r,23.94,deck)
    w.window(l+margin,r-margin,23.94,26.916,{top:deck,sill:24.927,depth:.145,seed:193+i*4+k})
    if(span>3&&!w.far)w.band(l,r,23.87,24.082,.374,-.017,cement,false)
  }
}

function wall(b,f,i){
  if(i===17)return spencerFront(b,f)
  const p=block[i],q=block[(i+1)%block.length]
  const w=towerWall(b,spencer,p,q,concrete,frame),width=w.e.w
  if(i>=3&&i<17&&width>2){south(w,i);return}
  w.fill(0,width,15.51,deck)
  if(f.coarse||width<4)return
  for(let t=2.72;t<width;t+=2.724){
    w.fill(t-.016,t+.016,17.355,deck,.017,0x9d9a92)
    if(i>=18&&t>6&&t<width-4&&Math.floor(t/2.72)%4===2){
      w.fill(t+.35,t+.81,24.914,25.237,.021,0x646360)
      for(let j=0;j<4;j++)w.fill(t+.33,t+.83,24.946+j*.081,24.97+j*.081,.038,0x8a8d87,'metal')
    }
  }
}

// A private playing surface directly over the podium. Net and fence
// coordinates are relative to this slab, never to the ground below it.
function court(b,f){
  const l=21.47,r=l+10.97,c=(l+r)/2,v=8.026
  const line=([x,z],[u,d],width=.071)=>{
    f.strip([x,deck+.063,z],[u,deck+.063,d],width,0xe2e1d6,[0,1,0])
  }
  plate(f,[[13.38,north+.109],[13.38,hall-.078],[courtEnd-.127,hall-.078],[courtEnd-.127,north+.109]],deck+.034,0x5c753e)
  plate(f,[[3.369,north+.109],[3.369,1.81],[13.38,11.891],[13.38,north+.109]],deck+.034,0x5c753e)
  for(const x of [l,l+1.37,r-1.37,r])line([x,v-11.885],[x,v+11.885])
  for(const s of [-1,1]){
    line([l,v+11.885*s],[r,v+11.885*s],.089)
    line([l+1.37,v+6.4*s],[r-1.37,v+6.4*s])
  }
  line([c,v-6.4],[c,v+6.4])
  if(f.far)return
  const black=0x333f39
  const mesh=(p,q,h,H,dy,offset,tape)=>{
    const w=towerWall(b,spencer,p,q,black,black),d=w.e.w
    const a=deck+h,t=deck+H,col=tape?0xdbdcd1:black
    w.poly([[0,a],[d,t],[d,t+.066],[0,a+.066]],col)
    if(f.coarse)return
    b.face('twine',black,w.pos(0,deck+dy),w.pos(d,deck+dy),w.pos(d,t),w.pos(0,a),
      [0,offset,d,offset,d,offset+H-dy,0,offset+h-dy])
  }
  const pos=t=>[c+t*6.398,v]
  const sag=t=>.898+.16*t*t
  for(const d of [-1,1])f.box(pos(d)[0],deck,v,.088,1.136,.088,black)
  for(let j=-4;j<4;j++)mesh(pos(j/4),pos((j+1)/4),sag(j/4),sag((j+1)/4),.063,0,true)
  const run=[[17.809,-7.931],[17.809,22.921],[35.989,22.921],[35.989,-7.931],[17.809,-7.931]]
  for(let i=0;i<4;i++){
    const [x,z]=run[i],[u,d]=run[i+1]
    const n=Math.round(Math.hypot(x-u,z-d)/2.87)
    const p=j=>[x+(u-x)*j/n,z+(d-z)*j/n]
    for(let j=0;j<n;j++){
      const [a,c]=p(j)
      f.box(a,deck,c,.079,2.956,.079,black)
      mesh(p(j),p(j+1),2.868,2.868,.064,32,false)
    }
  }
}

function pool(b,f){
  const water=29.359
  const path=[[-38.506,-8.21],[-38.506,-3.296],[-18.088,-3.296],[-18.088,-8.21]]
  const ring=path.map(p=>spencer.point(...p)),tint=0x5993a4
  if(f.far)plate(f,path,water,tint)
  else{
    const draw=basinFloor(b,{ring,water},tint)
    draw(ring[0],ring[1],ring[2])
    draw(ring[2],ring[3],ring[0])
  }
  for(const [i,p] of path.entries()){
    const q=path[(i+1)%4],w=towerWall(b,spencer,p,q,cement,frame)
    const d=w.e.w
    w.band(0,d,water-.088,water+.092,.036,-.194,concrete)
  }
  if(f.far)return
  const run=[[west+.147,poolFront-.154],[-18.003,poolFront-.154],[-18.003,poolBack+.136],
    [west+.147,poolBack+.136]]
  // The low glazed guard follows the pool terrace. Omit a return at
  // the higher enclosed entrance to the tower.
  for(const i of [0,2,3]){
    const w=towerWall(b,spencer,run[i],run[(i+1)%4],frame,frame)
    w.fill(0,w.e.w,29.317,30.424,0,0x8aacae,'screenGlass')
    w.fill(0,w.e.w,30.408,30.46,.083,0x798485)
    if(f.coarse)continue
    const n=Math.ceil(w.e.w/1.612)
    for(let j=0;j<=n;j++)w.fill(w.e.w*j/n-.028,w.e.w*j/n+.028,29.309,30.416,.051)
  }
}

export function spencerDeck(b,f){
  for(let i=0;i<block.length;i++)wall(b,f,i)
  plate(f,block,deck,0xb3afa6)
  parapet(b,f,link,30.895,0xe2dcd5)
  parapet(b,f,basin,29.294,0xc3bbaf)
  f.box(west+2.376,29.29,-3.84,4.747,.351,10.61,cement,0xddd8cf)
  pool(b,f)
  court(b,f)
}
