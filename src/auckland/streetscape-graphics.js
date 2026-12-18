import {roadType} from './highway-type.js'

// Enamel and retroreflective faces use the block's lettering atlas. The
// posts and folded aluminium backs are ordinary shadow-casting geometry.
// Draw in 600-unit coordinates so line weights survive different atlas LODs.
const red='#cf1626',black='#121619',white='#fffdf5',blue='#0758a1'
const green='#086345',amber='#ffb624',yellow='#ffd02b',lime='#e0f42c'

function polygon(g,col,points){
  g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  g.closePath()
  g.fillStyle=col
  g.fill()
}
function box(g,col,x,y,w,h,r=0){
  g.fillStyle=col
  if(!r)g.fillRect(x,y,w,h)
  else{
    g.beginPath()
    g.roundRect(x,y,w,h,r)
    g.fill()
  }
}
function disk(g,col,x,y,r){
  g.beginPath()
  g.arc(x,y,r,0,Math.PI*2)
  g.fillStyle=col
  g.fill()
}
function stroke(g,col,r,points){
  g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  g.lineWidth=r
  g.strokeStyle=col
  g.stroke()
}
function text(g,col,msg,x,y,size,width,weight=700){
  g.font=weight+' '+size+'px Arial,sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=col
  g.fillText(msg,x,y+.048*size,width)
}
function panel(g,col,h,bg=white,width=18){
  box(g,col,0,0,600,h,36)
  box(g,bg,width,width,600-width*2,h-width*2,32-width*.5)
}
function ring(g){
  disk(g,red,300,300,299)
  disk(g,white,300,300,238)
}
function direction(g,col,x,y,a,r){
  g.save()
  g.translate(x,y)
  g.rotate(a)
  g.scale(r,r)
  polygon(g,col,[[-.51,-.106],[.039,-.106],[.039,-.328],[.51,0],[.039,.328],[.039,.106],[-.51,.106]])
  g.restore()
}
function rotary(g,x,y,r){
  g.save()
  g.translate(x,y)
  g.scale(r,r)
  g.lineWidth=.26
  g.strokeStyle=black
  for(let j=0;j<3;j++){
    g.beginPath()
    g.arc(0,0,.78,-1.51,-.321)
    g.stroke()
    polygon(g,black,[[.419,-.296],[1.064,-.517],[.909,.185]])
    g.rotate(Math.PI*2/3)
  }
  g.restore()
}
function bus(g,x,y,r,col){
  g.save()
  g.translate(x,y)
  g.scale(r,r)
  box(g,col,-180,-86,360,145,19)
  const bg=col===white?'#103c5f':white
  for(let i=-2;i<3;i++)box(g,bg,i*68-27,-68,54,58,4)
  for(const a of [-108,108]){
    disk(g,bg,a,56,38)
    disk(g,col,a,56,30)
  }
  g.restore()
}
function person(g,x,y,r){
  g.save()
  g.translate(x,y)
  g.scale(r,r)
  g.lineJoin=g.lineCap='round'
  disk(g,black,-8,-136,32)
  stroke(g,black,57,[[0,-65],[31,31]])
  stroke(g,black,35,[[-95,5],[-55,-41],[0,-71],[77,-18],[83,30]])
  stroke(g,black,44,[[-65,137],[0,71],[26,28],[65,70],[99,145]])
  g.restore()
}
function noParking(g,x,y,r,stop){
  disk(g,red,x,y,r)
  disk(g,stop?blue:white,x,y,r*.825)
  if(stop)stroke(g,red,r*.192,[[x-r*.65,y+r*.65],[x+r*.65,y-r*.65]])
  else text(g,black,'P',x,y,r*1.7,r*1.19)
  stroke(g,red,r*.192,[[x-r*.65,y-r*.65],[x+r*.65,y+r*.65]])
}
function vehicleLimit(g,msg){
  ring(g)
  if(msg==='end'){
    g.save()
    g.translate(300,300)
    g.rotate(Math.PI*.25)
    disk(g,white,0,0,300)
    box(g,black,-60,-292,120,584)
    g.restore()
  }else roadType(g,black,msg,300,300,200,422,'C')
}

