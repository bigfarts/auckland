import {housePoint,angle,trim,bead,frameWhite,wood,slate,lead,stone,
  level,porchEnd,stairStart,stairEnd,tread,stairRise,porchWidth} from './university-house-plan.js'
import {sash} from './university-house-joinery.js'
import {houseLantern} from './night-lamps-campus.js'

const bronze=0x815f35,oak=0x573a2a,seal=0x333331
const ridge=42.498,verge=42.017,front=-5.844,width=2.568
function entrance(f){
  const doorD=porchEnd-.048
  const low=level+.053
  f.box(0,low,doorD,1.584,2.512,.104,oak)
  f.box(0,low-.047,doorD-.097,1.583,.071,.307,stone)
  for(const sign of [-1,1]){
    const x=.737*sign
    f.box(x,low,doorD-.018,.127,2.743,.234,trim)
    if(!f.far){
      for(const u of [.182,.532]){
        for(const [y,h]of [[.433,.683],[1.238,.691],[1.987,.584]]){
          const p=sign*u
          f.box(p,low+y-h*.5,doorD-.066,.271,h,.042,0x76513b)
          f.box(p,low+y-h*.5+.042,doorD-.092,.211,h-.084,.021,0x51362b)
        }
      }
      const keyX=sign*.09
      f.box(keyX,low+.835,doorD-.133,.073,.337,.039,bronze)
      f.line([keyX,low+.926,doorD-.194],[keyX,low+1.12,doorD-.194],.034,bead,.041)
      if(f.full){
        const grip=(h,r)=>f.b.pipe(f.pos(keyX,low+h,doorD-.141),f.pos(keyX,low+h,doorD-.198),r,bronze,'metal',r,8)
        grip(.93,.022)
        grip(1.111,.022)
        grip(.882,.012)
        for(const y of [.836,1.139,1.156])grip(y,.004)
      }
    }
    const a=sign*1.182
    sash(f,{x:a,w:.592,low:39.013,high:41.614,kind:'side',rows:3,cols:1},porchEnd-.036)
    f.box(sign*.855,level,porchEnd-.024,.168,3.536,.221,trim,bead)
    f.box(sign*.855,41.612,porchEnd-.072,.257,.077,.273,bead)
    f.box(sign*.855,41.686,porchEnd-.052,.32,.172,.261,trim)
    f.box(sign*1.345,level+.087,porchEnd-.002,.211,.069,.083,seal)
  }
  sash(f,{x:0,w:1.277,low:40.928,high:41.657,kind:'side',cols:2,rows:1},doorD-.039)
  f.box(0,40.771,doorD-.055,1.555,.133,.199,trim)
  f.box(0,low,doorD-.056,.063,2.498,.043,oak)
  f.box(0,41.78,doorD-.016,3.35,.116,.216,bead)
  if(!f.far)f.b.line(...f.pos(-.546,low+.048,doorD-.122),...f.pos(.53,low+.048,doorD-.122),.103,.019,bronze,'metal')
}

// Slender iron posts carry a riveted corner bracket in both directions.
// The voids between the two curved edges are open, including in shadow.
function fretwork(f,x,d,tx,tz){
  const point=(along,y)=>[x+tx*along,y,d+tz*along]
  const arc=(t,h)=>point(.076+.813*(1-Math.cos(t)),41.038+.78*Math.sin(t)+h)
  const n=f.full?11:6
  for(let i=0;i<n;i++){
    const a=i*Math.PI/(2*n),b=(i+1)*Math.PI/(2*n)
    const low=arc(a,0),high=arc(b,0)
    f.line(low,high,.048,trim)
    if(i<n-2){
      const c=point(low[0]===x?Math.abs(low[2]-d):Math.abs(low[0]-x),41.837)
      f.line(i%2?low:high,c,.023,bead)
    }
  }
}

function columns(f){
  for(const s of [-1,1]){
    const x=2.163*s,d=-4.946
    if(f.coarse){
      f.box(x,level,d,.154,41.917-level,.154,trim)
      continue
    }
    const post=(a,h,r,R,tint)=>f.b.pipe(f.pos(x,a,d),f.pos(x,h,d),r,tint,'paint',R,f.full?12:7)
    post(level,level+.108,.151,.142,bead)
    post(level+.109,38.946,.106,.09,trim)
    post(38.93,39.05,.123,.108,bead)
    post(39.031,41.226,.081,.073,frameWhite)
    post(41.207,41.252,.101,.097,bronze)
    post(41.254,41.479,.081,.091,trim)
    post(41.468,41.644,.112,.142,trim)
    post(41.623,41.698,.16,.17,bead)
    f.box(x,41.696,d,.321,.11,.325,trim)
    fretwork(f,x,d,-s,0)
    fretwork(f,x,d,0,1)
    f.line([x,41.812,d],[x,41.812,porchEnd],.113,trim)
    if(!f.full)continue
    for(let j=0;j<35;j++){
      const t=d+.743+j*.106
      f.line([x,41.715,t],[x,41.821,t+.064],.024,bead)
      f.line([x,41.711,t],[x,41.82,t-.064],.024,bead)
    }
    f.line([x,41.711,d+.567],[x,41.71,porchEnd],.034,trim)
  }
  f.line([-2.235,41.814,-4.947],[2.235,41.814,-4.947],.115,trim)
  if(!f.full)return
  const left=-1.964,right=1.964,d=-4.987
  // The diamond lattice is open on both sides. The brackets below
  // the frieze throw a moving lace-like shadow over the landing.
  f.line([left,41.664,d],[right,41.664,d],.025,trim)
  for(let i=0;i<30;i++){
    const x=left+(i+.5)*(right-left)/30
    for(const s of [-1,1])f.line([x-.06*s,41.661,d],[x+.06*s,41.788,d],.018,trim)
  }
}

