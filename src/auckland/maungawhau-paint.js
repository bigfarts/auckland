import {puhi} from './maungawhau-puhi.js'
import {puhiPaint} from './maungawhau-puhi-paint.js'
import {tihiDecks} from './maungawhau-level.js'
import {ascent,ascentSite,bankPoint,lookoutBeds,lookoutPad} from './maungawhau-ascent.js'
import {deck} from './airport-finish.js'
import {bitumenPath} from './streetscape-path-finish.js'

export const tihiDrive=id=>id===4828459&&ascent.length>1||
  (id===590305700||id===976502363||id===9779433)&&puhi.length>1

function ribbon(g,left,right,finish){
  g.beginPath()
  for(let i=0;i<ascent.length;i++){
    const q=ascent[i],p=bankPoint(q,q[left])
    if(!i)g.moveTo(...p)
    else g.lineTo(...p)
  }
  for(let i=ascent.length-1;i>=0;i--){
    const q=ascent[i]
    g.lineTo(...bankPoint(q,q[right]))
  }
  g.closePath()
  g.fillStyle=finish
  g.fill()
}

function stencil(g,x,z,tx,tz){
  g.save()
  g.transform(-tx,-tz,tz,-tx,x,z)
  g.lineCap='round'
  g.lineWidth=.118
  g.beginPath()
  g.arc(-.092,.141,.323,.17,.34+Math.PI*1.233)
  g.stroke()
  g.lineWidth=.14
  g.beginPath()
  g.moveTo(-.196,-.319)
  g.lineTo(-.145,.006)
  g.lineTo(.201,.006)
  g.lineTo(.352,.299)
  g.lineTo(.454,.253)
  g.moveTo(-.15,-.158)
  g.lineTo(.109,-.158)
  g.stroke()
  g.beginPath()
  g.arc(-.221,-.458,.126,0,2*Math.PI)
  g.fill()
  g.restore()
}

// Three mobility spaces at the upper end. These share the exact
// parking polygons in the district sheet. The yellow transfer strips,
// stencils and curved white guide are visible in BA32_1000_4003.
function bays(g){
  const sides=[
    [1192.4,2385,1189.4,2389.2],[1194.6,2386.5,1191.7,2390.8],
    [1195.4,2387.2,1192.6,2391.4],[1197.6,2388.7,1194.8,2392.8],
    [1198.4,2389.4,1195.7,2393.4],[1200.6,2390.8,1198,2395]
  ]
  g.fillStyle=g.strokeStyle=deck.roadAmber
  g.lineWidth=.112
  g.beginPath()
  for(let i=0;i<6;i++){
    const [x,z,a,b]=sides[i]
    g.moveTo(x,z)
    g.lineTo(a,b)
    if(i===1||i===3){
      const [u,v,r,s]=sides[i+1]
      g.lineTo(r,s)
      g.lineTo(u,v)
      g.lineTo(x,z)
      for(let j=0;j<5;j++){
        const t=j*.2,h=t+.2
        g.moveTo(x+(a-x)*t,z+(b-z)*t)
        g.lineTo(u+(r-u)*h,v+(s-v)*h)
      }
    }
  }
  g.stroke()
  for(let j=0;j<6;j+=2){
    const [x,z,a,b]=sides[j],[u,v,r,s]=sides[j+1]
    const length=Math.hypot(u-x,v-z)
    stencil(g,.41*(x+u)+.09*(a+r),.41*(z+v)+.09*(b+s),(u-x)/length,(v-z)/length)
  }
  g.strokeStyle=deck.roadWhite
  g.beginPath()
  g.moveTo(1180.608,2370.476)
  g.bezierCurveTo(1183.754,2373.582,1185.972,2375.816,1189.143,2378.116)
  g.bezierCurveTo(1191.696,2379.971,1190.23,2384.62,1188.761,2388.69)
  g.moveTo(1199.393,2395.719)
  g.lineTo(1206.565,2383.868)
  g.stroke()
}

function ascentPaint(g,b){
  if(!ascentSite(b.cx,b.cz,b.size*.5+3))return
  g.save()
  g.lineCap='butt'
  // Use the existing dark ground and sealed surface masks. This
  // drawing also feeds the high-resolution mask under the walker.
  for(const p of [...lookoutBeds,lookoutPad]){
    g.beginPath()
    g.moveTo(...p[0])
    for(let i=1;i<p.length;i++)g.lineTo(...p[i])
    g.closePath()
    g.fillStyle=p===lookoutPad?bitumenPath:'#00205f'
    g.fill()
  }
  ribbon(g,7,8,'#00205f')
  ribbon(g,5,6,bitumenPath)
  bays(g)
  g.save()
  g.transform(.952,-.306,.306,.952,1158.649,2299.172)
  g.fillStyle=deck.roadWhite
  for(let i=0;i<19;i++){
    g.fillRect((i-9.5)*.214,(i%2-1)*.163,.214,.163)
  }
  g.restore()
  g.transform(.98,-.199,.199,.98,1163.413,2319.499)
  g.fillStyle=deck.roadWhite
  g.globalAlpha=.91
  g.fillRect(-.45,-.306,.893,.611)
  g.fillRect(-.49,1.77,.942,.596)
  g.restore()
}

// The gravel court and paved ātea sit directly on the ground.
// Stop pasture growing up through the two skins. Retain the grass
// below the elevated steel mesh and the open-riser timber flights.
export function tihiGround(g,b,stone){
  puhiPaint(g,b,stone)
  ascentPaint(g,b)
  if(b.ox>1270||b.oz>2413||b.ox+b.size<1176||b.oz+b.size<2371)return
  g.fillStyle=stone
  for(const {a,b:q,c,d,finish} of tihiDecks){
    if(finish<2)continue
    g.beginPath()
    g.moveTo(a[0],a[2])
    g.lineTo(q[0],q[2])
    g.lineTo(c[0],c[2])
    g.lineTo(d[0],d[2])
    g.closePath()
    g.fill()
  }
}
