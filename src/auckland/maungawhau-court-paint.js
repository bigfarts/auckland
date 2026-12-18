import {mobilityStencil} from './streetscape-mobility.js'
import {deck} from './airport-finish.js'
import {bitumenPath} from './streetscape-path-finish.js'
import {nearPuhiGate,approach,gatePath} from './maungawhau-court-plan.js'

const white='#ff00ff',yellow='#ffffff',green='#ffff00'
function line(g,colour,width,pts){
  g.strokeStyle=colour
  g.lineWidth=width
  g.beginPath()
  g.moveTo(...pts[0])
  for(let j=1;j<pts.length;j++)g.lineTo(...pts[j])
  g.stroke()
}
function fill(g,colour,pts){
  g.fillStyle=colour
  g.beginPath()
  g.moveTo(...pts[0])
  for(let j=1;j<pts.length;j++)g.lineTo(...pts[j])
  g.closePath()
  g.fill()
}
function message(g,text,x,z,tx,tz,w,h){
  g.save()
  g.transform(tx,tz,-tz,tx,x,z)
  g.font='900 100px Arial,sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=yellow
  g.scale(w/Math.max(1,g.measureText(text).width),h/72)
  g.fillText(text,0,4)
  g.restore()
}

// Preserve the narrow dark pavement along the west edge. It forks
// around the old kiosk and meets the zebra at the public toilets.
export function courtWalks(g,b,stone){
  if(!nearPuhiGate(b.cx,b.cz,b.size*.5+4))return
  g.save()
  g.lineJoin='round'
  g.lineCap='round'
  line(g,bitumenPath,1.975,approach)
  line(g,bitumenPath,1.997,gatePath)
  line(g,bitumenPath,1.74,[[1232.32,2005.54],[1235.91,2006.12],[1240.12,2006.96],[1242.935,2007.34]])
  fill(g,bitumenPath,[[1226.968,2046.195],[1228.44,2044.32],[1231.84,2045.09],[1229.45,2049.22],[1226.27,2048.12]])
  fill(g,stone,[[1237.10,2047.66],[1239.246,2048.253],[1238.554,2050.907],[1236.42,2050.25]])
  fill(g,bitumenPath,[[1227.6,2067.956],[1228.24,2064.54],[1229.73,2063.4],[1233.5,2063.6],[1233.6,2065.81],[1230.04,2066.037],[1228.7,2068.016]])
  fill(g,deck.tar,[[1210.61,2053.58],[1220.89,2056.164],[1219.653,2060.965],[1210.39,2061.465]])
  g.restore()
}

function westRows(g){
  // North and south rows in the lower car park. A single mobility
  // space and hatched transfer are visible beside the walking path.
  g.save()
  // The path only meets the south edge of the sealed court. Clear
  // the inferred path stripe through the transfer bay before painting.
  fill(g,deck.tar,[[1210.97,2069.33],[1205.57,2069.74],[1206.245,2060.7],
    [1213.794,2061.83],[1211.998,2065.43]])
  g.globalAlpha=.936
  for(const [x,z]of [[1194.23,2065.65],[1197.19,2065.95],[1200.16,2065.72],
    [1203.03,2065.28],[1206.072,2064.821]]){
    line(g,deck.roadWhite,.091,[[x,z],[x-1.504,z+4.863]])
  }
  for(const [x,z]of [[1193.42,2055.042],[1196.275,2054.758],[1199.22,2054.529]]){
    line(g,deck.roadWhite,.095,[[x,z],[x+2.3,z+4.286]])
  }
  line(g,deck.roadAmber,.11,[[1209.145,2069.44],[1210.793,2065.551],
    [1211.95,2065.359],[1210.91,2069.226],[1209.145,2069.44],[1211.95,2065.359]])
  line(g,deck.roadAmber,.094,[[1208.166,2065.772],[1206.627,2069.635]])
  mobilityStencil(g,1209.235,2066.114,.988,-.154,deck.roadAmber)
  g.restore()
}

function crossing(g){
  // The 2024 laser transect continues at street grade through this
  // crossing. Green and yellow squares flank worn white bars.
  g.save()
  g.transform(.966,.259,-.259,.966,1229.747,2047.08)
  const w=7.18
  g.fillStyle=white
  for(let j=0;j<9;j++)g.fillRect(.021+j*.839,-1.059,.348,2.118)
  for(const sign of [-1,1]){
    const y=sign*1.587-.59
    g.fillStyle=green
    g.fillRect(-.097,y,w+.163,1.18)
    g.fillStyle='#ffff6b'
    for(let j=0;j<21;j++)for(let k=j%2;k<3;k+=2){
      g.fillRect(j*(w/21),y+.398*k,w/21,.37)
    }
  }
  g.restore()
}

// The diagonal row shares the carriageway surface. Paint here uses
// the low road band. The separate western row uses the sealed mask.
export function courtMarkings(g,b){
  if(!nearPuhiGate(b.cx,b.cz,b.size*.5+4))return
  g.save()
  g.lineCap='butt'
  g.lineJoin='round'
  westRows(g)
  g.globalAlpha=.695
  line(g,yellow,.104,[[1247.718,1992.64],[1246.44,2000.258]])
  line(g,yellow,.115,[[1244.67,2010.91],[1242.85,2021.97]])
  line(g,yellow,.115,[[1241.01,2031.113],[1238.468,2041.88]])
  g.globalAlpha=.235
  for(const [x,z]of [[1245.917,2005.42],[1242.08,2026.755]]){
    message(g,'BUS PARKING ONLY',x,z,-.185,.983,8.24,.513)
  }
  g.globalAlpha=.378
  for(const [x,z,dx,dz]of [
    [1246.804,1996.844,4.193,3.846],[1246.323,1999.945,4.161,3.88],
    [1245.829,2003.876,4.021,3.999],[1244.989,2008.8,4.157,4.575],
    [1244.181,2013.539,3.917,4.621],[1243.587,2016.963,3.752,4.544],
    [1242.897,2020.73,3.604,4.575],[1242.239,2024.47,3.542,4.63],
    [1241.498,2028.219,3.482,4.595],[1240.746,2031.913,3.321,4.521],
    [1240.006,2035.471,3.273,4.482],[1239.304,2038.402,3.124,4.15]
  ])line(g,white,.082,[[x,z],[x+dx,z+dz]])
  g.globalAlpha=.934
  crossing(g)
  g.restore()
}
