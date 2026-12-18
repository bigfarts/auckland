// The 2026 Franklin entrance and stair boards differ from the older
// platform signs. Draw at atlas resolution, using the same pictograms
// on the wall and the wide fare lane. Opening-day geometry and wording:
// https://www.nzrailphotos.co.nz/photos/permalink/11230
// https://www.nzrailphotos.co.nz/photos/permalink/11232
// https://www.nzrailphotos.co.nz/photos/permalink/11208
const navy='#17243f',paper='#f4f6f6',yellow='#ffd144',blue='#077fc3',lcd='#101820'
export function franklinFace(c,role,no,w,h){
  const scale=h/100,W=w/scale
  c.scale(scale,scale)
  const rect=(x,y,a,b,col,r=0)=>{
    c.fillStyle=col
    if(!r){c.fillRect(x,y,a,b);return}
    c.beginPath();c.roundRect(x,y,a,b,r);c.fill()
  }
  const label=(text,x,y,size,span,col=paper,weight=500,align='center')=>{
    c.font=weight+' '+size+'px Arial, sans-serif'
    c.fillStyle=col
    c.textAlign=align;c.textBaseline='middle'
    c.fillText(text,x,y+size*.038,span)
  }
  const dot=(x,y,r,col)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
  const line=(colour,width,...points)=>{
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.lineWidth=width;c.strokeStyle=colour;c.stroke()
  }
  const arrow=(x,y,angle=0)=>{
    c.save();c.translate(x,y);c.rotate(angle)
    line(paper,3.7,-10,-1,0,-11,10,-1)
    line(paper,3.7,0,-10,0,12)
    c.restore()
  }
  const traveller=(x,y,colour)=>{
    dot(x,y-8,3.2,colour)
    line(colour,3.2,x+1,y+3,x+1,y-4,x-4,y+1)
    line(colour,2.7,x-4,y+10,x+1,y+2,x+5,y+11)
  }
  const access=(x,y)=>{
    dot(x-3,y-8,3,navy)
    line(navy,2.8,x-3,y-4,x-2,y+2,x+5,y+2,x+9,y+10)
    line(navy,2.3,x-2,y-1,x+4,y-1)
    c.strokeStyle=navy;c.lineWidth=2.7;c.beginPath();c.arc(x-3,y+5,5.5,.1,4.2);c.stroke()
  }
  const icon=(x,y,train=false)=>{
    dot(x,y,13.6,yellow)
    rect(x-7.4,y-9.3,14.8,16.2,navy,2.2)
    rect(x-5.65,y-6.6,11.3,6.1,yellow,.9)
    for(const i of [-1,1]){
      dot(x+i*3.9,y+3,1.42,yellow)
      line(navy,2.2,x+i*4.2,y+6,x+i*(train?7:4.2),y+9.4)
    }
    if(train)rect(x-5.9,y+8.1,11.8,1.2,navy)
  }
  const wide=(x,w)=>{
    rect(x,18,w,64,blue,6)
    rect(x+9,26,27,48,paper,13.5)
    traveller(x+23,38,navy);access(x+23,59)
    const a=x+45
    label('Kuuwaha whaanui',a,40,16,w-54,paper,500,'left')
    label('Wide gate',a,61,15.6,w-54,paper,500,'left')
  }
  const way=(x,where,span)=>{
    label('Putanga · Way out',x,40,21.4,span,yellow,560)
    label(where,x,62,15.6,span,paper,500)
  }
  rect(0,0,W,100,navy)
  if(role==='rise'){
    way(W*.281,'Paerātā Rise',W*.466)
    wide(W*.591,W*.381)
  }else if(role==='carpark'){
    wide(16,W*.202)
    rect(W*.254,16,1.1,67,paper)
    arrow(W*.28,38,-Math.PI*.25)
    rect(W*.303,27,24,48,paper,12)
    traveller(W*.303+12,39,navy);access(W*.303+12,60)
    label('Whareiti',W*.361,40,15.4,W*.069)
    label('Toilets',W*.361,60,15.4,W*.069)
    way(W*.55,'Park and ride',W*.276)
    rect(W-104,23,47,22,yellow,9)
    label('A–B',W-81,34,17,38,navy,680)
    icon(W-41,34)
    arrow(W-16,34,Math.PI*.5)
    label('Buses · Pahi',W-81,62,15.8,96)
  }else if(role==='entry'){
    const x=W*.125
    dot(x-22,51,21,paper)
    rect(x-31,38,18,14,navy,2)
    rect(x-28,41,12,4,paper)
    line(navy,3,x-27,62,x-22,52,x-16,62)
    label('Tiikiti',x+8,37,19,W*.12,paper,570,'left')
    label('Tickets',x+8,61,19,W*.12,paper,500,'left')
    const a=W*.592
    c.save();c.translate(a-97,50);c.scale(1.588,1.588);icon(0,0,true);c.restore()
    rect(a-59,30,78,41,yellow,20)
    rect(a-57,32,74,37,navy,18)
    label('1–2',a-21,50,26,61,paper,670)
    label('Pae',a+31,37,19,W*.073,paper,570,'left')
    label('Platforms',a+31,61,18.5,W*.073,paper,500,'left')
    wide(W*.838,W*.15)
  }else if(role==='stairs'){
    arrow(21,41)
    icon(52,41,true)
    rect(77,28,49,25,yellow,12)
    rect(79,29.6,45,21.8,navy,11)
    label(String(no),101,40,19,31,paper,650)
    label('Pae · Platform',77,67,15.6,W*.235,paper,500,'left')
    for(const x of [W*.318,W*.683,W*.865])rect(x,15,1.1,70,paper)
    const a=W*.318+21
    arrow(a,39)
    dot(a+28,39,13.3,paper)
    line(navy,2.3,a+19,33,a+24,33,a+24,37,a+29,37,a+29,41,a+34,41,a+34,46,a+38,46)
    const m=(W*.683+a+48)*.5
    label('Putanga · Way out',m,40,17.8,W*.238,yellow,560)
    label('Park and ride',m,65,15.5,W*.232)
    arrow(W*.683+19,39);icon(W*.683+45,39)
    label('Pahi',W*.814,40,14.6,W*.071,paper,630)
    label('Buses',W*.814,64,14.6,W*.071)
    arrow(W*.865+18,39)
    rect(W*.865+36,24,22,50,paper,11)
    traveller(W*.865+47,36,navy);access(W*.865+47,58)
  }else if(role==='closed'){
    rect(0,0,W,100,lcd)
    label('No Exit',W*.5,49,32,W*.75,'#9bbcc9',620)
    for(let i=0;i<100;i+=2)rect(0,i,W,.45,'#214051')
  }else if(role==='emergency'){
    rect(0,0,W,100,'#f3f0e3')
    dot(47,50,40,'#b62128');dot(47,50,32,paper)
    c.save();c.translate(47,48);c.scale(2,2);traveller(0,0,navy);c.restore()
    line('#b62128',7,22,27,70,73)
    label('NO ENTRY',99,34,26,W-105,navy,710,'left')
    label('AUTHORISED',99,61,14.1,W-105,navy,620,'left')
    label('PERSONNEL ONLY',99,79,14.1,W-105,navy,620,'left')
  }else if(role==='release'){
    rect(0,0,W,100,paper)
    rect(4,4,W-8,44,'#276054')
    rect(4,53,W-8,43,'#1c4374')
    label('Emergency exit',W*.5,26,17,W-18)
    label('KEEP CLEAR',W*.5,74,17.8,W-21,paper,670)
  }else if(role==='escape'){
    rect(0,0,W,100,'#e3e8d9')
    rect(4,4,W-8,92,'#23684c')
    rect(W*.3,15,W*.4,72,paper)
    line('#23684c',7,W*.39,80,W*.49,62,W*.56,79)
    line('#23684c',8,W*.49,65,W*.49,44,W*.36,54)
    dot(W*.53,33,8,'#23684c')
  }else if(role==='reader'){
    rect(0,0,W,100,'#192235')
    dot(W*.49,48,36,yellow);dot(W*.49,48,24,navy)
    label('HOP',W*.49,47,18,39,paper,660)
    for(let i=0;i<3;i++)rect(W*.344+i*W*.113,88,W*.092,5,'#d6b157')
  }else if(role==='access'){
    rect(0,0,W,100,paper)
    const kind=Math.abs(no)
    if(kind===1){
      if(no>0)dot(W*.5,50,46,blue)
      c.save();c.translate(W*.5,48);c.scale(2.6,2.6)
      access(0,0);c.restore()
    }else if(kind===2){
      dot(35,70,8,navy);dot(68,70,8,navy)
      line(navy,6,12,25,22,25,32,58,72,58,84,36,26,36)
      line(navy,5,55,35,71,22,82,35)
    }else{
      for(const x of [23,77]){
        dot(x,61,17,navy)
        dot(x,61,12,paper)
      }
      line(navy,5,23,61,39,38,63,38,47,61,23,61,39,38)
      line(navy,5,77,61,59,25,72,25)
      line(navy,5,47,61,35,29)
      line(navy,5,27,29,42,29)
    }
    if(no<0)line('#aa2121',8,13,14,W-13,86)
  }
}
