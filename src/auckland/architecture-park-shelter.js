import {shade} from '../mesh.js'
import {hash} from './world-math.js'
import {shelterShape} from './architecture-park-shelter-plan.js'

function pier(b,s,[u,v,top,w]){
  const {deck:y,cap:h,colour:c}=s
  const ww=w/2,d=w*.194
  b.hit(u,v,w+.062,w+.062)
  b.box(u,(h+y-.105)*.5,v,w,h-y-.105,w,c.pier,'plaster')
  b.box(u,h-.067,v,w+.066,.128,w+.066,c.light)
  if(b.level<2){
    b.box(u,y+.043,v,w+.045,.087,w+.045,c.stone,'aggregate')
    b.box(u,h-.173,v,w+.018,.093,w+.018,c.rail)
    b.box(u,h-.272,v,w+.037,.042,w+.037,c.rail)
    b.box(u,h-.021,v,w+.079,.037,w+.079,c.rail)
  }
  // The gaps between the four pale standards remain open from both
  // directions. Dark corner blocks carry the load below the truss.
  const face=w*.211
  for(const du of [-d,d])for(const dv of [-d,d])
    b.box(u+du,(h+top)*.5,v+dv,face,top-h,face,c.light)
  b.box(u,top+.017,v,ww+.138,.077,ww+.138,c.rail)
  if(b.level<2){
    b.box(u,h+.025,v,ww+.109,.054,ww+.109,c.pier)
    for(const sign of [-1,1]){
      b.box(u+sign*d,top-.028,v,face+.019,.058,d*2+face+.014,c.wood)
    }
  }
}

// Local +Z faces out. Repeat the actual arch profile as the boundary
// of the lattice, cutting both sets of battens short of the opening.
function screen(b,s,j){
  const {post:p,eave:h,cornice:y,arch:[a,r],colour:c}=s
  const beam=h-.239
  b.box(0,beam+.082,p,2*p+.395,.164,.224,c.wood)
  for(const sign of [-1,1]){
    b.box(sign*p,(y+beam)*.5,p,.385,beam-y,.392,c.rail)
    if(b.level<2)b.box(sign*(p-.248),(beam+y)*.5,p+.101,.07,beam-y,.061,c.rail)
  }
  // The open pergola butts into a low, straight tie at the back.
  if(j===1&&s.run){
    b.box(0,(s.run.top+beam)*.5,p,2*p-.329,beam-s.run.top,.133,c.rail)
    return
  }
  const rail=b.level===2?.153:.106
  const edge=t=>y+r*Math.max(0,1-t*t/(a*a))
  const n=b.level===2?6:14
  for(let k=0;k<n;k++){
    const l=a*(k*2/n-1),t=a*((k+1)*2/n-1)
    b.line(l,edge(l)+rail/2,p,t,edge(t)+rail/2,p,rail,.167,c.rail)
    if(!b.level)b.line(l,edge(l)+.025,p+.086,t,edge(t)+.025,p+.086,.027,.026,c.pier)
  }
  for(const sign of [-1,1])
    b.box(sign*(a+p+.282)*.5,y+rail*.5,p,p+.288-a,rail,.178,c.rail)
  const width=p-.25
  if(b.level<2){
    const pitch=.081
    const half=Math.floor(width/pitch)
    for(let i=-half;i<=half;i++){
      const x=i*pitch,f=edge(x)+rail-.009
      b.box(x,(f+beam)*.5,p+.016,.027,beam-f,.051,c.rail)
    }
    for(let v=y+rail+pitch;v<beam;v+=pitch){
      const end=a*Math.sqrt(Math.max(0,1-(v-y-rail)/r))
      for(const sign of [-1,1])
        b.box(sign*(width+end)*.5,v,p-.024,width-end+.011,.029,.04,c.rail)
    }
  }else{
    // Coarser louvres still show daylight between the two sides.
    for(let i=-8;i<=8;i++){
      const x=width*i/8,f=edge(x)+rail-.029
      b.box(x,(f+beam)*.5,p,.075,beam-f,.072,c.rail)
    }
  }
  if(j===s.tablet){
    // Only the outline and a circular relief are legible in the photos.
    b.box(0,y+r+.034,p+.119,.323,.382,.076,c.pier)
    if(!b.level){
      b.pipe([0,y+r+.084,p+.147],[0,y+r+.084,p+.166],.09,c.stone,'metal',.073,18)
      b.box(0,y+r-.103,p+.158,.265,.028,.017,c.stone)
    }
  }
}

