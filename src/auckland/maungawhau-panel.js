import {puhi} from './maungawhau-puhi.js'
import {ascent} from './maungawhau-ascent.js'
import {sections,crater} from './maungawhau-survey.js'

// Visitor panels use the same local metres as the climb. Plot only
// the public approaches, leaving the interior of the crater untracked.
const lime='#c1d86a',mint='#6da976',white='#f1eee1'
function trace(g,points,c,w,close=false){
  g.beginPath()
  g.moveTo(...points[0])
  for(let i=1;i<points.length;i++)g.lineTo(...points[i])
  if(close){
    g.closePath()
    g.fillStyle=c
    g.fill()
  }else{
    g.lineWidth=w
    g.strokeStyle=c
    g.stroke()
  }
}
function text(g,s,x,y,size,colour=white,weight=580,limit=376){
  g.fillStyle=colour
  g.font=weight+' '+size+'px Arial,sans-serif'
  g.fillText(s,x,y,limit)
}
function map(g){
  g.save()
  g.lineCap=g.lineJoin='round'
  g.translate(120,298)
  g.scale(.81,.81)
  g.translate(-1225,-2240)
  trace(g,crater,'#4d6747',0,true)
  trace(g,puhi.map(p=>[p[3],p[4]]),lime,6)
  trace(g,ascent.map(p=>[p[1],p[2]]),lime,6)
  for(const run of sections){
    trace(g,run.map(([x,z,a,b])=>[(x+a)*.5,(z+b)*.5]),white,3)
  }
  for(const [i,x,z]of [[0,1225.6,2068.2],[1,1211,2254],[1,1156,2284],[1,1240,2406]]){
    g.fillStyle=i?white:'#ef9a56'
    g.beginPath()
    g.arc(x,z,i?5:7,0,2*Math.PI)
    g.fill()
  }
  g.restore()
  text(g,'N',204,179,12,lime)
  trace(g,[[207,166],[207,149],[203,155],[211,155],[207,149]],lime,1.7)
  for(const [j,col,label] of [[0,'#ef9a56','You are here'],[1,lime,'Summit road'],[2,white,'Boardwalk'],[3,'#7e9b6e','Crater']]){
    const y=226+j*31
    g.fillStyle=col
    g.fillRect(241,y-8,15,j?5:10)
    text(g,label,267,y,14)
  }
  text(g,'Te Kapua kai',241,370,15,lime)
  text(g,'a Mataoho',241,388,15,lime)
  text(g,'Sacred crater',241,414,13)
}

export function maungaPanel(g,side,w,h){
  g.save()
  g.scale(w/436,h/546)
  g.fillStyle='#262525'
  g.fillRect(0,0,436,546)
  g.fillStyle='#292c27'
  g.fillRect(0,109,436,349)
  g.fillStyle=lime
  g.fillRect(28,103,375,2)
  g.fillRect(28,458,375,2)
  text(g,'Maungawhau',27,60,43,white,675)
  text(g,'MOUNT EDEN',29,86,15,lime)
  if(side==='map'){
    map(g)
    text(g,'Stay on the formed paths.',29,499,19,white,620)
    text(g,'The crater is wāhi tapu.',29,522,15,lime)
  }else{
    const notes=[
      ['TE TIHI','Follow the road to the summit,','or take the steps to the rim.'],
      ['WĀHI TAPU','Please respect the sacred crater.','Keep to the tracks and boardwalk.'],
      ['PUHI HUIA ROAD','Share the road with other visitors.','Use the footpath beside the barrier.']
    ]
    for(let i=0;i<notes.length;i++){
      const [title,a,b]=notes[i],y=172+i*109
      text(g,title,30,y,18,lime)
      text(g,a,30,y+27,16)
      text(g,b,30,y+50,16)
    }
    text(g,'Maungawhau',30,505,24)
  }
  g.restore()
}
