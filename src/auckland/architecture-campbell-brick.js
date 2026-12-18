// Retained 1929 Campbell House wall. A sloping basement, lower shop
// openings and the three steel-sash rows share the original pier centres.
// The band of painted terracotta turns the diagonal Rutland shop corner.
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,line} from './architecture-shop-parts.js'
import {brickTop} from './architecture-campbell-mass.js'

const brick=0x965d46,smoke=0x794935,dark=0x462f2c,bead=0xa35f4c
const tile=0x9f513f,lead=0x302f2f,stone=0xad785a
const first=23.84,header=32.59
const lorne=[.494,4.877,9.538,13.119,16.391,19.848,23.274,26.701,30.127,
  33.553,36.98,40.406,43.833,46.95,49.975]

function brickwork(b,l,r,a,h,z,c){
  if(a>=h||r<=l)return
  b.face('archBrick',c,[l,a,z],[r,a,z],[r,h,z],[l,h,z],
    [l,a,r,a,r,h,l,h],[.611,.616,.969,.978])
}

function sash(b,x,w,y,h,salt){
  const l=x-w*.5,r=x+w*.5,z=.094
  line(b,x,y+h*.5,z,w+.159,h+.143,dark)
  elevation(b,l,y,r,y+h,z+.019,0,salt&1023,0x34424a,1,1,.51)
  if(b.level===2)return
  const cols=w>2.23?5:4
  const rows=3
  for(let j=0;j<=cols;j++){
    const t=l+w*j/cols
    line(b,t,y+h*.5,z+.033,j===0||j===cols?.043:.019,h+.056,lead)
  }
  for(let j=0;j<=rows;j++)line(b,x,y+h*j/rows,z+.038,w+.041,j&&j<rows?.022:.051,lead)
  b.box(x,y-.084,.157,w+.133,.148,.338,smoke,'paint',.53)
  b.box(x,y+h+.068,.138,w+.167,.093,.302,shade(brick,.84))
}

function pier(b,x,w,height,index){
  const t=(header+height)*.5
  const h=header-height
  const l=x-w*.5,r=x+w*.5
  if(b.level===2){
    brickwork(b,l,r,height,header,.168,smoke)
    return
  }
  b.box(x,t,.138,w,h,.465,brick,'paint',.617)
  brickwork(b,l,r,height,header,.379,index%3?brick:smoke)
  b.box(x,header-.024,.228,w+.153,.143,.479,smoke)
  if(b.level)return
  const inset=w*.384
  line(b,x,t,.397,inset,h-.164,0x593933)
  for(const sign of [-1,0,1])line(b,x+inset*sign*.286,t,.426,.044,h-.195,stone)
  for(const side of [-1,1]){
    b.box(x+side*(w*.5-.063),t,.396,.078,h-.047,.109,smoke)
    b.box(x+side*(w*.5-.063),height+.117,.371,.115,.157,.157,brick)
  }
}

function frieze(b,x,w,y,h){
  line(b,x,y,.121,w,h,0x733f34)
  if(b.level===2)return
  b.box(x,y,.173,w-.077,h-.118,.139,tile)
  if(b.level)return
  const shade=0xbf7866
  for(const sign of [-1,1]){
    const eye=x+sign*w*.255
    const a=h*.319
    for(let i=0;i<8;i++){
      const phase=i*.65+1.5
      const next=phase+.65
      const r=a*(1-i*.089),d=a*(1-(i+1)*.089)
      b.line(eye+r*Math.cos(phase)*sign,y+r*Math.sin(phase),.267,
        eye+d*Math.cos(next)*sign,y+d*Math.sin(next),.267,.054,.081,shade)
    }
    b.line(x,y+h*.261,.267,x+w*.13*sign,y-h*.243,.267,.063,.078,shade)
  }
}

