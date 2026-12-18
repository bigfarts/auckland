import {stops,diagrams} from './station-diagrams.js'
import {franklinFace} from './station-franklin-signs.js'

const navy='#152239',paper='#f4f5ef',yellow='#ffd42a',blue='#12609f'
export const lineColours={'E-W':['#97c93d',navy],'S-C':['#d52923',paper],
  'O-W':['#00aeef',navy],HUIA:['#111315',paper]}
function fill(c,col,x,y,w,h){
  c.fillStyle=col;c.fillRect(x,y,w,h)
}
function dot(c,col,x,y,r){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function ink(c,text,x,y,size,span,col=paper,align='left',weight=600){
  c.fillStyle=col
  c.font=weight+' '+size+'px Arial, sans-serif'
  c.textAlign=align;c.textBaseline='middle'
  c.fillText(text,x,y+size*.027,span)
}
function route(c,title,no){
  fill(c,paper,0,0,320,890)
  const record=diagrams[title+' '+no]
  const line=record?.[0]
  const [col,fg]=lineColours[line]||[navy,paper]
  ink(c,no,18,58,106,82,navy)
  ink(c,'Pūhara',108,38,21,145,navy)
  ink(c,'Platform',108,66,24,144,navy)
  fill(c,col,18,125,284,61)
  ink(c,title,32,155,26,261,fg)
  if(record){
    const next=record[1].map(i=>stops[i])
    const dy=Math.min(43,608/next.length)
    fill(c,col,38,185,8,23+(next.length-1)*dy)
    for(let i=0;i<next.length;i++){
      const y=207+i*dy,terminal=i===next.length-1
      dot(c,col,42,y,terminal?10:8)
      dot(c,paper,42,y,terminal?6:4.3)
      ink(c,next[i],69,y,Math.min(20,dy*.72),229,navy,'left',terminal?710:460)
    }
    fill(c,col,18,827,79,39)
    ink(c,line,57,846,19,68,fg,'center')
    ink(c,next.at(-1),111,846,19,181,navy)
  }else{
    ink(c,'Train services',22,231,27,270,navy)
    ink(c,'Check departure screens',22,271,20,271,navy)
  }
}
function machine(c){
  fill(c,blue,0,0,420,695)
  fill(c,yellow,0,16,420,69)
  ink(c,'Tickets and AT HOP top ups',16,51,31,391,navy)
  ink(c,'Select a ticket or top up',28,116,20,360)
  fill(c,'#d8d9d8',24,147,372,253)
  fill(c,'#252829',41,159,265,215)
  fill(c,'#bcd6e6',53,172,241,189)
  fill(c,'#153769',55,173,238,32)
  ink(c,'Tickets',67,189,16,184)
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    fill(c,k?blue:'#2284b4',62+114*k,216+j*46,105,39)
    ink(c,['Adult','Child','Day pass','Top up','Group','Other'][j*2+k],113+114*k,236+j*46,15,91,paper,'center')
  }
  fill(c,'#292c34',319,168,59,108)
  fill(c,'#a9c6ce',325,176,46,14)
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)fill(c,'#757982',326+i*16,201+j*17,11,12)
  dot(c,'#292b2d',349,321,26)
  fill(c,'#d6d3be',342,307,12,33)
  fill(c,'#e4e3da',25,418,369,112)
  fill(c,yellow,38,431,207,22)
  fill(c,'#181918',42,467,199,33)
  ink(c,'Collect your ticket',45,443,16,182,navy)
  dot(c,'#242328',322,475,49)
  dot(c,'#42a1bb',322,475,41)
  ink(c,'HOP',322,478,29,74,paper,'center')
  ink(c,'AT HOP',27,584,51,197)
  ink(c,'Auckland Transport',30,633,21,263)
}
export function stationFace(c,data,w,h){
  const [kind,text,no=1]=typeof data==='string'?['name',data]:data
  if(kind==='franklin')return franklinFace(c,text,no,w,h)
  if(kind==='route'){
    c.scale(w/320,h/890);route(c,text,no);return
  }
  if(kind==='machine'){
    c.scale(w/420,h/695);machine(c);return
  }
  if(kind==='letters'){
    // An open face in the sign atlas. The darker, offset impressions
    // read as the sides of individually mounted channel letters.
    c.save()
    c.letterSpacing=.026*h+'px'
    const col=no===1?'#fcfbf7':no===2?'#b4b3b3':'#44474a'
    ink(c,text,w*.5,h*.512,h*.809,w*.974,col,'center',650)
    c.restore()
    return
  }
  if(kind==='help'){
    fill(c,'#ef4a10',0,0,w,h)
    for(let i=0;i<9;i++)ink(c,'EMERGENCY'[i],w*.5,(i+.64)*h/9.23,h*.09,w*.81,paper,'center')
    return
  }
  if(kind!=='badge')fill(c,navy,0,0,w,h)
  if(kind==='entry'||kind==='badge'){
    const x=h*.52,y=h*.501
    dot(c,yellow,x,y,h*.426)
    c.save()
    c.translate(x,y)
    c.scale(h,h)
    c.fillStyle=navy
    c.beginPath();c.roundRect(-.174,-.229,.348,.374,.065);c.fill()
    fill(c,yellow,-.133,-.168,.266,.168)
    for(const k of [-1,1]){
      dot(c,yellow,k*.089,.065,.029)
      c.beginPath();c.moveTo(.061*k,.124);c.lineTo(.157*k,.232)
      c.lineWidth=.035;c.strokeStyle=navy;c.stroke()
    }
    fill(c,navy,-.129,.176,.258,.036)
    c.restore()
    if(text)ink(c,text,h*1.142,h*.498,h*.527,w-h*1.253)
    return
  }
  if(kind==='heritage'){
    fill(c,'#e9e5d8',0,0,w,h)
    ink(c,text.toUpperCase(),w*.5,h*.503,h*.687,w*.934,'#15181d','center',560)
    return
  }
  if(kind==='name'){
    ink(c,text,w*.5,h*.487,h*.551,w*.924,paper,'center',670)
    return
  }
  if(kind==='number'){
    ink(c,no,w*.5,h*.49,h*.777,w*.85,paper,'center',530)
    return
  }
  if(kind==='exit'){
    const dir=no>0?'→':'←'
    fill(c,yellow,0,0,w,h)
    ink(c,dir,w*.133,h*.48,h*.88,w*.223,navy,'center')
    ink(c,'Putanga',w*.271,h*.292,h*.304,w*.682,navy)
    ink(c,text||'Exit',w*.271,h*.687,h*.389,w*.68,navy)
    return
  }
  if(kind==='danger'){
    fill(c,'#bc3223',0,0,w,h*.34)
    ink(c,'DANGER',w*.5,h*.173,h*.239,w*.93,paper,'center')
    ink(c,'No entry',w*.5,h*.532,h*.219,w*.91,paper,'center')
    ink(c,'Keep off tracks',w*.5,h*.81,h*.173,w*.9,paper,'center')
    return
  }
  if(kind==='helpHead'){
    fill(c,'#d94217',0,0,w,h)
    ink(c,'HELP',w*.5,h*.5,h*.62,w*.91,paper,'center')
    return
  }
  if(kind==='trim'){
    ink(c,'Metro',w*.069,h*.5,h*.642,w*.192,paper)
    dot(c,paper,w*.036,h*.5,h*.31)
    for(let i=0;i<3;i++){
      const x=w*.823+i*w*.063,y=h*.5
      dot(c,'#e7d7c2',x,y,h*.297)
      dot(c,navy,x,y,h*.192)
      c.beginPath();c.moveTo(x-h*.191,y-h*.198)
      c.lineTo(x+h*.186,y+h*.203);c.strokeStyle='#ea4841';c.lineWidth=h*.109;c.stroke()
    }
    return
  }
  ink(c,text,w*.5,h*.5,h*.423,w*.943,paper,'center')
}

