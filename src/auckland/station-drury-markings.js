// AT's Drury parking count and entrance plan, registered to OSM
// 1546506147–53. The shared mask colours use the same wet asphalt
// response as the access lanes. Do not draw into the parcel next door.
import {druryBays,druryLotAt,dropOff} from './station-drury-bays.js'
import {druryLot,druryThroat,throat} from './station-drury-grade.js'
import {mobilityStencil} from './streetscape-mobility.js'

// Match the tar channel exactly under the thin stripes. Otherwise the
// antialiased edges change hue at distance. Only repaint the registered
// polygon, then restore the west pedestrian spur across it.
function surface(g,s,ink){
  const p=s.a[34][2]
  g.fillStyle=ink.tar
  g.beginPath()
  for(let i=0;i<p.length;i+=2)g.lineTo(s.x+p[i]*.1,s.z+p[i+1]*.1)
  g.fill()
  const {x,z,c,s:t}=druryLot
  g.transform(c,t,t,-c,x,z)
  if(s.r.some(r=>r[0]===1049460306&&r[2]<300&&druryThroat(r[7]))){
    const south=throat.v-throat.half,north=throat.v+throat.half
    g.beginPath()
    g.moveTo(139.75,45.21)
    g.lineTo(141.94,45.39)
    g.quadraticCurveTo(142.52,south,144.17,south)
    g.lineTo(155.23,south)
    g.lineTo(155.23,north)
    g.lineTo(144.61,north)
    g.quadraticCurveTo(142.83,north,141.88,54.64)
    g.lineTo(139.66,54.64)
    g.fill()
    g.strokeStyle=ink.roadWhite
    g.lineWidth=.103
    g.beginPath()
    g.moveTo(143.36,throat.v)
    g.lineTo(153.73,throat.v)
    g.stroke()
  }
  const {u,v,pitch,depth,count}=dropOff
  const end=u+count*pitch
  g.beginPath()
  g.moveTo(u-4,.12)
  g.lineTo(u-1.161,-1.816)
  g.lineTo(end+1.083,-1.816)
  g.lineTo(end+4,.12)
  g.fill()
  g.lineWidth=.104
  g.strokeStyle=ink.roadWhite
  g.beginPath()
  for(let i=0;i<=count;i++){
    g.moveTo(u+i*pitch,v)
    g.lineTo(u+i*pitch,v+depth)
  }
  g.stroke()
  g.setLineDash([.637,.617])
  g.beginPath()
  g.moveTo(u,v+depth)
  g.lineTo(end,v+depth)
  g.stroke()
  g.setLineDash([])
  // Uninterrupted strip behind the transfer aisles. No drop from
  // concrete to turf to reach the public path at the southwest corner.
  g.fillStyle='#00ff00'
  g.fillRect(-1.48,10.16,1.667,33.07)
  g.lineWidth=1.56
  g.strokeStyle=g.fillStyle
  g.beginPath()
  g.moveTo(-4.344,7.23)
  g.lineTo(-.17,10.45)
  g.lineTo(17.35,11.67)
  g.stroke()
  // The crossing chord is a footway on either side of the road.
  // Its public links continue past the tactile pads and, on the east,
  // across the grass between two distinct mapped footpaths.
  g.lineWidth=2.09
  g.beginPath()
  g.moveTo(-26.396,2.39)
  g.lineTo(-19.004,2.163)
  g.moveTo(-9.958,2.314)
  g.lineTo(-4.406,2.675)
  g.stroke()
}