function iron(b,s){
  const {edge:r,peak:h,eave:y,colour:c}=s
  const a=[-r,y,r],v=[r,y,r],top=[0,h,0]
  b.face('metal',c.sheet,a,v,top,null,[0,0,2*r,0,r,Math.hypot(r,h-y)])
  b.line(...a,...top,.079,.094,c.trim,'metal')
  b.box(0,y-.102,r-.035,2*r,.212,.093,c.wood)
  b.box(0,y-.056,r+.017,2*r+.082,.101,.094,c.rail,'metal')
  b.box(0,y-.015,r+.067,2*r+.123,.023,.022,c.trim,'metal')
  if(b.level<2){
    const n=Math.round(r/.246)
    for(let j=1-n;j<n;j++){
      const u=j*r/n,z=Math.abs(u),dy=(h-y)*(1-z/r)
      b.line(u,y+.013,r,u,y+dy+.013,z,.048,.045,shade(c.sheet,.86),'metal')
    }
    for(let j=-4;j<=4;j++)
      b.box(j*r*.219,y-.113,r+.031,.033,.044,.093,c.pier)
  }
}

function drainage(b,s){
  const {eave:h,post:p,edge:r,drain:[du,dv],colour:c}=s
  const x=du*(p+.479),v=dv*(p+.2)
  const route=[[du*(r+.033),h-.089,v],[du*(r-.041),h-.21,v],
    [x,h-.261,v],[x,h-.351,v],[x,s.deck,v]]
  for(let k=1;k<route.length;k++)b.pipe(route[k-1],route[k],.052,c.light,'metal',.052,10)
  for(const y of [s.cap-.132,s.cornice-.184]){
    b.box(x-du*.132,y,v,.303,.038,.042,c.rail,'metal')
    b.pipe([x,y-.023,v],[x,y+.023,v],.062,c.rail,'metal',.062,10)
  }
}

function planting(b,s,form,u,v,w,d,h,paved){
  if(paved){
    // The two islands occupy the centre of the pergola. Use a rounded
    // obstacle and leave the side aisles and the cross-links walkable.
    b.hit(u,v,1.94*w,.975*d)
    b.hit(u,v,1.47*w,1.55*d)
    b.hit(u,v,.895*w,1.89*d)
    const y=s.deck+.016
    const pt=a=>[u+w*.906*Math.cos(a),y,v-d*.91*Math.sin(a)]
    for(let k=0;k<16;k++)b.face('aggregate',0x594735,[u,y,v],pt(k*Math.PI/8),pt((k+1)*Math.PI/8))
  }
  const tuft=form==='flax'
  const n=tuft?1:9
  for(let i=0;i<n;i++){
    const a=Math.PI*i*.25
    const x=u+(i?.557*w*Math.cos(a):0),z=v+(i?.532*d*Math.sin(a):0)
    const p=b.worldPoint(x,0,z),key=hash(p.x,p.z,s.id)
    const y=paved?s.deck+.014:b.ground(p.x,p.z)+.132
    const height=h*(i?.796+(key%17)*.012:1)
    const root=tuft?.132-Math.min(.077,.041*height):.055
    const r=tuft?1:i?.368:.462
    b.crowns.push({x:p.x-b.ox,z:p.z-b.oz,y:y-root-.021,key,form,h:height,rx:w*r,rz:d*r,
      deck:paved,yaw:-s.axis[2],light:6.6+(key%11)*.17,hue:[.811,.869,.734],dx:0,dz:0})
  }
}

export function gardenShelter(b,s){
  const {deck,edge:r,post:p,eave,peak,spire,run,pad:[l,t,d],colour:c}=s
  const {posts,beams,slats}=shelterShape(s)
  b.box((l+t)/2,deck-.196,0,t-l,.392,d*2,c.stone,'aggregate')
  for(const q of s.beds??[])planting(b,s,'shrub',...q,true)
  for(const q of s.border??[])planting(b,s,...q,false)
  for(const q of posts)pier(b,s,q)
  b.box(0,eave-.137,0,2*r-.103,.134,2*r-.103,c.wood)
  for(let j=0;j<4;j++)b.at(0,0,0,j*Math.PI/2,()=>{
    iron(b,s)
    screen(b,s,j)
  })
  b.pipe([0,peak-.041,0],[0,peak+.143,0],.113,c.wood,'metal',.038,12)
  b.pipe([0,peak+.141,0],[0,spire,0],.037,c.wood,'metal',.01,8)
  if(b.level<2&&s.drain)drainage(b,s)
  for(const u of beams)
    b.box(u,run.top-.2985,0,.21,.197,2*p+.6,c.wood)
  for(const v of slats)
    b.box((p+run.end)*.5,run.top-.1,v,run.end-p,.2,.12,c.wood)
}
