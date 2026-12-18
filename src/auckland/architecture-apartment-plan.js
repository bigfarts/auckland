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

// A shallow convex arc is digitised as several short chords. Treat the
// run as one projecting bay instead of classifying each chord as a blank
// service return. Use survey keys rather than floating point angles so
// a reversed winding has no effect on the result.
const arcKey=(x,z)=>Math.round(x*20)*2097152+Math.round(z*20)
function swept(path,s){
  const segments=[]
  for(let j=0,i=path.length-2;j<path.length;i=j,j+=2){
    const x=path[j]-path[i],z=path[j+1]-path[i+1],d=Math.hypot(x,z)
    if(d<1)continue
    segments.push({x:x/d,z:z/d,d,key:arcKey(s.x+(path[j]+path[i])*.05,s.z+(path[j+1]+path[i+1])*.05)})
  }
  let set=null
  const n=segments.length
  for(let j=0;j<n;j++){
    const a=segments[(j+n-1)%n],b=segments[j],c=segments[(j+1)%n]
    const shortest=Math.min(a.d,b.d,c.d),longest=Math.max(a.d,b.d,c.d)
    if(shortest<9.3||longest>1.7*shortest||longest>72)continue
    if(a.x*b.x+a.z*b.z<.768||b.x*c.x+b.z*c.z<.768)continue
    const u=a.x*b.z-a.z*b.x,v=b.x*c.z-b.z*c.x
    if(u*v<.0026||Math.abs(u-v)>.226)continue
    set??=new Set()
    set.add(a.key)
    set.add(b.key)
    set.add(c.key)
  }
  return set
}

