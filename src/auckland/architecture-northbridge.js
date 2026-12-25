// Northbridge's new Akoranga wings, with the covered garden and
// basement access kept separate from the four apartment footprints.
import {frame} from './architecture-frame.js'
import {northbridge,turn,end,main} from './architecture-northbridge-plan.js'
import {northbridgeRoof} from './architecture-northbridge-roof.js'
import {row,wall,core,storeys} from './architecture-northbridge-wall.js'

const pale=0xdadad5,dark=0x393c40,iron=0x2c3034
const east=(b,axis,x,l,r,j,runs,seed,opt)=>row(b,axis,[x,r],[x,l],j,runs,seed,opt)
const west=(b,axis,x,l,r,j,runs,seed,opt)=>row(b,axis,[x,l],[x,r],j,runs,seed,opt)
const north=(b,axis,z,l,r,j,runs,seed,opt)=>row(b,axis,[r,z],[l,z],j,runs,seed,opt)
const south=(b,axis,z,l,r,j,runs,seed,opt)=>row(b,axis,[l,z],[r,z],j,runs,seed,opt)
const single=type=>[[0,type]]
const low={lo:true},door=single('entry'),pair=single('pair')

function whiteReturn(w,j,h){
  const y=j?storeys[j]:20.4
  w.fill(0,w.e.w,y,h)
}
function joins(b,A,B,y,h,axis=main){
  const w=wall(b,axis,A,B)
  w.fill(0,w.e.w,y,h)
}

// Both of the 2020 wings have repeated pale paired bays and red
// blade screens. The projecting services and lifts face the gardens.
function endeavour(b,u){
  const V=x=>end.line(x,-40.9)
  for(let j=0;j<3;j++){
    const top=j===2?34.307:storeys[j+1]
    east(b,end,16.23,-42.9,V(16.23),j,[[6.39,'deck',1],[12.87,'pair'],
      [17.87,'deck',1],[22.86,'deck',-1],[29.18,'pair'],[34.54,'deck',1],
      [40.49,'deck',-1],[0,'one']],203,low)
    north(b,end,-42.9,14.83,16.23,j,single('slot'),324,low)
    east(b,end,14.83,-50.31,-42.9,j,[[3.9,'deck',-1],[0,'one']],191,low)
    north(b,end,-50.31,.93,14.83,j,[[5.282,'deck',1],[10.34,'deck'],[0,'pair']],301,low)
    west(b,end,.93,-50.31,-27.92,j,[[5.82,'deck'],[12.09,'pair'],
      [17.33,'deck'],[0,'pair']],104,low)
    west(b,end,.93,-19.28,V(.93),j,[[4.26,'entry'],[9.8,'pair'],
      [13.82,'deck'],[17.44,'entry'],[0,'slot']],211,{lo:true,top})
    // The higher end plate stands above Fernlea at their shared edge.
    if(j===2){
      const seam=wall(b,end,[.93,V(.93)],[16.23,V(16.23)],dark)
      seam.fill(0,seam.e.w,33.26,34.32)
    }
  }
  core(b,u)
}

function fernlea(b,u){
  const l=u.outline[0][0],r=u.outline.at(-1)[0]
  for(let j=0;j<3;j++){
    east(b,main,r,-40.9,0,j,[[7.91,'deck',1],[14.32,'pair'],[19.46,'deck',1],
      [24.68,'deck',-1],[31.11,'pair'],[36.04,'deck',1],[0,'deck',-1]],279,low)
    west(b,main,l,-40.9,-30.01,j,[[5.17,'deck'],[0,'pair']],156,low)
    west(b,main,l,-21.23,0,j,[[4.11,'entry'],[10.37,'pair'],
      [15.53,'deck'],[0,'pair']],297,low)
    const h=j===2?33.276:storeys[j+1]
    whiteReturn(wall(b,main,[16.51,0],[r,0]),j,h)
  }
  core(b,u)
  // White parapets at the two paired window stacks punctuate the eave.
  const f=frame(b,main.axis,0)
  for(const v of [-27.91,-11.115]){
    f.box(r-.016,33.24,v,.153,1.276,6.437,pale)
  }
}

