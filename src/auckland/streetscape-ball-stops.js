// Shared frame and evidence in scripts/auckland/ashley-fields.md.
// Coordinates follow the western pitch. The two central mast sites
// have clear covers in the image and remain open for cricket.
import {ashleyFrame} from './streetscape-ashley.js'
import {fieldBank} from './streetscape-field-kit.js'
import {groundAt} from './streetscape-height.js'

export const ashleyLights=[
  [-778.93,-18670.19,-779.26,-18669.91,45.67,1.005,-1.432,5,0,25.1],
  [-773.77,-18591.41,-774.21,-18591.24,45.59,1.005,-1.495,5,0,25.1],
]

// Both surveys show a crossbar in these three positions. The fourth
// frame had been moved off the line in the photograph.
export const ashleyGoals=[
  [.08,-50.28,26.48],[70.62,-50.16,27.19],[70.76,50.13,27.16],
]

// One open run per line of supports. The perimeter turns twice at
// both ends of the western sideline inset. Leave the shoulders open
// where no clear continuation can be measured.
export const ashleyStops=[
  [5.86,[[-20,-53.3],[-10,-53.3],[.05,-53.3],[10.05,-53.3],[20,-53.3]]],
  [5.77,[[50.75,-56.12],[60.75,-56.12],[70.75,-56.12],[80.9,-56.12],[90.75,-56.12]]],
  [5.8,[[-38.28,-63.95],[-38.28,-55.65],[-38.28,-47.3],[-38.28,-39],
    [-38.28,-30.7],[-38.28,-22.4],[-41.32,-19.2],[-41.32,-9.45],
    [-41.32,.3],[-41.32,10.1],[-41.32,19.95],[-38.28,23],[-38.28,31.35],
    [-38.28,39.6],[-38.28,47.85],[-38.28,56.06],[-28.4,56.06],[-18.8,56.06],
    [-9.25,56.06],[0,56.06],[9.3,56.06],[18.65,56.06],[27.9,56.06],
    [37.2,56.08],[46.55,56.08],[55.85,56.1],[65.3,56.1],[75,57.12],[84.9,57.45]]],
]

const [x,z,c,s]=ashleyFrame
const pos=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
const zinc=0x657e78,cord=0x344f4d,white=0xdadcd6
const route=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
function support(b,u,v){
  const [a,d]=pos(u,v)
  if(b.region.blocked(a,d,.18)||b.region.roadAt(a,d,.18,route))return
  const y=groundAt(b,a,d)
  if(Math.abs(y-24.03-.01*u)<.56)return y
}

// Ball-stop fabric has an open square grid. Reuse the cord material
// and its distance filtering. No closed wall or solid shadow plane.
function stop(b,height,points){
  const id=b.level===2?'far':'metal'
  for(let i=1;i<points.length;i++){
    const [u,v]=points[i-1],[a,d]=points[i]
    const t=(u+a)*.5,r=(v+d)*.5
    if(!b.covers(...pos(t,r)))continue
    const l=support(b,u,v),h=support(b,a,d)
    if(l==null||h==null||support(b,t,r)==null)continue
    const length=Math.hypot(a-u,d-v)
    const [X,Z]=pos(u,v),[A,D]=pos(a,d)
    b.at(X,.132,Z,Math.atan2(Z-D,A-X),()=>{
      const high=24.03+.01*u+height,end=24.03+.01*a+height
      function post(offset,base,cap){
        b.pipe([offset,base-.22,0],[offset,cap+.04,0],.067,zinc,id,.06,b.level?5:8)
        if(!b.level)b.box(offset,base+.029,0,.22,.151,.22,0x8d918d,'kerb')
      }
      post(0,l,high)
      if(i===points.length-1)post(length,h,end)
      b.line(0,high,0,length,end,0,.042,.045,zinc,id)
      if(b.level<2){
        b.face('twine',cord,[0,l+.08,0],[length,h+.08,0],[length,end,0],[0,high,0],
          [0,16,length,16,length,16+height,0,16+height])
        b.line(0,l+.08,0,length,h+.08,0,.016,.016,cord,id)
        if(!b.level)b.line(0,high-2,0,length,end-2,0,.014,.014,cord,id)
      }
      b.hit(length*.5,0,length,.13)
    })
  }
}

// The bright rear and side bars lie on the ground. Uprights have a
// walking obstruction, low rails are passable and the mouth stays clear.
function goal(b,[u,v,bar]){
  const [X,Z]=pos(u,v)
  if(!b.covers(X,Z))return
  const half=3.71,depth=Math.sign(v)*1.94
  const left=support(b,u-half,v),right=support(b,u+half,v)
  const backL=support(b,u-half,v+depth),backR=support(b,u+half,v+depth)
  if([left,right,backL,backR].some(y=>y==null||Math.abs(bar-y-2.44)>.2))return
  const id=b.level===2?'far':'paint',count=b.level?6:10
  b.at(X,.132,Z,Math.atan2(-s,c),()=>{
    b.pipe([-half,bar,0],[half,bar,0],.058,white,id,.058,count)
    for(const [k,y,back] of [[-half,left,backL],[half,right,backR]]){
      b.pipe([k,y-.21,0],[k,bar+.054,0],.058,white,id,.058,count)
      b.hit(k,0,.146,.146)
      if(b.level<2)b.line(k,y+.044,0,k,back+.045,depth,.087,.085,white,id)
    }
    if(b.level<2)b.line(-half,backL+.045,depth,half,backR+.045,depth,.087,.085,white,id)
  })
}

export function ballStops(b){
  const r=b.size*.5
  if(Math.abs(b.cx+848)>r+84||Math.abs(b.cz+18632)>r+72)return
  for(const bank of ashleyLights)if(b.covers(bank[0],bank[1]))fieldBank(b,bank)
  for(const row of ashleyGoals)goal(b,row)
  for(const [height,points] of ashleyStops)stop(b,height,points)
}
