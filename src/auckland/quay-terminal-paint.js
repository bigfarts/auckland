// The measured loading circuits are wider than their mapped centre lines.
// Never overpaint them as pale paths in the walking or outlook road page.
import {deck} from './airport-finish.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {loaderSite} from './architecture-loader-plan.js'
import {annexSite} from './architecture-annex-plan.js'
import {terminalAccess,entryPaint} from './quay-terminal-entry.js'
import {eastportHost} from './architecture-eastport-plan.js'
import {siloSurvey} from './architecture-silo-plan.js'

export function sealedCircuit(s,r){
  if(r[0]===975107557)return s.i===11&&s.j===16&&laneStamp(r)===1195359697&&
    s.b.some(q=>q[0]===-1348139784&&siloSurvey(q))
  const stamp=r[0]===809867663?2185982740:r[0]===884266729?264173517:0
  if(!stamp||s.i!==1||s.j!==-2||!s.b.some(q=>q[0]===3920717&&loaderSite.unit(q)))return false
  const h=laneStamp(r)
  return h===stamp||r[0]===809867663&&h===4057562647&&s.b.some(q=>q[0]===-165253725987&&annexSite.unit(q))
}

// The gate, lane and paint coordinates share the terminal's laser axes.
// The open gap between the two gold sides is the transfer frame.
const outer=[-39.37,-59.8,-39.22,-38.56,-38.82,-12,-38.62,-1,-38.23,6,-37.31,10.5,
  -35.84,14.5,-33.94,18.5,-31.17,22.5,-27.17,26.31,-22.81,29.44,-17.44,32.04,-11.29,33.95,
  -5.17,34.47,3.84,34.27,11.9,33.58,18.31,31.39,24.33,27.1,28.48,22.93,31.02,16.3,
  30.89,-5,29.24,-16.42,21.97,-33.69,12.33,-52.7,12.16,-59.94]
const inner=[-28.08,-59.8,-27.81,-38.56,-27.73,-18.29,-27.42,-2,-27.36,6.33,-26.84,10.5,
  -25.82,14.5,-23.68,18.5,-20.15,22.62,-14.6,26.6,-9.18,28.31,-2.84,28.85,4.28,27.92,
  10.41,26.2,15.45,23.69,20.93,19.5,23.28,16.5,24.64,13.5,25.46,10.5,26.16,4.5,
  25.72,-1.5,25.01,-4.5,23.92,-7.5,22.44,-10.5,12.81,-27.4,5.15,-40.31,4.43,-59.88]

export function cementCircuit(g,b,tile){
  const [x,z,a]=loaderSite.axis
  if(b&&(Math.abs(b.cx-x)>b.size*.5+72||Math.abs(b.cz-z)>b.size*.5+77))return
  const s=tile||b.region.at(x,z)
  if(!s||s.i!==1||s.j!==-2||!s.b.some(q=>q[0]===3920717&&loaderSite.unit(q)))return
  const c=Math.cos(a),t=Math.sin(a)
  g.save()
  g.transform(c,t,-t,c,x-(tile?.x??0),z-(tile?.z??0))
  g.lineCap='butt'
  g.lineJoin='round'
  const mark=(path,width,colour)=>{
    g.beginPath()
    g.moveTo(path[0],path[1])
    for(let j=2;j<path.length;j+=2)g.lineTo(path[j],path[j+1])
    g.strokeStyle=colour
    g.lineWidth=width
    g.stroke()
  }
  g.beginPath()
  g.moveTo(outer[0],outer[1])
  for(let j=2;j<outer.length;j+=2)g.lineTo(outer[j],outer[j+1])
  for(let j=inner.length-2;j>=0;j-=2)g.lineTo(inner[j],inner[j+1])
  g.closePath()
  g.fillStyle=tile?'#d70000':deck.tar
  g.fill()
  // The dome and the turning lane share one continuous apron. Extend
  // inside the gold line where the older ground polygon cuts the bend.
  g.beginPath()
  g.moveTo(-29,-16)
  for(let j=4;j<inner.length-4;j+=2)g.lineTo(inner[j]*1.04,inner[j+1]*1.04)
  g.closePath()
  g.fill()
  const annex=s.b.some(q=>q[0]===-165253725987&&annexSite.unit(q))
  if(annex)g.fillRect(5.14,-59.83,29.59,53.22)
  const centre=s.b.some(eastportHost)
  if(centre&&!tile){
    // One concrete apron across the three lanes. Stop short of
    // the existing parking stripes beside the south exit.
    g.fillStyle=deck.concrete
    g.fillRect(-66.8,-65.71,23.56,49.95)
    g.fillRect(-66.8,-15.76,16.94,14.02)
  }
  if(tile||b.level===2){g.restore();return}
  const amber=deck.roadAmber,white=deck.roadWhite
  if(centre){
    mark([-49.98,-50.38,-49.98,-54.71],.11,white)
    mark([-47.39,-50.43,-47.39,-55.34],.119,white)
  }
  for(const edge of [annex?outer.slice(0,-6):outer,inner]){
    mark(edge.slice(0,4),.135,amber)
    mark(edge.slice(4),.122,amber)
  }
  // Both crossings and the western approach diamond are visible
  // in the 7.5 cm survey. Preserve their actual pitch and offset.
  g.fillStyle=white
  for(let k=0;k<12;k++)g.fillRect(-38.71+.9*k,-44.95-.024*k,.39,1.42)
  for(let k=0;k<8;k++)g.fillRect(5.49+.9*k,-58.97,.39,1.45)
  mark([-32.95,1.7,-32.42,5.61,-32.94,9.58,-33.47,5.62,-32.95,1.7],.118,white)
  mark([-31.6,-12.63,-33.35,-8.04,-33.15,-4.71],.11,white)
  mark([-34.95,-12.44,-33.35,-8.04],.119,white)
  mark([-31.37,13.47,-29.49,17.37],.27,white)
  mark([-31.37,13.47,-31.2,15.35,-30.25,14.89,-31.37,13.47],.19,white)
  if(annex){
    mark([8.15,-38.84,23.76,-15.57,20.31,-13.37],.133,white)
    mark([11.4,-40.94,26.99,-17.67],.126,white)
    mark([7.57,-29.34,12.73,-32.12],.13,white)
    mark([8.15,-38.84,11.4,-40.94],.13,white)
    if(terminalAccess(s))entryPaint(g,mark)
  }else mark([8.61,-37.82,13.47,-29.45,16.67,-31.39],.12,white)
  g.restore()
}
