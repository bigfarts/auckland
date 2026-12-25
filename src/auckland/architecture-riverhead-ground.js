// Carry the sloping concrete paths through the gallery, leaving the
// two mapped play courts and their equipment to the sport renderer.
import {riverheadBlock,riverAxes} from './architecture-riverhead-plan.js'

const [x,z,angle]=riverAxes,c=Math.cos(angle),s=Math.sin(angle)
const registered=sheet=>sheet?.i===-12&&sheet.j===-10&&sheet.b?.some(riverheadBlock)

// Three unmeasured cadastral lines run across the ball courts, the
// open lower landing and the school play area. Match both endpoints.
const gaps=[[14252,6461,14500,6157],[14252,6461,14625,6573],[14625,6573,15059,6702]]
export function schoolOpening(sheet,records,i){
  if(records.getUint8(i+8)!==2||records.getUint8(i+9))return false
  return gaps.some(p=>p.every((v,j)=>records.getInt16(i+2*j,true)===v))&&registered(sheet)
}
const court=(k,ink=0)=>'rgb('+(ink?43:11)+','+(ink===2?192:208)+','+(72+16*k)+')'
function patch(g,tone,p){
  g.fillStyle=tone
  g.beginPath()
  g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.closePath()
  g.fill()
}

function markings(g){
  g.setLineDash([])
  // Four-square games directly below the basketball court. The
  // middle one has the reversed colour sequence seen in BA31_2122.
  for(const [u,v,i] of [[-57.84,-15.76,0],[-49.97,-15.64,1],[-41.98,-15.41,0]]){
    g.save()
    g.translate(u,v)
    g.rotate(.019)
    const h=1.91
    for(const [x,z,col] of [[0,-h,i?7:9],[-h,0,i?9:7],[0,0,10]]){
      g.fillStyle=court(col)
      g.fillRect(x,z,h,h)
    }
    g.lineWidth=.079
    g.strokeStyle=court(4,1)
    g.strokeRect(-h,-h,2*h,2*h)
    g.beginPath()
    g.moveTo(-h,0)
    g.lineTo(h,0)
    g.moveTo(0,-h)
    g.lineTo(0,h)
    g.stroke()
    g.restore()
  }
  g.beginPath()
  g.strokeStyle=court(1,1)
  g.lineWidth=.092
  g.arc(-11.23,-15.58,1.45,0,Math.PI*2)
  g.stroke()
}

export function riverGround(g,b,pad=0,sheet=null){
  if(!sheet){
    const r=b.size*.5+pad
    if(Math.abs(b.cx+13683)>r+64||Math.abs(b.cz+11671)>r+45||
      !registered(b.region.at(x,z)))return
  }else if(!registered(sheet))return
  const tar=sheet?'#d70000':'#00edff',stone=sheet?'#00ba00':'#00c400'
  g.save()
  g.transform(c,s,-s,c,x-(sheet?.x??0),z-(sheet?.z??0))
  // Western road approach. Retain the adjacent grass strip, parking
  // bays and drive outside the newly exposed pedestrian access.
  patch(g,stone,[-89.41,-14.43,-72.78,-14.17,-72.6,-12.13,-69.38,-12.2,
    -69.22,-10.07,-65.73,-9.62,-65.64,-6.76,-80.32,-7.19,-80.49,-8.56,-89.41,-8.32])
  patch(g,tar,[-69.19,-33.11,-59.34,-33.22,-63.67,-16.64,-65.95,-11.04,-70.34,-11.16])
  patch(g,stone,[-80.73,-12.29,-64.39,-11.44,-34.62,-8.89,-33.86,-2.16,-66.33,-2.64,
    -66.52,-7.28,-80.78,-8.44])
  // Tar between the court and the covered link at the new wing.
  patch(g,tar,[-35.44,-9.27,-17.94,-8.91,-18.21,-37.71,7.84,-39.14,8.52,-16.11,
    -4.8,-14.92,-2.1,-10.59,-1.64,3.21,-7.26,4.16,-7.55,8.54,-12.99,8.54,
    -13.44,-2.31,-35.42,-2.98])
  patch(g,stone,[-16.87,-38.89,-4.16,-44.16,10.61,-44.33,13.06,-38.21,8.15,-37.98,
    -4.91,-39.79,-16.21,-36.13])
  patch(g,stone,[7.87,-40.77,12.42,-40.67,11.64,-14.93,-5.8,-15.24,
    -5.61,-17.98,8.09,-17.72])
  if(!sheet){
    patch(g,court(3),[-64.65,-38.37,-16.48,-37.66,-16.61,-6.1,-34.92,-6.34,
      -35.01,-7.31,-64.71,-9.46])
    patch(g,'#005600',[-15.48,-39.09,-4.22,-39.22,7.83,-39.26,8.08,-21.78,
      2.75,-21.76,-1.14,-24.87,-4.45,-28.67,-15.13,-29.05])
    markings(g)
  }
  g.restore()
}
