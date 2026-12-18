// Granite shared streets. Use surveyed through lines, clipped to the
// table tops at intersecting streets. The two widths measure from each
// line to the adjoining buildings. The pedestrian clear strip can be
// asymmetric (notably Darby, O'Connell and the four narrow lanes).
// https://www.metrogreen.co.nz/Projects/Darby-Elliott-Street/
// https://www.boffamiskell.co.nz/projects/fort-street-area
// https://www.boffamiskell.co.nz/projects/federal-street-stage-2-mayoral-drive-to-wellesley-street
import {settPaint} from './architecture-public-setts.js'

const paths=[
  ['Elliott',6.114,7.61,2.887,226,[[1234.21,-658.5],[1260,-723.3],[1282.05,-778.75],[1307.03,-841.15]]],
  ['Darby',5.074,6.594,2.67,226,[[1282.05,-778.75],[1349.95,-752.2]]],
  ['Federal',7.038,8.279,3.41,219,[[1075.77,-720.21],[1112.1,-819.6],[1143.4,-902.7]]],
  ['Federal South',7.941,8.23,2.831,232,[[1011.45,-553.3],[1025.4,-585.85],[1066.9,-696]]],
  ["O'Connell",6.21,4.486,2.462,223,[[1548.4,-968.42],[1558.2,-1008.6],[1570.25,-1066.05]]],
  ['Vulcan',4.48,4.19,0,218,[[1453.87,-1042.3],[1510.8,-1021.8]]],
  ['Upper Vulcan',2.92,2.71,0,218,[[1519.25,-1020.9],[1525.25,-1019.65],[1558.2,-1008.6]]],
  ['Fort',9.283,11.42,3.351,219,[[1501.21,-1169.54],[1549.35,-1154.25],[1583.4,-1144.55]]],
  ['Jean Batten',7.019,5.203,2.825,219,[[1532.9,-1108.65],[1543.7,-1145.55],[1549.35,-1154.25]]],
  ['Fort Lane',3.312,4.427,0,218,[[1549.35,-1154.25],[1553.95,-1161.1],[1569.1,-1218.25],[1581.1,-1264.65]]],
  ['Gore Street Lane',4.09,2.958,0,218,[[1704.88,-1182.47],[1800.35,-1149.7]]],
  ['Fort East',9.5,11.189,3.36,219,[[1690.25,-1123.1],[1754.7,-1130.05],[1793.4,-1134.75],
    [1796.6,-1138.45],[1808.9,-1171.2],[1815.35,-1182.25]]]
]
export const sharedPaving=[]
function axis([x,z],[u,v]){
  const length=Math.hypot(u-x,v-z)
  return {x,z,tx:(u-x)/length,tz:(v-z)/length,length}
}
function miter(a,b){
  return b?(a.tx*b.tz-a.tz*b.tx)/(1+a.tx*b.tx+a.tz*b.tz):0
}
for(const [name,left,right,lane,tone,points] of paths){
  const axes=points.slice(1).map((p,i)=>axis(points[i],p))
  const angle=Math.atan2(points.at(-1)[1]-points[0][1],points.at(-1)[0]-points[0][0])
  let origin=0
  for(const [i,s] of axes.entries()){
    const [u,v]=points[i+1],margin=Math.max(left,right)*1.123
    const direction=Math.abs(Math.atan2(s.tz,s.tx)-angle)<.083?angle:Math.atan2(s.tz,s.tx)
    sharedPaving.push({...s,name,left,right,lane,tone,origin,direction,
      start:miter(s,axes[i-1]),end:miter(s,axes[i+1]),
      x0:Math.min(s.x,u)-margin,z0:Math.min(s.z,v)-margin,
      x1:Math.max(s.x,u)+margin,z1:Math.max(s.z,v)+margin})
    origin+=s.length
  }
}

export function sharedStreet(x,z,pad=0){
  if(x<997-pad||x>1832+pad||z< -1272-pad||z> -544+pad)return false
  for(const s of sharedPaving){
    if(x<s.x0-pad||x>s.x1+pad||z<s.z0-pad||z>s.z1+pad)continue
    const u=(x-s.x)*s.tx+(z-s.z)*s.tz
    const v=(x-s.x)*s.tz-(z-s.z)*s.tx
    if(v< -s.right-pad||v>s.left+pad)continue
    if(u>=s.start*v-pad&&u<=s.length+s.end*v+pad)return true
  }
  return false
}

function band(g,s,l,r,tone){
  g.fillStyle=settPaint(s.direction,tone)
  g.beginPath()
  g.moveTo(s.start*l-.036,l)
  g.lineTo(s.length+s.end*l+.036,l)
  g.lineTo(s.length+s.end*r+.036,r)
  g.lineTo(s.start*r-.036,r)
  g.closePath()
  g.fill()
}
export function sharedPaint(g,b){
  const r=b.size*.5+2
  if(b.cx+r<997||b.cx-r>1832||b.cz+r< -1272||b.cz-r> -544)return
  for(const s of sharedPaving){
    if(b.cx+r<s.x0||b.cx-r>s.x1||b.cz+r<s.z0||b.cz-r>s.z1)continue
    g.save()
    g.transform(s.tx,s.tz,s.tz,-s.tx,s.x,s.z)
    const y=s.lane,wide=s.tone===232
    band(g,s,-s.right,s.left,s.tone)
    if(y){
      if(!wide&&s.tone!==226)band(g,s,-y,y,s.tone===219?218:221)
      // A continuous strip of rougher small setts separates the clear
      // pedestrian space from café furniture and the traffic corridor.
      for(const sign of [-1,1]){
        const d=sign*y,w=sign*(wide?.37:.274)
        band(g,s,d,d+w,wide?230:216)
        band(g,s,d+w,d+w+sign*.082,215)
        if(!wide)band(g,s,d+w+sign*.086,d+w+sign*.174,228)
      }
    }else for(const sign of [-1,1]){
      const edge=sign*(sign>0?s.left:s.right)
      band(g,s,edge*.691,edge*.691+sign*.133,215)
    }
    g.restore()
  }
}
