// Public apartment attributes establish the use and the surveyed roof
// and setbacks establish the mass. The suite mix is inferred. Keep this
// deterministic in street workers and on the horizon, including at tile
// boundaries where a neighbour or its street segment might be missing.
import {clamp,hash} from './world.js'

const chalk=[0xdad9d0,0xeee9db,0xe9e9e4,0xd8d9d5,0xebe6da,0xd5d0c2]
const stone=[0x998e80,0x968e82,0x938c81,0x7e807e,0xa39b8e,0x736e68,0x76695e]
const clay=[0xaa6b51,0x8a5440,0xbd8459,0x876659,0x795045,0x938375,0xbd8569]
const metal=[0x323638,0x3e4242,0x484c4d,0x252a2e,0x514f4b,0x373e43]
const enamel=[0xb54d30,0xd75331,0x916244,0xc06739,0x7f5144,0xbc6d29]
const battens=[0xa17151,0xb8895e,0x80573a,0x8e5833,0x965f36,0xc89267]
const zinc=[0x777979,0x80817f,0xaeaba3,0xb7b4aa,0xbbbbb4,0xe6e1d4]
const tint=[0x607476,0x779294,0x7b8283,0x516568,0x6a787d,0x566469]
const choose=(a,n)=>a[n%a.length]

// In survey records height is in decimetres. Low-rise blocks with a
// pitched cap and terrace setbacks often have rendered or clay skins.
// Larger courtyard blocks can share deep galleries for a whole wing.
export function apartmentProfile(m,p){
  const {r}=m
  if(!p.residential||p.special||p.name||p.characterRow||p.height<5.66||
    !(p.kind===3||p.kind===4||p.kind===5)||r[15]===false)return p
  const path=r[1],h=p.height
  let area=0,span=0
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    area+=path[i]*path[j+1]-path[j]*path[i+1]
    span=Math.max(span,Math.hypot(path[i]-path[j],path[i+1]-path[j+1]))
  }
  area=Math.abs(area)*.005
  if(area<61||span<46)return p
  const top=r[10]||[],s=p.seed
  const hotel=/\b(hotel|lodge|motel|hostel|student|hall of residence)\b/i.test(p.title)
  const compact=area<560&&h>20
  const terraces=top.length>=2&&area>1250
  const tall=h>=28
  const dark=r[5]&&((r[5]>>16)+(r[5]>>8&255)+(r[5]&255))<327
  const pitch=r[8]>0&&r[4]-r[3]>6
  const pitched=pitch&&h<19
  const mid=h<26.8&&!pitched&&!hotel
  const courtyard=tall&&(terraces||area>1290)
  const hand=(s>>>8)%3
  const style=hotel?'inn':courtyard?'gallery':compact?'city':
    mid&&area>=810&&!top.length?'fold':
    mid&&(dark||s%4===3)?'screen':
    (pitched||mid)&&(p.family||s%3!==1)?'brick':
    tall&&s%3!==2?'masonry':'slab'
  const industrial=style==='fold'||style==='screen'
  const brick=style==='brick'
  const wall=choose(chalk,s>>>6)
  const warm=choose(battens,s>>>13)
  const frame=choose(metal,s>>>18)
  const clad=choose(brick?clay:industrial?metal:stone,s>>>15)
  const surround=industrial&&hand!==2?frame:wall
  const rails=choose(zinc,s>>>10)
  const rail=brick||industrial||s%2?frame:rails
  const deep=choose(tint,s>>>21)
  const accent=courtyard?choose(enamel,s>>>14):industrial?warm:brick?clad:
    style==='city'?(s%2?choose(stone,s>>>21):frame):choose(zinc,s>>>16)
  const pitchWidth=hotel?3.19:compact?3.47:tall?3.739:brick?3.064:4.303
  const step=pitchWidth*(.928+((s>>>17)%8)*.018)
  p.suite={style,hotel,wall,warm,metal:frame,rail,rails,accent,clad,surround,deep,
    tall,industrial,brick,courtyard,step,hand,compact,
    podium:top.length>0&&r[3]<h*6.4&&h>13.6?r[3]*.1:0}
  p.body=surround
  p.trim=frame
  return p
}