function curveArrow(g,code,bend){
  g.translate(300,300)
  g.scale(bend,1)
  g.strokeStyle=black
  g.lineWidth=49
  g.lineJoin='round'
  let x=53,y=-76,angle=0
  g.beginPath()
  if(code==='16'){
    g.moveTo(-66,142)
    g.lineTo(-66,y)
    g.lineTo(x,y)
  }else if(code==='17'){
    x=45;y=-78;angle=-Math.PI*.25
    g.moveTo(-55,147)
    g.lineTo(-55,78)
    g.bezierCurveTo(-55,16,-19,-14,x,y)
  }else if(code==='18'){
    g.moveTo(-79,126)
    g.lineTo(-79,55)
    g.bezierCurveTo(-79,-16,-31,y,x,y)
  }else if(code==='19'){
    x=96;y=14;angle=Math.PI*.5
    g.moveTo(-83,115)
    g.lineTo(-83,-21)
    g.bezierCurveTo(-83,-151,96,-151,x,-21)
    g.lineTo(x,y)
  }else{
    x=code==='23'?-11:53;y=-91;angle=-Math.PI*.5
    g.moveTo(-53,141)
    if(code==='23'){
      g.bezierCurveTo(-53,95,56,82,56,34)
      g.bezierCurveTo(56,-3,-41,-19,-41,-52)
      g.quadraticCurveTo(-41,-76,x,y)
    }else if(code==='21'||code==='22'){
      g.lineTo(-53,66)
      g.bezierCurveTo(-53,15,53,4,53,-42)
      g.lineTo(x,y)
    }else g.bezierCurveTo(-53,20,53,21,x,y)
  }
  g.stroke()
  g.translate(x,y)
  g.rotate(angle)
  polygon(g,black,[[-5,-59],[90,0],[-5,59]])
}

function warning(g,code,note){
  const bright=['29','30','31'].includes(code)
  const diamond=(r,col)=>polygon(g,col,[[300,300-r],[300+r,300],[300,300+r],[300-r,300]])
  const base=bright?lime:yellow
  diamond(299,base)
  diamond(291,black)
  diamond(271,base)
  const bend=/\b(LH|LEFT|LHS)\b/i.test(note)?-1:1
  if(code==='39'){
    g.beginPath()
    g.moveTo(96,358)
    g.lineTo(121,358)
    g.bezierCurveTo(169,355,172,253,299,253)
    g.bezierCurveTo(427,253,432,355,479,358)
    g.lineTo(504,358)
    g.lineTo(504,380)
    g.lineTo(96,380)
    g.fillStyle=black
    g.fill()
  }else if(code==='30'||code==='29'){
    person(g,284,289,.927)
    if(code==='30')for(let i=0;i<5;i++)box(g,black,172+53*i,447,42,26)
  }else if(code==='31'){
    person(g,220,280,.812)
    person(g,363,313,.622)
    stroke(g,black,16,[[255,252],[327,295]])
  }else if(code==='8')rotary(g,300,300,141)
  else if(code==='3'){
    box(g,black,226,123,148,354,34)
    for(const [y,col] of [[193,red],[301,amber],[409,green]])disk(g,col,300,y,44)
  }else if(code==='1'||code==='2'){
    if(code==='1')box(g,red,202,207,196,196,58)
    else{
      polygon(g,red,[[144,166],[456,166],[300,424]])
      polygon(g,white,[[190,191],[410,191],[300,372]])
    }
  }else if(code==='43'||code==='44'){
    for(const side of [-1,1]){
      const offset=code==='44'||side===bend?50:0
      stroke(g,black,38,[[300+side*89,416],[300+side*89,332],
        [300+side*(89-offset),252],[300+side*(89-offset),173]])
    }
  }else if(code==='5'){
    for(const side of [-1,1]){
      stroke(g,black,37,[[300+side*32,431],[300+side*32,336],[300+side*120,244]])
      direction(g,black,300+side*110,254,side===-1?-2.32:-.82,183)
    }
  }else curveArrow(g,code,bend)
}

