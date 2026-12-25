// Foodstuffs North Island, 35 Landing Drive. The curving public
// approach, planted fingers and drop-off are traced in linear metres
// from Auckland Council's 2024–25 verticals. Markings use the existing
// asphalt and wet road-paint channels at both drawing distances.
import {bankSite,officeCourt,east,south,siteX,siteZ} from './architecture-landing-bays.js'
import {rows} from './architecture-landing-bay-data.js'
import {mobilityStencil} from './streetscape-mobility.js'

export const lips=[
  [-126.4,-80.54,-120.86,-82.87,-116.19,-85.63,-116.19,-80.54],
  [-125.97,-50.51,-121.38,-50.51,-121.38,-48.33,-116.24,-48.33,-116.24,-45.63],
  [-108.67,-43.87,-98.91,-43.87,-99,-40.66],
  [-91.33,-95.08,-91.33,-95.94,-82,-98.61,-82,-95.08],
  [-91.58,-39.2,-82,-39.2,-82,-37],
  [-74.57,-36.32,-70,-36.32,-70,-37,-64.8,-37,-64.8,-34.97],
  [-57.25,-98.29,-57.25,-101.46,-47.86,-101.06,-47.86,-98.29],
  [-57.25,-37.47,-47.32,-37.47,-47.32,-35.92,-57.25,-34.37],
  [-40.57,-36.17,-30.84,-36.17,-30.84,-34.95,-40.57,-35.18],
  [-23.34,-90.92,-23.34,-95.05,-13.54,-91.77,-13.54,-90.92],
  [-23.32,-35.35,-13.51,-35.35,-13.51,-34.44,-23.32,-34.61],
  [-6.18,-36.27,-2.17,-36.27,-2.17,-33.97,-6.18,-34.22],
  [2.12,-36.27,5.98,-36.27,5.98,-34.18,2.12,-33.97],
  [13.52,-76.76,13.52,-81.08,23.29,-77.1,23.29,-76.76],
  [13.62,-35.41,23.46,-35.41,23.46,-34.82,13.62,-34.41],
  [31.19,-36.19,40.99,-36.19,40.99,-35.41,31.19,-34.93],
  [47.83,-60.1,47.83,-64.81,56.73,-60.1],
  [47.88,-37.46,57.15,-37.46,57.15,-34.31,47.88,-35.98],
  [65.03,-36.92,74.72,-36.92,74.72,-35.93,65.03,-34.93],
  [-7.92,-27.11,-5.2,-27.73,-2.18,-27.73,-2.18,-26.02,-7.92,-26.04],
  [2.12,-27.73,5.2,-27.73,7.92,-27.11,7.92,-26.07,2.12,-26.04],
  [-54.78,-28.27,-47.83,-29.16,-47.83,-27.68,-54.78,-28.02],
  [48.12,-29.06,54.4,-27.96,54.4,-27.59,48.12,-27.23]
]

function spaceLines(g,ink,range){
  g.lineCap='butt'
  g.fillStyle=ink.tar
  g.strokeStyle=ink.roadWhite
  g.lineWidth=.09
  for(const [l,t,r,d,n] of rows){
    if(!range(l,t,r,d))continue
    const len=Math.hypot(r-l,d-t),pitch=len/n
    g.save()
    g.transform((d-t)/len,(l-r)/len,(r-l)/len,(d-t)/len,l,t)
    g.fillRect(-2.439,-.079,4.878,len+.158)
    g.beginPath()
    for(let i=0;i<=n;i++){
      g.moveTo(-2.378,i*pitch)
      g.lineTo(2.378,i*pitch)
    }
    // Two thin continuous end lines, including the tapered edge rows.
    for(const a of [-2.378,2.378]){g.moveTo(a,0);g.lineTo(a,len)}
    g.stroke()
    g.restore()
  }
}

