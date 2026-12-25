// A residential roof record can still retain one or more deep, glazed
// street entrances. Keep the archived footprint and all the other walls.
// Local X runs from the surveyed left jamb end of the edge, Z outwards.
import {bead,cutWall,lining} from './architecture-panelling.js'
import {roomCoordinates} from './architecture-rooms.js'
import {shade} from '../mesh.js'

const sill=0x233652,iron=0x343837,cap=0x727677
function pane(b,p,l,r,a,c,z,colour){
  const start=b.batches.get('housePane')?.u.length||0
  b.face('housePane',colour,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,start,p,{x:(l+r)*.5,y:(a+c)*.5,obscure:true})
}

// The transom may span a whole display or stop at the doorpost. A
// glazed side return lines the deeper showcases above the solid plinth.
function unit(b,p,run){
  const [l,r,a,c,u,v,y,bar,setback]=run
  const recessed=setback>.19,z=-setback,frame=p.body
  const top=recessed?bar:c,far=recessed?r:v
  const light=(x,t)=>{
    if(t-x<.15)return
    const start=x+.022,end=t-.022
    pane(b,p,start,end,a+.023,top-.024,-.045,recessed?0xa2a8a7:0x687777)
    lining(b,x,t,a,top,-.05,.024,frame)
    bead(b,x-.013,t+.013,a-.033,a+.028,-.054,.072,sill)
    for(const k of [x,t])bead(b,k-.025,k+.025,a+.028,top,-.052,.034,frame,.82,'stile')
  }
  light(l,u)
  light(v,r)
  const left=recessed?l:u
  pane(b,p,left,far,bar,c,-.042,0x262a2b)
  lining(b,left,far,bar,c,-.045,.024,frame)
  bead(b,left-.026,far+.026,bar-.047,bar+.049,-.062,.037,frame)
  bead(b,l-.046,r+.046,c-.024,c+.049,-.057,.038,frame)
  for(const x of [left,far])bead(b,x-.025,x+.025,bar+.049,c,-.051,.032,frame,.79,'stile')
  if(recessed){
    // Orient both returns into the entry. Use the outer casing only as
    // a stop at the lip. A full lining here would occlude the side glass.
    for(const [x,sign] of [[u,1],[v,-1]])b.at(x,0,0,sign*Math.PI*.5,()=>{
      const start=sign>0?0:z,end=start+setback
      pane(b,p,start,end,a,bar,0,0x929a9b)
      b.face('siding',frame,[start,y,0],[end,y,0],[end,a,0],[start,a,0],
        [0,0,0,setback/2.4,(a-y)/(21*p.wallCourse),setback/2.4,(a-y)/(21*p.wallCourse),0])
      bead(b,start,end,a-.036,a+.024,-.04,.038,sill)
    })
    b.face('paint',frame,[u,bar,z],[v,bar,z],[v,bar,0],[u,bar,0],null,[.33,.33,.65,.65])
  }else lining(b,u,v,y,bar,z-.02,.027,frame,'paint',frame,null,true)
  const pale=shade(frame,recessed?.701:.913)
  pane(b,p,u+.104,v-.104,y+.22,bar-.087,z,recessed?0x45494c:0x989d99)
  for(const [x,t] of [[u,u+.109],[v-.109,v]])bead(b,x,t,y+.214,bar-.086,z-.024,z+.034,pale,.55,'stile')
  bead(b,u,v,y,y+.224,z-.025,z+.036,pale)
  bead(b,u,v,bar-.092,bar,z-.025,z+.034,pale)
  for(const x of [u,v])bead(b,x-.036,x+.036,y,bar,z-.032,z+.061,frame)
  bead(b,u-.033,v+.033,y,y+.034,z-.014,z+.066,sill)
  if(!b.level){
    const x=v-.081,h=y+1.01
    b.box(x,h,z+.041,.037,.144,.017,cap,'metal')
    b.box(x-.042,h,z+.079,.113,.022,.028,iron,'metal')
    b.box(x,h,z+.061,.024,.024,.042,iron,'metal')
  }
}