function parking(g,h,msg,detail){
  panel(g,blue,h)
  const {time,paid,loading,disabled,days,arrow}=detail
  const extra=time||paid||loading||days
  const y=extra?h*.26:h*.36
  if(disabled){
    box(g,blue,10,9,580,h*.63)
    text(g,white,'P',159,y,287,190)
    disk(g,white,397,y-100,29)
    stroke(g,white,24,[[394,y-45],[406,y+8],[467,y+7],[496,y+79],[523,y+71]])
    g.beginPath()
    g.arc(390,y+57,68,.1,4.49)
    g.stroke()
  }else{
    box(g,blue,7,7,586,extra?h*.455:h*.658,21)
    text(g,white,'P'+msg,300,y,Math.min(h*.455,341),499)
  }
  if(loading)text(g,blue,'LOADING ZONE',300,h*.56,105,499)
  else if(paid)text(g,blue,'PAY BY PLATE',300,h*.558,95,493)
  if(time)text(g,blue,time,300,h*(paid||loading?.668:disabled?.705:.587),102,508)
  if(days)text(g,blue,days,300,h*(paid||loading||disabled?.771:.709),86,460)
  if(arrow)direction(g,blue,300,h*.875,arrow>0?0:Math.PI,333)
  else for(const a of [-1,1])direction(g,blue,300+a*116,h*.874,a>0?0:Math.PI,264)
}

// AT Metro flags place the served routes on a navy panel under a
// yellow rail. The roster and destinations come from GTFS. The small
// map is schematic, with no invented departure times.
const navy='#16273b'
function routeList(extra){
  return extra.routes?extra.routes.split(' '):[]
}
// The narrow two-sided flag uses the 300 × 600 mm ST-1260 format in
// AT's Signage and Wayfinding Design Code v2, p.135. Use it only where
// the older projecting flag would conflict with a wall or through route.
function narrowFlag(g,H,ref,extra){
  box(g,yellow,0,0,600,H,45)
  box(g,navy,59,53,134,116,21)
  box(g,yellow,76,76,100,48,10)
  for(const x of [82,167]){
    disk(g,yellow,x,147,8)
    box(g,navy,x-9,162,18,21,6)
  }
  if(extra.bay)text(g,navy,extra.bay,481,114,168,127)
  box(g,navy,21,211,558,384)
  text(g,white,extra.street||'Bus Stop',300,284,67,531)
  text(g,white,extra.name,300,376,63,534,500)
  stroke(g,'#a2a8aa',2,[[42,453],[558,453]])
  text(g,white,'Tūnga',103,496,41,118,500)
  text(g,white,'Stop',94,546,39,109,500)
  text(g,white,ref,432,523,97,221)
  box(g,white,21,594,558,H-615,8)
  text(g,navy,'Ara     Route',130,636,34,186,500)
  text(g,navy,'ki     towards',390,636,34,242,500)
  const routes=routeList(extra),targets=(extra.target||'').split('|')
  const pitch=(H-696)/Math.max(5,routes.length)
  if(routes.length===0)text(g,navy,extra.school?'School Bus':extra.routes===''?'Drop off only':'Bus Stop',300,H*.749,63,485)
  for(const [i,label] of routes.entries()){
    const v=672+i*pitch
    stroke(g,navy,2,[[38,v],[562,v]])
    text(g,navy,label,128,v+pitch*.493,pitch*.798,169)
    text(g,navy,targets[i]||'',392,v+pitch*.508,pitch*.559,306)
  }
}
function busFlag(g,H,ref,extra){
  if(extra.slim)return narrowFlag(g,H,ref,extra)
  const routes=routeList(extra)
  box(g,navy,0,0,600,H)
  box(g,yellow,0,H*.025,600,H*.048)
  disk(g,yellow,51,H*.132,21)
  bus(g,51,H*.132,.076,navy)
  text(g,white,extra.street||extra.name||'Bus Stop',322,H*.128,H*.052,479,600)
  text(g,white,extra.name||'',307,H*.193,H*.038,505,450)
  stroke(g,'#81909d',2,[[26,H*.231],[574,H*.231]])
  const destinations=[...new Set((extra.target||'').split('|').filter(Boolean))]
  const target=destinations.join(' · ')||(extra.routes===''?'Drop off only':'Bus Stop')
  text(g,white,target,300,H*.285,H*.044,537,550)
  if(extra.school){
    bus(g,300,H*.481,.786,white)
    text(g,white,'School Bus',300,H*.671,H*.098,501)
  }
  const count=routes.length
  const columns=count<=4?2:count<=9?3:4
  const rows=Math.max(1,Math.ceil(count/columns))
  const w=Math.min(columns===2?183:148,541/columns)
  const h=Math.min(H*.146,H*.438/rows)
  for(let i=0;i<count;i++){
    const x=26+(i%columns)*w,y=H*.349+Math.floor(i/columns)*h
    box(g,white,x,y,w-8,h-8,6)
    box(g,/^\d\d[A-Z]?$/.test(routes[i])?'#c65343':'#258bb6',x,y,9,h-8,2)
    text(g,navy,routes[i],x+w*.509,y+h*.438,h*.769,w-24)
  }
  text(g,'#dfedf3','Stop',65,H*.859,H*.032,81,500)
  text(g,white,ref,187,H*.852,H*.087,164)
  text(g,white,'Metro',88,H*.952,H*.054,125)
  text(g,white,'Signal',522,H*.884,H*.04,108)
  text(g,white,'driver',522,H*.932,H*.04,108)
  disk(g,white,421,H*.851,11)
  stroke(g,white,13,[[381,H*.849],[410,H*.894],[440,H*.894],[440,H*.944]])
  box(g,white,407,H*.886,25,H*.072)
}