// Three common high-rise wall assemblies have distinct opening grids.
// A curved plan with many similar short chords, a shallow storey pitch
// and small floor plates is a good indication of repetitive precast rooms.
// A compact tower with taller floors can instead have a continuous
// glazed strip around the short chords. A straight main elevation often
// has a full-height stack of balconies recessed between concrete blades.
function roomGrid(m,shape,area,span,h){
  const {r,id}=m
  const {curve,tall,compact,framed,hotel}=shape
  if(!tall||hotel||!compact&&!framed||shape.podium)return
  const levels=r[7],dy=h/levels
  const chords=curve?.size||0
  if(compact&&chords>=8&&chords>=r[1].length*.269&&span<9.65&&
      levels>=14&&dy>2.69&&dy<3.162&&area>214){
    shape.system='panel'
    shape.wall=shape.surround=0xcac7bf
    shape.rail=0x919294
    shape.metal=0x414649
    return
  }
  if(compact&&chords&&levels>=12&&dy>=3.24&&span<=14.8&&area<388){
    shape.system='ribbon'
    shape.wall=shape.surround=shape.rails=0x94abac
    shape.metal=shape.rail=0x263435
    // Enamel colour on the rounded corner tower, recorded from the street.
    if(id===3919589)shape.wall=shape.surround=0x86cca7
    return
  }
  if(compact&&levels>=9||framed&&levels>=13&&area<625){
    shape.system='blades'
    shape.framed=false
    shape.layout=(r[1].length>19?1:compact?2:0)
    shape.span=span
    shape.strong=r[1].length<=18&&area>470
    if(id===3919914)shape.clad=0x65524a
    if(id===3919590){
      shape.wall=shape.surround=0xeeeae4
      shape.clad=0x676769
    }
  }
}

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
  const framed=tall&&!hotel&&!courtyard&&!terraces&&!compact&&!r[8]&&path.length<=26
  const style=hotel?'inn':courtyard?'gallery':compact?'city':framed?'frame':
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
  const accent=framed?(hand===1?0xa64938:hand===0?0x875641:0x656867):
    courtyard?choose(enamel,s>>>14):industrial?warm:brick?clad:
    style==='city'?(s%2?choose(stone,s>>>21):frame):choose(zinc,s>>>16)
  const pitchWidth=hotel?3.19:compact?3.47:tall?3.739:brick?3.064:4.303
  const step=pitchWidth*(.928+((s>>>17)%8)*.018)
  const curve=path.length>=12?swept(path,m.s):null
  p.suite={curve,root:r[3]*.1,style,hotel,wall,warm,metal:frame,rail,rails,accent,clad,surround,deep,
    tall,industrial,brick,courtyard,step,hand,compact,framed:style==='frame',
    podium:top.length>0&&r[3]<h*6.4&&h>13.6?r[3]*.1:0}
  roomGrid(m,p.suite,area,span*.1,h)
  p.body=p.suite.surround
  p.trim=p.suite.metal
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
  if(s.system==='panel'&&w>1.295&&dy>2.026){
    const count=Math.max(1,Math.round(w/2.827))
    const pitch=w/count
    const inset=(pitch-Math.min(2.052,pitch*.715))*.5
    let x=a
    for(let i=0;i<count;i++){
      const l=a+i*pitch+inset,r=a+(i+1)*pitch-inset
      add(x,l,'post',s.wall)
      add(l,r,'window',s.wall,-.079,1,i)
      x=r
    }
    add(x,b,'post',s.wall)
    return {parts,base,dy,seed,rows,zone:s.wall}
  }
  if(s.system==='ribbon'&&dy>2.026){
    // Recess the gallery into the broadest diagonal returns. The
    // thin corners receive a full strip of glazing instead of a gap.
    const inset=Math.min(.135,w*.116)
    add(a,a+inset,'post',s.metal)
    if(w>3.02&&w<5.79&&Math.abs(e.nx*e.nz)>.43)
      add(a+inset,b-inset,'balcony',s.metal,-.862)
    else add(a+inset,b-inset,'ribbon',s.deep,-.021,Math.max(1,Math.round(w/1.384)))
    add(b-inset,b,'post',s.metal)
    return {parts,base,dy,seed,rows,zone:s.wall}
  }
  if(s.system==='blades'&&w>1.583&&dy>2.19){
    // The structural bays stay aligned through every level. Service
    // bays between larger openings take the darker cladding.
    const thick=w<3?.233:w<6?.246:s.strong?.362:.295
    const count=Math.max(1,Math.round((w-thick)/(s.strong?3.607:3.319)))
    const pitch=w/count
    const principal=w>s.span*.77
    const gate=principal||w>4.22&&w<s.span*.44
    const pairs=count>4&&s.layout===2
    const core=pairs?Math.floor(count*.331):Math.floor(count*.5)
    let x=a
    for(let i=0;i<count;i++){
      const l=a+i*pitch+thick*.5,r=a+(i+1)*pitch-thick*.5
      const rim=i===0||i===count-1
      const vertical=principal&&s.layout===1&&i===core&&!rim
      const full=principal?i===core||pairs&&i===count-core-1:count===1||i===0
      const loggia=gate&&full&&r-l>2.367
      const warm=!s.strong&&(vertical||s.layout===1&&e.nx>0&&w<s.span*.375)
      const coat=warm?s.clad:s.wall
      add(x,l,'post',i===0?s.wall:coat,i===0?0:i===core?.219:.124)
      if(loggia)add(l,r,'balcony',s.metal,-Math.min(1.16,l-a+.482,b-r+.482),1,i)
      else add(l,r,'window',coat,-.06,1,i)
      x=r
    }
    add(x,b,'post',s.wall)
    return {parts,base,dy,seed,rows,zone:s.wall}
  }
  if(s.curve?.has(arcKey(e.cx,e.cz))&&dy>2.282&&height-start>2.33&&height<=s.root+.07){
    const thickness=Math.min(.115,w*.073)
    add(a,a+thickness,'post',s.wall)
    add(a+thickness,b-thickness,'sweep',s.metal,-.037,w>4.083?2:1)
    add(b-thickness,b,'post',s.wall)
    return {parts,base,dy,seed,rows,zone:s.wall}
  }
  if(shoulder||end){
    add(a,b,w>3.36?'service':'wall',w>3.36?s.metal:zone)
    return {parts,base,dy,seed,rows,zone}
  }
  const skinny=w<4.6
  const ashlar=s.style==='masonry'||s.style==='slab'
  const side=skinny?.122:s.framed?.438:s.courtyard?.303:s.industrial?.277:s.brick?.215:.212
  const count=clamp(Math.round((w-side*2)/s.step),1,120)
  const pitch=(w-side*2)/count
  const startBay=a+side
  const stack=e.nz<.35||w>=11.9||count<=2&&f%3===0
  const core=count>=6&&!s.hotel&&!s.framed&&!base&&(s.industrial||s.courtyard||f%2)?
    clamp(Math.floor(count*(.315+.147*(f%3))),2,count-2):-1
  const open=!(base&&s.tall)&&!s.hotel&&!skinny
  const sequence=s.framed?[1,2,2,0,1,1,2,1]:s.courtyard?[2,2,0,1,2,0]:s.industrial?[1,2,2,1,0,1]:
    s.brick?[2,1,0,1]:s.compact?[1,2,0,1]:ashlar?[2,1,0,2]:[1,0,2,1,2]
  const displacement=f%sequence.length
  const joint=skinny?0:s.framed?.346:s.industrial?.207:s.courtyard?.219:ashlar?.194:.144
  let prior=a
  for(let i=0;i<count;i++){
    const first=i===0,last=i===count-1
    const l=first?startBay:startBay+i*pitch+joint*.5
    const r=last?b-side:startBay+(i+1)*pitch-joint*.5
    const slot=sequence[(i+(s.framed?0:displacement))%sequence.length]
    const wide=r-l>2.35
    const loggia=open&&wide&&i!==core&&(
      slot===2&&(stack||count<5||e.nz<.79||s.framed)||
      (s.industrial&&count===2||count===1&&stack)&&slot===1)
    const standard=s.courtyard||s.compact||s.framed?1.179:s.industrial?1.291:.981
    const setback=loggia?-Math.min(standard,l-a+.438,b-r+.438):-.053
    const trim=s.brick?s.clad:s.courtyard?s.wall:base?zone:s.industrial?s.clad:s.surround
    // Projected concrete blades can span two or three adjacent flats.
    // The narrower mullions between sliders are anodised aluminium.
    const portal=s.framed&&!first&&i%4===3
    const post=s.framed?(first||portal||i%2?s.wall:s.clad):trim
    add(prior,l,'post',post,first?0:portal?.251:s.courtyard?.192:s.industrial?.233:.096)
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
      const bedroom=sidewall||!office&&!s.framed&&(!s.industrial||slot!==1)
      const colour=base||s.framed?s.metal:s.brick?s.clad:s.industrial?even?s.clad:s.wall:
        s.courtyard?dark?s.clad:s.wall:s.hotel?even?s.clad:s.wall:
        s.compact?slot===0&&even?s.clad:s.wall:dark?s.clad:s.wall
      const type=sidewall?'blade':stair?'service':bedroom?'window':'picture'
      add(l,r,type,colour,type==='blade'?.018:setback,r-l>5.43?2:1,i)
    }
    prior=r
  }
  add(prior,b,'post',zone)
  return {parts,base,dy,seed,rows,zone}
}