function stripes(g,b,ink,pad){
  const r=b.size*.5+pad+3.5
  g.strokeStyle=ink.roadWhite
  g.lineCap='butt'
  g.lineWidth=.101
  g.beginPath()
  for(const p of druryBays()){
    if(p.use==='mobility'||Math.abs(b.cx-p.x)>r||Math.abs(b.cz-p.z)>r)continue
    for(let i=0;i<=(p.index+1===p.count?1:0);i++){
      const a=p.a+i*p.tx*p.pitch,c=p.b+i*p.tz*p.pitch
      g.moveTo(a,c)
      g.lineTo(a+p.nx*p.depth,c+p.nz*p.depth)
    }
  }
  g.stroke()
  if(b.cx-r>17535)return
  // Three compact motorcycle stalls across from the narrow bend.
  for(const p of druryBays())if(p.use==='motorcycle'){
    g.save()
    g.transform(0,-.814,-.914,0,p.a+p.depth*.5,p.b+p.pitch*.5)
    g.lineWidth=.067
    g.lineJoin='bevel'
    g.beginPath()
    g.moveTo(-.504,.377)
    g.lineTo(-.504,-.377)
    g.lineTo(-.367,.025)
    g.lineTo(-.229,-.377)
    g.lineTo(-.229,.377)
    g.moveTo(-.114,.389)
    g.lineTo(.098,-.389)
    g.moveTo(.46,-.199)
    g.lineTo(.46,-.319)
    g.lineTo(.398,-.377)
    g.lineTo(.273,-.377)
    g.lineTo(.21,-.319)
    g.lineTo(.21,.319)
    g.lineTo(.273,.377)
    g.lineTo(.398,.377)
    g.lineTo(.46,.319)
    g.lineTo(.46,.199)
    g.stroke()
    g.restore()
  }
  // Use local +x towards the next stall and -y towards its head.
  // This keeps the symbol handedness unchanged in the reflected site frame.
  for(const p of druryBays()){
    if(p.use!=='mobility')continue
    g.save()
    g.transform(p.tx,p.tz,-p.nx,-p.nz,p.a,p.b)
    mobilityStencil(g,p.pitch*.5,-p.depth*.5,-1,0,ink.roadAmber)
    g.strokeStyle=ink.roadAmber
    g.lineWidth=.113
    g.lineCap='butt'
    g.beginPath()
    for(const x of [0,p.pitch]){
      g.moveTo(x,0)
      g.lineTo(x,-p.depth)
    }
    g.moveTo(0,0)
    g.lineTo(p.pitch,0)
    if(!(p.index%2)&&p.index+1<p.count){
      g.lineTo(p.pitch+1.30,0)
      for(let j=1;j<=8;j++){
        const d=1.30-j*.69
        const x0=Math.max(0,d),x1=Math.min(1.30,d+p.depth)
        if(x1-x0<.1)continue
        g.moveTo(p.pitch+x0,d-x0)
        g.lineTo(p.pitch+x1,d-x1)
      }
    }
    g.stroke()
    g.restore()
  }
}

function hatched(g,ink,u,v,tx,tz,length,depth){
  g.save()
  g.transform(tx,tz,-tz,tx,u,v)
  g.strokeStyle=ink.roadWhite
  g.lineWidth=.093
  g.strokeRect(0,0,length,depth)
  g.beginPath()
  for(let t=-depth+1;t<length-.50;t+=1.49){
    const l=Math.max(0,t),r=Math.min(t+depth,length)
    g.moveTo(l,l-t)
    g.lineTo(r,r-t)
  }
  g.stroke()
  g.restore()
}

function crossing(g,ink,u,v,angle){
  g.save()
  g.translate(u,v)
  g.rotate(angle)
  // The pedestrian spine is one continuous surface at grade, with
  // seven short zebra panels through the parking aisles.
  g.fillStyle=ink.tar
  g.fillRect(-3.06,-1.19,6.12,2.38)
  g.fillStyle=ink.roadWhite
  for(let j=-3;j<=3;j++)g.fillRect(j*.842-.2,-1.13,.4,2.26)
  g.restore()
}

export function druryMarkings(g,b,pad,ink){
  const s=druryLotAt(b,pad+32)
  if(!s)return
  g.save()
  g.setLineDash([])
  g.lineCap='butt'
  surface(g,s,ink)
  stripes(g,b,ink,pad)
  // Southern bank of cross-hatched islands between the two-way
  // circulation lane and pedestrian path. The west end is narrower.
  const south=[[24.52,5.08],[44.49,3.47],[63.79,3.61],[82.55,3.29],[100.21,2.99],[119.2,2.16]]
  for(let i=1;i<south.length;i++){
    const [u,v]=south[i-1]
    const dx=south[i][0]-u,dz=south[i][1]-v,l=Math.hypot(dx,dz)
    const a=dx/l,h=dz/l
    hatched(g,ink,u+4*a-3*h,v+4*h+3*a,a,h,l-8,i===1?2.48:3.62)
  }
  hatched(g,ink,123.52,5.66,1,0,8.32,4.71)
  hatched(g,ink,30.89,75.58,1,0,11.55,1.291)
  hatched(g,ink,49.84,75.68,1,0,11.03,1.166)
  hatched(g,ink,68.84,75.84,1,0,11.16,.937)
  hatched(g,ink,124.81,74.02,1,0,9.86,1.204)
  // OSM 1546506157 and 1546506158. Their junction sits between
  // the two western aisles. Each crossing follows the actual path.
  g.beginPath()
  g.moveTo(17.344,11.666)
  g.lineTo(24.78,12.29)
  g.lineTo(44.67,12.37)
  g.lineTo(63.9,12.43)
  g.lineTo(82.7,12.48)
  g.lineTo(100.59,12.50)
  g.lineTo(119.4,12.55)
  g.strokeStyle='#00c400'
  g.lineWidth=2.09
  g.stroke()
  crossing(g,ink,7.70,10.996,.0695)
  crossing(g,ink,24.78,12.29,.036)
  crossing(g,ink,44.67,12.37,.003)
  crossing(g,ink,63.90,12.43,.003)
  crossing(g,ink,82.70,12.48,.002)
  crossing(g,ink,100.59,12.50,.002)
  crossing(g,ink,119.40,12.55,.003)
  g.restore()
}