function awning(b,p,[l,r,d,c,a,h,ties]){
  const u=(l+r)*.5,w=r-l
  b.box(u,(a+c)*.5-.033,d*.5,w,c-a-.066,d,p.body,'paint',.77)
  b.box(u,c-.033,d*.5,w+.014,.066,d+.004,cap,'metal')
  if(b.level>1)return
  const ledge=a+.43*(c-a)
  for(const x of [l,r])b.box(x,ledge,d*.5,.022,.022,d,p.body)
  bead(b,l,r,ledge-.012,ledge+.012,d,d+.017,p.body)
  for(const x of ties||[]){
    b.box(x,h,.06,.168,.094,.064,iron,'metal')
    b.pipe([x,h,.076],[x,c-.012,d-.073],.017,iron,'metal',.017,b.level?4:7,false)
    if(!b.level){
      b.box(x,c+.013,d-.082,.087,.028,.113,iron,'metal')
      b.pipe([x-.063,h,.106],[x+.063,h,.106],.024,cap,'metal',.024,6)
    }
  }
}

// A solid stepped crown cuts out the sky on both sides. Close the
// returns and lap the sheet cap over the last course of each step.
function envelope(b,e,p,q,bottom,height){
  const high=Math.max(...q.profile.map(([,y])=>y))
  const cuts=[]
  for(const [l,r,a,c,u,v,y] of q.run)cuts.push({l,r,a,c},{l:u,r:v,a:y,c:a})
  let start=0,previous
  for(const [end,top] of q.profile){
    const r=Math.abs(end-e.w)<.01?e.w:end,x=(start+r)*.5
    if(top<high)cuts.push({l:start,r,a:top,c:high})
    b.box(x,top+.024,-.067,r-start,.048,.244,p.body)
    if(previous&&top!==previous)b.box(start,(top+previous)*.5,-.063,.049,Math.abs(top-previous),.213,p.body)
    if(top>height)b.face('paint',p.body,[r,height,-.155],[start,height,-.155],[start,top,-.155],[r,top,-.155])
    previous=top
    start=r
  }
  cutWall(b,e,p,0,e.w,bottom,high,!b.level,false,cuts,true)
}

// Build the visible treads directly from the two-way walk solver. Each
// deep reveal gets a landing continuous with the threshold inside it.
function flight(b,e,s,run,grade){
  const x=s.x+e.w*.5
  for(let i=0;i<=s.count;i++){
    const y=s.y-i*s.rise
    const back=i?s.depth+(i-1)*s.run:-run[8],front=s.depth+i*s.run
    const ground=Math.min(y-.09,grade(s.l,front),grade(s.r,front))-.07
    b.box(x,(y+ground)*.5-.02,(back+front)*.5,s.width-.018,y-ground-.04,front-back,shade(sill,.79),'paint',.44)
    b.box(x,y-.021,(back+front)*.5+.009,s.width,.042,front-back+.018,sill)
  }
}

function ensign(b,p,[x,a,c]){
  b.box(x,a+.242,.063,.168,.491,.129,p.body)
  b.pipe([x,a,.13],[x,c,.13],.044,p.body,'metal',.035,8)
  b.box(x,c,.13,.095,.036,.095,cap,'metal')
  const cols=8,rows=3
  const point=(i,j)=>{
    const u=i/cols,v=j/rows
    return [x+1.02*u,c-.096-.55*(1-v)-.634*u,.13+.124*u*Math.sin(8*u+v)]
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    b.face('quayEnsign',0xffffff,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),
      [i/cols,j/rows,(i+1)/cols,j/rows,(i+1)/cols,(j+1)/rows,i/cols,(j+1)/rows])
  }
}

export function displayWall(b,e,p,q,flights,grade,foot,height){
  const bottom=Math.min(foot,grade(-e.w*.5,0)-.16,grade(e.w*.5,0)-.16)
  envelope(b,e,p,q,bottom,height)
  for(const cover of q.covers)awning(b,p,cover)
  for(const [i,run] of q.run.entries()){
    unit(b,p,run)
    if(flights)flight(b,e,flights[i],run,grade)
  }
  if(q.mast)ensign(b,p,q.mast)
  if(b.level>1)return
  if(q.bench){
    const [l,r,h]=q.bench,u=(l+r)*.5,y=grade(u-e.w*.5,.21)+h
    for(const x of [l+.18,r-.18])b.box(x,y-h*.59,.21,.122,h*1.12,.331,iron,'paint',.44)
    b.box(u,y-.034,.21,r-l,.068,.365,iron)
    b.hit(u,.21,r-l,.365)
  }
  // Record only the board shapes. These photographs do not establish
  // current tenants, lettering or other signage.
  for(const [l,r,a,c] of q.boards||[]){
    bead(b,l,r,a,c,.017,.081,sill)
    bead(b,l+.021,r-.021,a+.024,c-.024,.081,.092,p.body)
  }
}