// Mobility aisles alternate with pairs of spaces, leaving both sides
// of the through walk clear. Keep the short motorcycle bays separate.
function reserved(g,ink){
  g.fillStyle=ink.tar
  g.fillRect(1.47,-82.08,4.08,17.86)
  g.lineWidth=.082
  g.strokeStyle=ink.roadWhite
  for(let i=0;i<=22;i++){
    const x=1.64,y=-82.04+i*.79
    g.beginPath()
    g.moveTo(x,y);g.lineTo(x+2.47,y)
    g.stroke()
  }
  for(const side of [-1,1]){
    const x=side<0?-6.27:2.12,w=4.06
    g.fillRect(x,-64.24,w,27.68)
    g.strokeStyle=ink.roadAmber
    g.beginPath()
    for(let i=0;i<5;i++){
      const y=-64.11+i*6.01
      for(const t of [0,1.03]){g.moveTo(x,y+t);g.lineTo(x+w,y+t)}
      for(let j=1;j<5;j++){
        const a=x+j*.816
        g.moveTo(a-.676,y+1.03);g.lineTo(a,y)
      }
      if(i<4){
        g.moveTo(x,y+3.52);g.lineTo(x+w,y+3.52)
      }
    }
    g.moveTo(x,-36.54);g.lineTo(x+w,-36.54)
    g.stroke()
    for(let i=0;i<9;i++){
      const v=-61.87+Math.floor(i/2)*6.01+(i%2)*2.48
      mobilityStencil(g,x+(side>0?3.14:.93),v,0,-side,ink.roadAmber)
    }
  }
}

// Narrow cobble beds between the bumpers are distinct from the low
// concrete lane separators. Keep the original mapped aisles drivable.
function medians(g,path,stone){
  g.lineCap='round'
  for(const [x,v,z] of [[-129.48,-83.41,-59.03],[-112.23,-91.51,-44.97],
    [-95.16,-98.22,-43.75],[-78.35,-101.17,-42.13],[-61.24,-104.36,-38.52],
    [-44.31,-103.17,-38.5],[-27.22,-99.63,-38.92],[-10.18,-94.27,-38.92],
    [9.86,-87.23,-36.36],[27.03,-80.16,-36.18],[44.39,-70.81,-36.17],
    [61.31,-61.91,-36.16],[78.42,-58.82,-39.17]]){
    g.strokeStyle=path
    g.lineWidth=.474
    g.beginPath()
    g.moveTo(x,v);g.lineTo(x,z)
    g.stroke()
  }
  for(let i=0;i<24;i+=2){
    if(i===14)continue
    const [a,t,r,d]=rows[i],[l,v,w,h]=rows[i+1]
    g.strokeStyle=stone
    g.lineWidth=Math.max(.27,Math.min(l-a,w-r)-4.76)
    g.beginPath()
    g.moveTo((a+l)*.5,Math.max(t,v)+.168)
    g.lineTo((r+w)*.5,Math.min(d,h)-.168)
    g.stroke()
  }
}
function arrows(g,ink){
  const point=(x,v,angle)=>{
    g.save()
    g.translate(x,v)
    g.rotate(angle)
    g.beginPath()
    for(const [u,t] of [[0,-1.78],[.33,-.31],[.089,-.52],[.089,1.78],
      [-.089,1.78],[-.089,-.52],[-.33,-.31]])g.lineTo(u,t)
    g.fill()
    g.restore()
  }
  g.fillStyle=ink.roadWhite
  for(const [x,v] of [[-129.5,-64],[-95.13,-60],[-61.43,-70],[-26.73,-65],[10.36,-54],[44.3,-48]]){
    point(x-1.76,v,0)
    point(x+19.21,v,Math.PI)
  }
  for(const side of [-1,1]){
    const x=side*50.13
    point(x,-30.63,Math.PI/2)
    point(x,-33.23,-Math.PI/2)
    g.lineWidth=.111
    g.setLineDash([2.81,4.09])
    g.beginPath()
    g.moveTo(side*7,-30.87);g.lineTo(side*58,-32.09)
    g.stroke()
    g.setLineDash([])
  }
}

