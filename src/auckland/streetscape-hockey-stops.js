// National Hockey Centre. Preserve each source path and any openings.
// Only re-register the transverse end planes and their joined corners.
// Original and fitted points are in the -4_-11 decimetre frame.
// See scripts/auckland/hockey-stops.md.
import {fenceRecord} from './streetscape-fence-record.js'
import {groundAt} from './streetscape-height.js'

const pitches=[
  [999818139,7,[
    [[11540,9142,11563,9228,12182,9132,12144,8874,12156,8860,12150,8822,12133,8816,
      12072,8426,12082,8410,12078,8371,12061,8361,12020,8114,11400,8211,11408,8386],
      [[1,11564,9232,12183,9139],[11,12021,8118,11400,8211,true]]],
  ]],
  [999818138,7,[
    [[11150,8292,11116,8068,10495,8167,10530,8410,10523,8418,10531,8467,10540,8476,10548,8518],
      [[1,11118,8079,10496,8173]]],
    [[11270,9072,10646,9168,10616,8970,10603,8960,10596,8923,10608,8908,10592,8819],
      [[0,11261,9084,10647,9177]]],
  ]],
  [999818137,6,[
    [[11170,7782,11767,7693,11620,6710,11014,6805,11048,7017,11038,7033,11048,7074,11059,7080,11070,7143],
      [[0,11170,7782,11767,7693],[2,11621,6717,11015,6810]]],
    [[11116,7444,11126,7503,11114,7517,11123,7567,11132,7578,11170,7782],[]],
  ]],
  [999818136,6,[
    [[10366,7256,10359,7210,10344,7200,10340,7158,10346,7144,10311,6910,10914,6818,11064,7801,10464,7894,10408,7556],
      [[5,10312,6917,10915,6825],[7,11064,7801,10464,7894]]],
  ]],
]

export function hockeyRuns(sheet){
  if(sheet.j!==-11||sheet.i!==-4&&sheet.i!==-3)return
  const shift=(sheet.i+4)*12000,plans=new Map()
  // Retain the two southern training ends at their original path
  // offsets. Moving all the way to the laser plane would consume the
  // apron walks on 1228324230 and 1228324231.
  for(const [way,height,rows] of pitches){
    const matches=rows.map(([old])=>sheet.l.find(([k,h,spec,path])=>
      k===4&&!h&&!spec&&path.length===old.length&&
      old.every((v,i)=>path[i]===v-(i%2?0:shift))&&!fenceRecord(k,path,sheet.x,sheet.z)))
    if(matches.some(m=>!m))continue
    for(let i=0;i<rows.length;i++){
      const source=matches[i][3],path=source.slice(),ends=new Map()
      for(const [index,x,z,a,c,board] of rows[i][1]){
        const j=index*2
        path[j]=x-shift;path[j+1]=z
        path[j+2]=a-shift;path[j+3]=c
        ends.set(j+2,{way,height,board})
      }
      plans.set(source,{path,ends})
    }
  }
  return plans
}

const metal=0xabb0b4,mesh=0x59605f,net=0x383c41
// The subdivision centres used for tile ownership needn't coincide
// with post centres. Continue one spacing across each complete end.
export function hockeyStop(b,e,a,c,line,start,half){
  const {height,board}=line.stop
  const l=c-a
  if(l<.1)return
  const foot=t=>groundAt(b,e.x+t*e.tx,e.z+t*e.tz)+.132
  const count=Math.round(line.length/2.41),step=line.length/count
  const id=b.level===2?'far':'metal'
  const y=foot(a),z=foot(c)
  function post(t){
    const base=foot(t)-.2,cap=y+(z-y)*(t-a)/l+height+.05
    if(!b.level)b.pipe([t,base,0],[t,cap,0],.064,metal,id,.055,7)
    else b.box(t,(cap+base)*.5,0,.108,cap-base,.108,metal,id)
  }
  const left=a> -half+.0001,right=c<half-.0001
  if(left)post(a)
  for(let i=Math.max(0,Math.ceil((a+start-.0001)/step));i<=count;i++){
    const t=step*i-start
    if(t>c+.0001||i<count&&t>=half-.0001)break
    if(left&&t-a<.13||right&&c-t<.13)continue
    post(t)
  }
  if(right)post(c)
  b.line(a,y+4,0,c,z+4,0,.043,.043,metal,id)
  if(b.level<2){
    b.line(a,y+height,0,c,z+height,0,.017,.017,metal,id)
    b.line(a,y+.055,0,c,z+.055,0,.056,.065,metal,id)
    const x=a+start,d=c+start
    b.face('twine',mesh,[a,y+.075,0],[c,z+.075,0],[c,z+4,0],[a,y+4,0],
      [x,32,d,32,d,35.925,x,35.925])
    // The upper net hangs from a cable and has no intermediate rails.
    b.face('twine',net,[a,y+4,0],[c,z+4,0],[c,z+height,0],[a,y+height,0],
      [x*2,16,d*2,16,d*2,16+(height-4)*2,x*2,16+(height-4)*2])
  }
  if(board){
    const lo=Math.max(a,line.length*.5-start-8.5),hi=Math.min(c,line.length*.5-start+8.5)
    if(hi-lo>.05)for(let i=0;i<4;i++){
      const h=.18+.212*i
      b.line(lo,foot(lo)+h,-.091,hi,foot(hi)+h,-.091,.155,.047,0x80766b,id)
    }
  }
  b.hit((a+c)*.5,0,l,.132)
}