// The block lettering atlas also contains ordinary retail signs. One
// otherwise unused byte identifies a permanently lit indoor sign face.
export function lightStationSigns(face,lights){
  if(!lights.includes(255)&&!lights.includes(254))return
  const prepare=face.onBeforeCompile
  face.customProgramCacheKey=()=> 'Station and retail signs'
  face.onBeforeCompile=function(s,r){
    prepare.call(this,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      if(signFlux>.998)outgoingLight=diffuseColor.rgb*vec3(.79,.819,.84)/max(sceneGrade,vec3(.012));
      #include <opaque_fragment>
      if(signFlux>.994)gl_FragColor.a=.625;
    `)
  }
}

export function paintStencils(c){
  // 1024 x 512 atlas. Borders inset for trilinear sampling.
  ink(c,'MIND THE GAP',512,127,128,977,'#ece8da','center',730)
  dot(c,paper,127,381,118)
  c.save();c.translate(126,381)
  c.strokeStyle=navy;c.lineCap='round';c.lineWidth=14
  dot(c,navy,-18,-74,15)
  c.beginPath();c.moveTo(-17,-47);c.lineTo(-11,6);c.lineTo(26,6);c.lineTo(48,48);c.lineTo(68,43)
  c.moveTo(-13,-28);c.lineTo(27,-28);c.stroke()
  c.beginPath();c.arc(-25,26,46,.235,4.115);c.stroke()
  c.restore()
  fill(c,'#388776',266,267,492,235)
  dot(c,paper,512,383,94)
  dot(c,'#388776',512,383,77)
  c.fillStyle=paper;c.beginPath()
  c.moveTo(512,316);c.lineTo(574,376);c.lineTo(538,376)
  c.lineTo(538,435);c.lineTo(486,435);c.lineTo(486,376);c.lineTo(450,376);c.fill()
  dot(c,'#e3b444',896,383,115)
  ink(c,'!',896,387,167,148,navy,'center',785)
}