export function bankPaint(g,ink,b,pad=0,s=null){
  if(s?!officeCourt(s):!bankSite(b,pad))return
  const far=!!s,grass=far?'#000000':'#002000',path=far?'#00cf00':'#00ff00'
  const x=far?0:b.cx-siteX,z=far?0:b.cz-siteZ
  const u=x*east+z*south,v=z*east-x*south
  const radius=far?500:b.size*.708+pad+5
  const range=(l,t,r,d)=>l<u+radius&&r>u-radius&&t<v+radius&&d>v-radius
  const polygon=(q,colour,line,width)=>{
    g.beginPath()
    for(let i=0;i<q.length;i+=2)g.lineTo(q[i],q[i+1])
    g.closePath()
    g.fillStyle=colour
    g.fill()
    if(line){g.lineWidth=width;g.strokeStyle=line;g.stroke()}
  }
  g.save()
  g.transform(east,south,-south,east,siteX-(s?.x??0),siteZ-(s?.z??0))
  g.lineJoin='round'
  // Landing Drive's north loop. Carry the curved apron out to the
  // traced raised footpath. The four road entrances stay connected.
  polygon([-130,-51,-109,-44.17,-93,-40.5,-64,-36.7,-56,-35,-47.3,-37.7,
    -24,-35.66,0,-35.38,40,-36.2,47.88,-37.31,57,-34.81,90,-39.05,
    90,-30.65,75,-29.27,57,-28.21,46,-29.23,41,-27.08,14,-25.48,6,-27.32,
    -6,-27.32,-13,-25.46,-41,-26.93,-47,-29.39,-56,-28.01,-88,-30.7,
    -105,-35.72,-118,-40.11,-130,-46.3],ink.tar)
  g.fillStyle=ink.tar
  g.fillRect(-2.48,-96.98,4.85,62.87)
  spaceLines(g,ink,range)
  if(range(-8,-84,8,-35))reserved(g,ink)
  medians(g,path,far?'#00a900':'#00c400')
  arrows(g,ink)
  for(const sign of [-1,1]){
    g.save()
    g.scale(sign,1)
    g.beginPath()
    g.transform(1,-.047,0,1,15.64,-26.28)
    g.rect(0,-2.038,22,2.038)
    for(let j=0;j<5;j++)for(const x of [1.87*j,13.43+1.87*j]){
      g.moveTo(x,0);g.lineTo(x+1,-2.038)
    }
    g.lineWidth=.11
    g.strokeStyle=ink.roadWhite
    g.stroke()
    g.restore()
  }
  // Planted slopes and the walkway below them. Leave the two returns
  // along the foot of the glass separate from the planted slope.
  polygon([-90,-27.74,-53,-25.13,-25,-23.77,0,-23.13,25,-23.72,53,-25.05,
    90,-28.3,90,-17.39,-90,-17.39],grass)
  g.lineWidth=2.18
  g.strokeStyle=path
  g.beginPath()
  g.moveTo(-105.83,-34.49)
  for(const [a,c] of [[-99.24,-32.86],[-88,-29.77],[-54.75,-27.09],
    [-24,-25.41],[0,-24.32],[25,-25.42],[48,-26.41],[77,-28.73],[90.45,-30.32]])g.lineTo(a,c)
  g.stroke()
  polygon([-55.64,-18.74,-11.05,-21.45,9.95,-21.08,56.81,-18.75,
    56.88,-17.64,-55.95,-17.64],path)
  polygon([-2.16,-25.5,-2.16,-23.47,-4.48,-19.09,4.8,-19.09,2.1,-23.47,2.1,-25.5],path)
  // Paint over the sub-metre gaps between the separate mapped lots.
  // The walking strip flares only at the end of the motorcycle row.
  polygon([-1.89,-96.98,1.57,-96.98,1.57,-66.14,2.1,-64.33,
    2.1,-34.01,-2.16,-34.01,-2.16,-64.33,-1.89,-66.14],path)
  g.fillStyle=far?'#00bc00':'#00e9bf'
  g.fillRect(-2.16,-34.2,4.26,8.87)
  g.fillStyle=far?ink.roadAmber:ink.amber
  for(const y of [-34.34,-27.25])g.fillRect(-2.16,y,4.26,.652)
  for(const q of lips)polygon(q,grass,path,.197)
  g.restore()
}