// Each span follows a measured exterior wall. A deep loggia begins and
// ends on a pier. In short wings, shorten the reveal as the distance to
// the outer corner decreases. Nothing extends past either corner.
export function apartmentSpan(e,p,start,height,rows){
  const s=p.suite,w=e.w
  if(!s||w<.12||height-start<.14||!rows)return null
  const seed=hash(e.cx,e.cz,p.seed),f=seed>>>9
  const a=-w*.5,b=w*.5,dy=(height-start)/rows
  const base=s.podium&&height<=s.podium+.078
  const shoulder=w<2.06||dy<2.01||height-start<2.171
  const end=s.courtyard&&w<5.1&&seed%3===0
  const zone=base&&s.tall?s.metal:s.brick?s.clad:s.surround
  const parts=[]
  const add=(l,r,type,paint,offset=0,columns=1,mark=0)=>{
    if(r-l<.018)return
    parts.push({l,r,type,paint,offset,columns,mark,salt:(p.salt+parts.length*19+(seed>>>19))%1024})
  }
  if(shoulder||end){
    add(a,b,w>3.36?'service':'wall',w>3.36?s.metal:zone)
    return {parts,base,dy,seed,rows,zone}
  }
  const skinny=w<4.6
  const ashlar=s.style==='masonry'||s.style==='slab'
  const side=skinny?.122:s.courtyard?.303:s.industrial?.277:s.brick?.215:.212
  const count=clamp(Math.round((w-side*2)/s.step),1,120)
  const pitch=(w-side*2)/count
  const startBay=a+side
  const stack=e.nz<.35||w>=11.9||count<=2&&f%3===0
  const core=count>=6&&!s.hotel&&!base&&(s.industrial||s.courtyard||f%2)?
    clamp(Math.floor(count*(.315+.147*(f%3))),2,count-2):-1
  const open=!(base&&s.tall)&&!s.hotel&&!skinny
  const sequence=s.courtyard?[2,1,0,1,2,0]:s.industrial?[1,2,2,1,0,1]:
    s.brick?[2,1,0,1]:s.compact?[1,2,0,1]:ashlar?[2,1,0,2]:[1,0,2,1,2]
  const displacement=f%sequence.length
  const joint=skinny?0:s.industrial?.207:s.courtyard?.219:ashlar?.194:.144
  let prior=a
  for(let i=0;i<count;i++){
    const first=i===0,last=i===count-1
    const l=first?startBay:startBay+i*pitch+joint*.5
    const r=last?b-side:startBay+(i+1)*pitch-joint*.5
    const slot=sequence[(i+displacement)%sequence.length]
    const wide=r-l>2.35
    const loggia=open&&wide&&i!==core&&(
      slot===2&&(stack||count<5||e.nz<.79)||
      (s.industrial&&count===2||count===1&&stack)&&slot===1)
    const standard=s.courtyard||s.compact?1.092:s.industrial?1.291:.981
    const setback=loggia?-Math.min(standard,l-a+.438,b-r+.438):-.053
    const trim=s.brick?s.clad:s.courtyard?s.wall:base?zone:s.industrial?s.clad:s.surround
    add(prior,l,'post',trim,first?0:s.courtyard?.192:s.industrial?.233:.096)
    if(i===core){
      // Full-height stair and lift bays are distinguished by their
      // transoms. Alternating warm battens screen the landing returns.
      const width=Math.min(1.78,(r-l)*.503)
      add(l,r-width,'blade',s.industrial?s.warm:s.clad,.081)
      add(r-width,r,'landing',s.metal,-.146)
    }else if(loggia){
      add(l,r,'balcony',s.industrial?s.metal:s.clad,setback,r-l>5.96?2:1,i)
    }else{
      const even=(i+(f>>>3))%2===0
      const stair=base&&s.tall&&slot!==1
      const office=base&&s.tall||s.hotel
      const sidewall=skinny&&(w<2.65||f%7===0)
      const dark=slot===0||s.courtyard&&i%4<2
      const bedroom=sidewall||!office&&(!s.industrial||slot!==1)
      const colour=base?s.metal:s.brick?s.clad:s.industrial?even?s.clad:s.wall:
        s.courtyard?dark?s.clad:s.wall:s.hotel?even?s.clad:s.wall:
        s.compact?even?s.clad:s.wall:dark?s.clad:s.wall
      const type=sidewall?'blade':stair?'service':bedroom?'window':'picture'
      add(l,r,type,colour,type==='blade'?.018:setback,r-l>5.43?2:1,i)
    }
    prior=r
  }
  add(prior,b,'post',zone)
  return {parts,base,dy,seed,rows,zone}
}