function gardenia(b,u){
  const l=u.outline[0][0]
  const L=turn.line(1.53,35.25),R=turn.line(14.03,35.25)
  for(let j=0;j<5;j++){
    // Viewed from Akoranga Drive the two screened pairs flank the
    // broad white twin-window stack. Upper suites use dark cladding.
    east(b,main,18.06,8.25,35.25,j,[[3.31,'one'],[8.84,'deck',-2],
      [14.17,'deck',2],[21.31,'pair'],[0,'deck',-2]],715)
    east(b,main,16.51,0,8.25,j,[[4.12,'deck',-2],[0,'deck',2]],242)
    whiteReturn(wall(b,main,[18.06,8.25],[16.51,8.25]),j,storeys[j+1])
    if(j===3||j===4)north(b,main,0,l,16.51,j,[[4.62,'deck'],[9.3,'pair'],[0,'pane']],108)
    west(b,main,l,0,20.63,j,[[5.92,'pair'],[11.67,'deck'],[15.93,'one'],[0,'deck']],317)
    west(b,main,l,29.57,35.25,j,door,416)
    const stop=storeys[j+1]
    // South return. The corner suites sit one bay behind the principal
    // façade under a taller hipped plate, with views over the reserve.
    const taller={top:41.457}
    east(b,turn,14.03,R,15.68,j,[[4.06,'deck'],[9.47,'slots'],[0,'deck']],317,taller)
    south(b,turn,15.68,1.53,14.03,j,[[3.77,'pair'],[7.92,'pane'],[0,'deck']],109,taller)
    if(j===0)west(b,turn,1.53,L,15.68,j,[[4.18,'entry'],[9.82,'pair'],[0,'pane']],119)
    else if(L<.47)whiteReturn(wall(b,turn,[1.53,L],[1.53,.47]),j,stop)
    const right=u.outline[9][0]
    south(b,main,35.25,right,18.06,j,single('pane'),249)
    const left=u.outline[6][0]
    whiteReturn(wall(b,main,[l,35.25],[left,35.25]),j,stop)
  }
  joins(b,[1.53,.47],[1.53,15.68],39.397,41.457,turn)
  joins(b,[1.53,L],[1.53,.47],39.455,41.457,turn)
  joins(b,[14.03,R],[1.53,L],39.455,41.457,turn)
  core(b,u)
}

function lobby(b,f,u){
  const y=storeys[1]-.213
  f.box(-19.495,y,8.26,42.05,.213,15.58,dark,pale,true)
  f.box(-12.515,y,18.47,8.79,.213,4.84,dark,pale,true)
  // The paths and stairs continue beneath the lift landing. A pair of
  // narrow piers marks the lift lobby without blocking either route.
  for(const x of [-16.68,-8.31]){
    f.box(x,23.65,18.669,.344,y-23.65,2.423,pale)
    if(!f.far){
      const [X,Z]=turn.point([x,18.669])
      b.hit(X,Z,.344,2.423,-turn.axis[2])
    }
  }
  // The signed stairs pass the face of the lift before turning under
  // its south-east corner. Keep that opening out of the glazed screen.
  for(const [a,d] of [[-16.515,-14.98],[-12.96,-11.42],[-9.12,-8.48]]){
    const w=wall(b,turn,[a,19.826],[d,19.826])
    w.fill(0,d-a,23.96,y,0,0x709297,'paint')
    if(!w.far){
      w.fill(0,d-a,24.52,y,.03,0xb0cccc,'screenGlass')
      const [X,Z]=turn.point([(a+d)/2,19.826])
      b.hit(X,Z,d-a,.076,-turn.axis[2])
    }
  }
  core(b,u,true,storeys[1])
}
function hauraki(b,u){
  const f=frame(b,turn.axis,0),bottom=storeys[1]-.213
  const lower={top:bottom}
  north(b,turn,1.51,-39.48,-5.76,0,[[4.82,'door'],[11.8,'pair'],[16.98,'pane'],
    [23.91,'pair'],[28.42,'door'],[0,'pane']],113,lower)
  west(b,turn,-39.48,1.51,14.58,0,[[6.54,'pane'],[0,'pane']],325,lower)
  east(b,turn,-5.76,1.51,14.58,0,[[5.34,'door'],[0,'pair']],211,lower)
  south(b,turn,14.58,-39.48,-5.76,0,[[8.33,'pane'],[13.37,'door'],[20.1,'plain'],
    [27.48,'pair'],[0,'pane']],254,lower)
  for(let j=1;j<=4;j++){
    const opt={top:39.397}
    north(b,turn,.47,-40.52,1.53,j,[[5.71,'deck',-2],[12.24,'pair'],[17.36,'deck',-2],
      [22.37,'deck',2],[29.31,'pair'],[35.16,'deck',-1],[0,'deck',1]],193,opt)
    west(b,turn,-40.52,.47,16.05,j,[[5.27,'deck',-1],[10.48,'deck',1],[0,'deck',-1]],283,opt)
    south(b,turn,16.05,-40.52,-16.91,j,[[5.47,'deck'],[10.95,'plain'],
      [16.1,'deck'],[19.21,'plain'],[0,'deck']],351,opt)
    south(b,turn,16.05,-8.12,1.53,j,[[5.533,'pane'],[0,'one']],112,opt)
    whiteReturn(wall(b,turn,[1.53,16.05],[1.53,15.68]),j,j===4?39.397:storeys[j+1])
  }
  lobby(b,f,u)
}

export function northbridgeApartments(b,r){
  const u=northbridge.unit(r)
  if(!u)return false
  const i=northbridge.units.indexOf(u)
  if(i===0)endeavour(b,u)
  if(i===1)fernlea(b,u)
  if(i===2)gardenia(b,u)
  if(i===3)hauraki(b,u)
  northbridgeRoof(b,u,i)
  return true
}
