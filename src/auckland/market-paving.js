// Market Square at Viaduct Harbour. The 7.5 cm BA32_1000_3503 image
// resolves 4 m fields with 1 m joints and dark 1 m bands. Their bearing
// differs slightly from the frame of the retractable canopy.
import {settPaint} from './architecture-public-setts.js'
import {pavilionSurvey} from './architecture-pavilion-plan.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {padStamp} from './architecture-paving.js'

const x=1128.3,z=-1480.8,bearing=19.15*Math.PI/180
const c=Math.cos(bearing),s=Math.sin(bearing)
const setts=settPaint(bearing,220)
const tones=['#03c400','#05c400','#08c400','#07c400','#06c400']

function marketSquare(sheet){
  if(sheet?.i!==0||sheet.j!==-2||!sheet.b||!sheet.a)return false
  const r=sheet.b.find(r=>r[0]===4034185)
  const site=r&&pavilionSurvey(r)
  return !!site?.awning&&sheet.a.some(a=>padStamp(a)===site.pad)&&
    sheet.b.some(r=>r[0]===site.host[0]&&structureStamp(r)===site.host[1])
}

// This unmeasured parcel chord runs between the canopy's back posts
// and the venue's windows. The occupied terrace is open across it.
// Match all four 50 mm coordinates. Keep measured or revised barriers.
export function marketOpening(sheet,records,i){
  return records.getInt16(i,true)===22254&&records.getInt16(i+2,true)===18558&&
    records.getInt16(i+4,true)===22544&&records.getInt16(i+6,true)===18659&&marketSquare(sheet)
}

export function marketPaving(g,b){
  const reach=b.size*.5+28
  if(Math.abs(b.cx-x)>reach||Math.abs(b.cz-z)>reach||!marketSquare(b.region.at(x,z)))return
  g.save()
  g.transform(c,s,-s,c,x,z)
  // The mapped plaza ends 1.4 m before the frame. Carry the hard
  // surface all the way to the rear host, over the same terrain mesh.
  g.fillStyle=setts
  g.fillRect(-13.71,5.2,25.96,9.36)
  // The hard surface also meets the east return and the short wing
  // alongside the covered walkway. Tree cover obscures the other side.
  g.fillRect(7.34,14.44,4.76,3.91)
  g.fillRect(11.03,18.26,1.07,4.18)
  // Warm brick margins, west and harbour sides of the field.
  g.fillStyle='#00e81c'
  g.fillRect(-14,-18.5,28,6.07)
  g.fillRect(-14,-12.51,2.1,18.1)
  // Two roughly 90 cm stone ribbons cross the harbour-side brick path.
  g.fillStyle=settPaint(bearing,225)
  g.fillRect(-7.36,-18.5,.88,6.06)
  g.fillRect(7.64,-18.5,.90,6.06)
  g.fillStyle=setts
  g.fillRect(-12,-12.5,26,26)
  // The fifth row is visible at the east end. Continue that spacing
  // under the awning where photographs show the same light paving.
  const detailed=!b.level||b.size<120
  g.beginPath()
  for(let i=0;i<5;i++){
    const u=-11+5*i
    g.fillStyle=tones[i]
    for(let j=0;j<5;j++){
      const v=-11.5+5*j
      g.fillRect(u,v,4,4)
      if(!detailed)continue
      for(let k=1;k<4;k++){
        g.moveTo(u+k,v)
        g.lineTo(u+k,v+4)
        g.moveTo(u,v+k)
        g.lineTo(u+4,v+k)
      }
    }
  }
  if(detailed){
    g.lineCap='butt'
    g.lineWidth=.017
    g.strokeStyle='#25c400'
    g.stroke()
  }
  g.restore()
}