function stopDisplay(g,H,ref,extra,strip){
  const routes=routeList(extra),destinations=(extra.target||'').split('|')
  box(g,'#f0eee5',0,0,600,H)
  box(g,navy,0,0,600,H*.127)
  box(g,yellow,0,H*.126,600,H*.009)
  text(g,white,extra.name||'Bus Stop',303,H*.035,H*.043,547)
  text(g,white,'Stop '+ref,303,H*.087,H*.054,507)
  let y=H*.148
  const pitch=H*Math.min(.064,.476/Math.max(1,routes.length))
  for(let i=0;i<routes.length;i++){
    box(g,i%2?'#e6e8e6':'#faf9f4',26,y,548,pitch)
    box(g,i%2?'#195388':'#087295',26,y,123,pitch-3,5)
    text(g,white,routes[i],88,y+pitch*.457,pitch*.71,103)
    text(g,navy,destinations[i]||'',366,y+pitch*.473,pitch*.569,387)
    y+=pitch
  }
  if(!routes.length){
    text(g,navy,extra.school?'School Bus':extra.routes===''?'Drop off only':'Bus Stop',300,y+36,53,525)
    y+=78
  }
  y+=H*.027
  if(strip){
    const {route,target,names}=strip
    const h=Math.min(H*.087,(H*.914-y)/(names.length+1))
    box(g,navy,26,y,548,h*.875)
    text(g,white,route+'   '+target,300,y+h*.448,h*.558,512)
    y+=h*1.41
    stroke(g,blue,11,[[69,y],[69,y+(names.length-.42)*h]])
    for(let i=0;i<names.length;i++){
      const a=y+h*i
      disk(g,blue,69,a,17)
      disk(g,i?white:yellow,69,a,11)
      text(g,navy,names[i],336,a,h*.44,438,i===0?700:500)
    }
    polygon(g,blue,[[50,y+h*(names.length-.49)],[88,y+h*(names.length-.49)],[69,y+h*(names.length-.21)]])
  }else{
    bus(g,300,H*.734,.917,navy)
    text(g,navy,extra.street||extra.name||'Bus Stop',300,H*.861,H*.052,532)
  }
  text(g,navy,'AT.govt.nz',305,H*.963,H*.036,411)
}