function basement(b,l,r,y,k,short){
  const x=(l+r)*.5,w=r-l
  const floor=Math.max(19.591,y+.124)
  const cap=short?23.121:23.277
  if(cap-floor<.622)return
  const h=cap-floor
  const frame=dark
  const s=Math.min(w*.132,.347)
  field(b,l+s,r-s,floor-.421,cap+.087,.061,0x282224)
  elevation(b,l+s+.039,floor+.034,r-s-.039,cap,.079,16,k*41+33,0x292e2f,1,Math.max(2,Math.round(w*.777)),.587)
  if(b.level===2)return
  for(let j=0;j<=3;j++){
    const tx=l+s+(w-s*2)*j/3
    b.box(tx,floor+h*.5,.124,.073,h+.171,.128,frame)
  }
  b.box(x,floor-.081,.177,w-.221,.176,.286,smoke)
  b.box(x,cap-.41,.138,w-.12,.063,.169,frame)
  for(const side of [-1,1]){
    const t=x+side*(w*.5-.132)
    b.box(t,21.231,.244,.314,4.568,.443,brick)
    brickwork(b,t-.154,t+.156,18.949,23.512,.471,stone)
  }
}

function belt(b,l,r){
  const w=r-l,x=(l+r)*.5
  if(w<.11)return
  b.box(x,23.518,.314,w,.665,.641,tile)
  if(b.level===2)return
  for(const y of [23.148,23.834,23.971])b.box(x,y,.403,w+.032,.107,.821,bead)
  const count=Math.max(1,Math.round(w/.557)),step=w/count
  for(let k=0;k<count;k++){
    const t=l+step*(k+.5)
    const colour=0xce8f74
    for(const s of [-1,1]){
      b.line(t-step*.49,23.512,.646,t,23.512+s*.191,.671,.043,.056,colour)
      b.line(t,23.512+s*.191,.671,t+step*.49,23.512,.646,.043,.056,colour)
    }
    if(!b.level)b.box(t,23.512,.681,.056,.134,.065,stone)
  }
}

export function heritageFace(b,e,i){
  const west=i===0,corner=i===20
  const w=e.w
  const centres=west?lorne.map(x=>x*w/50.41):corner?[.443,w-.443]:
    [.434,4.974,9.137,13.399,17.294,21.028,23.21].filter(x=>x<w-.093)
  const supports=west?18.517:w
  b.at(e.x,0,e.z,e.yaw,()=>{
    brickwork(b,0,w,18.177,brickTop,0,brick)
    b.box(w*.5,brickTop,.069,w+.124,.179,.294,smoke)
    b.box(w*.5,header+.078,.148,w+.081,.093,.39,smoke)
    for(let j=0;j<centres.length;j++){
      const x=centres[j]
      const y=b.ground(e.x+e.nz*x+e.nx*.21,e.z-e.nx*x+e.nz*.21)
      const bottom=x<supports?first:Math.max(21.361,y-.315)
      const thickness=west&&j<3?1.051:.772
      pier(b,x,thickness,bottom,j)
      if(!j)continue
      const l=centres[j-1],width=x-l,t=(l+x)*.5
      const a=width-thickness-.376
      if(a<.68)continue
      const low=b.ground(e.x+e.nz*t+e.nx*.188,e.z-e.nx*t+e.nz*.188)
      for(let k=0;k<3;k++){
        const base=24.124+k*2.962
        if(low>base+1.076)continue
        sash(b,t,a,base,1.739,31*j+18*k+i)
        if(k<2&&!b.level){
          const y=base+2.319
          for(const sign of [-1,1])for(const slope of [-1,1])
            b.line(t,y+slope*.259,.096,t+a*.355*sign,y,.096,.059,.081,stone)
        }
      }
      frieze(b,t,a+.474,33.441,1.158)
      if(t<supports)basement(b,l,x,low,j,corner)
    }
    belt(b,0,supports)
    if(west){
      // Stepped service entry in the uphill brickwork.
      const x=32.145,h=2.491,low=b.ground(e.x+e.nz*x,e.z-e.nx*x)+.162
      field(b,x-1.763,x+1.763,low-.531,low+h+.41,.512,tile)
      line(b,x,low+h*.5,.567,2.553,h,lead)
      elevation(b,x-1.146,low+.025,x+1.146,low+h-.117,.587,0,294,0x253131,1,2)
      b.box(x,low+h+.021,.523,3.733,.127,.672,dark)
      b.box(x,low-.084,.48,2.812,.164,.985,stone)
      if(!b.level)for(const s of [-1,1])b.box(x+s*.117,low+1.1,.642,.036,.529,.068,stone)
    }
  })
}