function portico(f){
  const apex=[0,ridge,front],back=[0,ridge,porchEnd]
  for(const s of [-1,1]){
    const a=[s*width,verge,front],c=[s*width,verge,porchEnd]
    const q=[a,apex,back,c]
    if(s<0)q.reverse()
    f.face(0xb6b9ae,...q,27)
    if(!f.far){
      const r=q.toReversed().map(([x,y,z])=>[x,y-.131,z])
      f.face(wood,...r)
      f.line(a,c,.094,lead,.117)
    }
    f.line(a,apex,.179,trim,.141)
    f.box(s*(width-.104),41.862,(front+porchEnd)*.5,.143,.188,porchEnd-front,trim,bead)
    f.box(s*width,verge-.061,(front+porchEnd)*.5,.093,.125,porchEnd-front,bead)
  }
  f.face(wood,[width,verge-.054,front],[-width,verge-.054,front],[0,ridge-.061,front],null)
  f.box(0,verge-.172,front+.043,width*2,.143,.181,trim,bead)
  // The lining closes the gable as well as the pitched soffit. Its
  // upper edge laps the roof so low sun cannot shine through the trim.
  f.face(wood,[-width,verge-.12,front+.121],[width,verge-.12,front+.121],
    [0,ridge-.022,front+.121],null)
  f.line(apex,back,.068,lead)
  columns(f)
  if(f.coarse)return
  // The finial above the entrance gable and a small pendant inside.
  f.line([0,42.059,front-.147],[0,43.285,front-.014],.048,frameWhite)
  for(const [y,w]of [[42.172,.117],[42.245,.087],[42.604,.142],[42.765,.089]]){
    f.box(0,y,front-.091,w,.051,w,bead)
  }
  f.line([0,42.318,-3.647],[0,41.742,-3.647],.021,slate)
  const b=f.b
  b.at(...housePoint(0,0,0),-angle,()=>{
    houseLantern(b)
    // Small square lantern fixed to the gable beside the centre finial.
    b.at(-.257,42.358,front-.143,-.088,()=>{
      b.box(0,0,0,.339,.208,.089,0x343936,'metal')
      b.box(0,.001,-.047,.273,.142,.011,0x6e7369,'metal')
      b.box(0,.001,-.053,.215,.092,.009,0x9f9b81,'paint')
      if(f.full)for(const s of [-1,1])b.box(.139*s,.009,.077,.019,.197,.143,lead,'metal')
    },-.417)
    const lamp=(y,h,r,R,tone,material)=>b.pipe([0,y,-3.647],[0,h,-3.647],r,tone,material,R,8)
    lamp(41.573,41.764,.168,.041,0x38392e,'metal')
    lamp(41.332,41.595,.104,.136,0xffefce,'archLantern')
    lamp(41.285,41.332,.058,.134,0x38392e,'metal')
    for(let i=0;i<4;i++){
      const c=Math.cos(i*Math.PI*.5),s=Math.sin(i*Math.PI*.5)
      b.line(c*.104,41.314,-3.647+s*.104,c*.138,41.616,-3.647+s*.138,.017,.017,slate,'metal')
    }
  })
}

export function stairs(f){
  // The broad front steps start above the measured lawn at 37.76 m.
  // Landing and riser dimensions are shared with the walk query.
  f.box(0,37.417,(stairEnd+porchEnd)*.5,porchWidth*2,level-37.417,porchEnd-stairEnd,stone,0xb0a99b)
  for(let i=0;i<3;i++){
    const v=stairStart+i*tread
    const y=level-(2-i)*stairRise
    f.box(0,37.389,v+tread*.5,4.303,y-37.389,tread,stone,0xb8b1a4)
    if(!f.coarse)f.box(0,y-.04,v,4.304,.042,.073,0xc5beb0,0xcfc6af)
  }
  if(!f.coarse){
    for(const side of [-1,1]){
      f.box(2.249*side,37.611,stairStart+.552,.209,.647,1.141,stone,wood)
      f.box(2.249*side,38.196,stairStart+.552,.257,.082,1.185,0xaba492,0xc2bba9)
      f.box(2.322*side,level,(stairEnd+porchEnd)*.5,.116,.082,porchEnd-stairEnd,stone)
    }
    f.box(0,level+.001,-1.238,1.69,.01,1.045,0x5b5044,0x665b4b)
  }
  entrance(f)
  portico(f)
}