export function trafficFace(g,face,w,h){
  const H=600*h/w
  g.scale(w/600,h/H)
  const {type,msg='',extra=''}=face
  switch(type){
    case 'house':
      if(extra==='dark'||extra==='light'){
        text(g,extra==='dark'?black:white,msg,300,H*.509,H*.966,561,700)
        break
      }
      box(g,extra?black:white,0,0,600,H,24)
      text(g,extra?white:black,msg,300,H*.509,H*.918,524,700)
      break
    case 'blade':{
      box(g,extra?'#0f508c':green,0,0,600,H)
      if(extra){
        box(g,white,3,3,594,H-6,3)
        box(g,'#0f508c',5,5,590,H-10,2)
      }
      // On Auckland's commemorative G-SNBP blades, the inventory's
      // "POPPY SIGN" is a pictorial mark, not part of the street name.
      const pad=face.poppy?H*.86:0
      if(face.poppy){
        const x=H*.518,y=H*.5
        disk(g,white,x,y,H*.369)
        for(let i=0;i<4;i++){
          const a=i*Math.PI*.5+.436
          disk(g,'#e02328',x+H*.138*Math.cos(a),y+H*.138*Math.sin(a),H*.187)
        }
        disk(g,black,x,y,H*.104)
      }
      text(g,white,extra?msg.toUpperCase():msg,300+pad*.5,H*.514,H*(extra?.709:.775),600-H*.67-pad,650)
      break
    }
    case 'stop':{
      const oct=(r,c)=>polygon(g,c,Array.from({length:8},(_,i)=>[
        300+r*Math.cos((i+.5)*Math.PI*.25),300+r*Math.sin((i+.5)*Math.PI*.25)]))
      oct(324,white)
      oct(304,red)
      text(g,white,'STOP',300,308,221,514)
      break
    }
    case 'give':
    case 'rotary':
      polygon(g,red,[[0,0],[600,0],[300,H]])
      polygon(g,white,[[81,47],[519,47],[300,H-93]])
      if(type==='rotary')rotary(g,300,H*.335,99)
      else{
        text(g,red,'GIVE',300,H*.216,111,263)
        text(g,red,'WAY',300,H*.398,111,203)
      }
      break
    case 'speed':vehicleLimit(g,msg);break
    case 'left':
    case 'right':{
      // R3-13, R3-13.1 and R3-13.2. The 400 mm disc has a 15 mm
      // rim and 50 mm shaft. The twin and rural discs share a ratio.
      disk(g,white,300,300,300)
      disk(g,blue,300,300,extra==='urban'?277.5:280)
      g.save()
      g.translate(300,300)
      g.rotate((type==='left'?.75:.25)*Math.PI)
      const r=extra==='urban'?37.5:40
      polygon(g,white,[[-240,-r],[19,-r],[19,-136],[240,0],[19,136],[19,r],[-240,r]])
      g.restore()
      break
    }
    case 'entry':
      disk(g,red,300,300,300)
      box(g,white,75,239,450,122)
      break
    case 'ban':{
      ring(g)
      const s=msg==='left'?-1:1
      stroke(g,black,48,[[300-58*s,448],[300-58*s,231],[300+58*s,231]])
      direction(g,black,300+64*s,231,s<0?Math.PI:0,196)
      stroke(g,red,49,[[111,489],[489,111]])
      break
    }
    case 'warn':warning(g,msg,extra);break
    case 'chevron':{
      const n=Number(msg)||1
      box(g,black,0,0,600,H)
      const d=600/n
      for(let i=0;i<n;i++){
        const right=extra==='split'?i>=n*.5:extra
        const x=(i+.5)*d,t=d*(right?1:-1)
        polygon(g,yellow,[[x-t*.421,0],[x-t*.051,0],[x+t*.421,H*.5],
          [x-t*.051,H],[x-t*.421,H],[x+t*.061,H*.5]])
      }
      break
    }
    case 'advice':
      panel(g,black,H,yellow)
      text(g,black,msg,300,H*.505,H*.977,510)
      break
    case 'beacon':disk(g,'#ff6519',300,300,300);break
    case 'edge':{
      box(g,white,0,0,600,H)
      box(g,'#c73023',0,H/6,600,H/6)
      if(extra){
        for(const d of [10,310])box(g,yellow,167,H*d/900,266,H*130/900)
      }else box(g,'#fafdfb',167,H/90,266,H*430/900)
      break
    }
    case 'bridge':{
      box(g,black,0,0,600,H)
      const a=extra?600:0,c=600-a
      for(let t=0;t<3;t++){
        const y=t*H/3
        polygon(g,extra?yellow:white,[[a,y],[c,y+H/6],[c,y+H/3],[a,y+H/6]])
      }
      break
    }
    case 'hazard':
      box(g,black,0,0,600,H)
      for(const t of [.25,.75])disk(g,white,300,H*t,200)
      break
    case 'priority':
      panel(g,extra?black:red,H,white,extra?10:16)
      if(extra){
        text(g,black,'BUS',300,103,136,392,500)
        text(g,black,'LANE',300,256,136,466,500)
        box(g,black,0,357,600,9)
        bus(g,300,452,.876,black)
        for(const y of [625,792])for(const x of [217,383]){
          disk(g,black,x,y,52)
          disk(g,white,x,y,39)
        }
        polygon(g,black,[[175,576],[260,547],[350,568],[411,573],[392,613],
          [351,622],[316,649],[251,638],[227,594]])
        stroke(g,black,13,[[217,792],[264,725],[337,725],[292,792],[217,792]])
        stroke(g,black,13,[[383,792],[331,704],[361,703]])
        stroke(g,black,13,[[292,792],[255,706],[226,706]])
      }else{
        bus(g,300,H*.325,1.223,black)
        text(g,black,'LANE',300,H*.741,H*.192,489,600)
      }
      break
    case 'schedule':
      panel(g,extra?black:red,H,white,extra?10:16)
      text(g,black,msg,300,H*.311,H*.375,518,600)
      text(g,black,'MON – FRI',300,H*.733,H*.322,495,600)
      break
    case 'lane':
      panel(g,red,H,white,16)
      if(msg==='Bus')bus(g,300,H*.291,1.021,black)
      else if(msg==='Cycle'){
        for(const x of [213,387]){
          disk(g,black,x,211,61)
          disk(g,white,x,211,48)
        }
        stroke(g,black,15,[[213,211],[256,146],[346,146],[305,211],[213,211]])
        stroke(g,black,15,[[387,211],[332,117],[366,116]])
        stroke(g,black,15,[[305,211],[244,121],[222,121]])
      }else text(g,black,msg,300,H*.272,H*.42,458)
      text(g,black,'LANE',300,H*.707,H*.371,497)
      break
    case 'bus':
      panel(g,red,H)
      noParking(g,300,H*.215,H*.129,false)
      bus(g,300,H*(extra?.447:.523),1.11,red)
      text(g,red,'Bus Stop',300,H*(extra?.677:.793),132,482)
      if(extra)direction(g,red,300,H*.867,extra<0?Math.PI:0,398)
      break
    case 'clear':
      panel(g,red,H)
      noParking(g,300,H*.265,Math.min(204,H*.223),true)
      if(msg)text(g,red,msg,300,H*.549,85,491)
      if(extra.time)text(g,red,extra.time,300,H*.666,96,492)
      if(extra.days)text(g,red,extra.days,300,H*.761,83,469)
      if(extra.arrow)direction(g,red,300,H*.887,extra.arrow>0?0:Math.PI,314)
      else for(const a of [-1,1])direction(g,red,300+a*111,H*.887,a>0?0:Math.PI,265)
      break
    case 'park':parking(g,H,msg,extra);break
    case 'info':
      panel(g,green,H,white,16)
      text(g,green,msg,300,H*.514,H*.884,530)
      break
    case 'noexit':
      panel(g,black,H)
      text(g,black,'NO EXIT',300,H*.514,H*.812,515)
      break
    case 'flag':busFlag(g,H,msg,extra);break
    case 'timetable':stopDisplay(g,H,msg,extra,face.strip);break
    case 'bay':
      disk(g,yellow,300,300,299)
      text(g,navy,msg,300,300,467,448)
      break
  }
}
