import {parkingBay,parkingCells} from './architecture-open-bays.js'
import {eden,remuera,mary,birkenhead,teAtatu,panmure,fireCourt as fire} from './architecture-public-walk.js'
import {parkArches} from './monument-sites.js'
import {marketPaving} from './market-paving.js'
import {hub,activeHub} from './architecture-public-hub-plan.js'
import {paintApproaches} from './architecture-public-approaches.js'
import {balmoralFrame} from './streetscape-control-survey.js'
import {serviceCells,serviceRole} from './architecture-service-plan.js'
import {facilityApron} from './architecture-service-path.js'

// The source imagery resolves these broad sealed approaches. Fill the
// ground mask before the path, kerb and road layers so their surveyed edges
// remain continuous. The steps and landings are separate, raised surfaces.
function near(b,p,r){
  return Math.abs(b.cx-p.x)<r+b.size*.5&&Math.abs(b.cz-p.z)<r+b.size*.5
}
function local(g,p){
  g.save()
  g.transform(p.c,p.s,-p.s,p.c,p.x,p.z)
}
function concrete(g,left,start,w,d,cols,rows){
  g.fillStyle='#05c400'
  g.fillRect(left,start,w,d)
  g.fillStyle='#24c400'
  for(let i=1;i<cols;i++)g.fillRect(left+i*w/cols-.021,start,.042,d)
  for(let i=1;i<rows;i++)g.fillRect(left,start+i*d/rows-.021,w,.042)
}
function parish(g){
  // Drive-through forecourt follows the elliptical path in the 2024
  // orthophoto. Stay north of the grass verge and the Onewa Road kerb.
  const x=mary.x,z=mary.z
  g.save()
  g.translate(x,z)
  g.fillStyle='#00edff'
  g.fillRect(-17.656,-17.351,43.814,20.541)
  g.fillRect(-17.661,2.603,10.764,8.464)
  g.fillRect(12.869,2.603,11.146,10.782)
  g.fillRect(-14.695,9.121,6.004,4.215)
  g.fillRect(-13.621,12.723,5.653,2.38)
  g.fillRect(14.216,12.582,5.659,3.146)
  g.beginPath()
  for(let i=0;i<=36;i++){
    const t=i*Math.PI/36
    g.lineTo(2.04+15.94*Math.cos(t),12.879-10.601*Math.sin(t))
  }
  for(let i=36;i>=0;i--){
    const t=i*Math.PI/36
    g.lineTo(2.04+9.857*Math.cos(t),12.879-4.191*Math.sin(t))
  }
  g.closePath()
  g.fillStyle='#03c400';g.fill()
  concrete(g,-2.62,-.947,5.314,12.922,2,5)
  g.restore()
}

// Continue parking bays beneath the eaves and link facilities to paths
// over the existing terrain triangles. Index by 300 m cell before
// inspecting footprints to avoid extra house scans on unrelated streets.
function ancillaryPaving(g,b){
  const radius=b.size*.5+31
  for(let i=Math.floor((b.cx-radius)/300);i<=Math.floor((b.cx+radius)/300);i++)
    for(let j=Math.floor((b.cz-radius)/300);j<=Math.floor((b.cz+radius)/300);j++){
      if(!serviceCells.has(i*4096+j)&&!parkingCells.has(i*4096+j))continue
      for(const m of b.region.houses(b.cx,b.cz,radius)){
        const {id,r,s}=m
        const bay=parkingBay(m)
        if(bay){
          g.fillStyle='#04c400'
          g.beginPath()
          g.moveTo(...bay.ring[0])
          for(let k=1;k<4;k++)g.lineTo(...bay.ring[k])
          g.closePath()
          g.fill()
          continue
        }
        if(r[6]!==9)continue
        const kind=serviceRole(id)
        if(kind==='toilets'){facilityApron(g,m,b);continue}
        if(kind!=='carport')continue
        const p=r[1]
        g.fillStyle='#04c400'
        g.beginPath()
        g.moveTo(s.x+p[0]*.1,s.z+p[1]*.1)
        for(let k=2;k<p.length;k+=2)g.lineTo(s.x+p[k]*.1,s.z+p[k+1]*.1)
        g.closePath()
        g.fill()
      }
      return
    }
}

export function paintPublic(g,b){
  marketPaving(g,b)
  // Sealed approaches in the 2024–25 aerial, before the path and road
  // layers. Preserve the existing 3D street surface under each opening.
  for(const m of parkArches)if(near(b,m,m.reach)){
    g.save()
    g.transform(m.c,-m.s,m.s-m.c*m.shear,m.c+m.s*m.shear,m.x,m.z)
    if(m.wing){
      g.fillStyle='#00db00'
      g.fillRect(-7.295,-2.28,14.59,4.63)
      g.beginPath()
      for(const [a,v] of [[-7.24,2.22],[-4.72,4.95],[-1.73,6.33],[6.64,5.92],[7.18,3.42],[7.19,2.21]])
        g.lineTo(a,v)
      g.closePath()
      g.fill()
    }else{
      // Warm exposed mix, joints aligned to the reserve entrance.
      g.fillStyle='#1ae56b'
      g.fillRect(-1.146,-1.441,2.292,5.015)
    }
    g.restore()
  }
  if(b.level<2)ancillaryPaving(g,b)
  if(b.level<2||b.quality>0)paintApproaches(g,b)
  if(near(b,hub,14)&&activeHub(b.region)){
    // Former bowling club. The brighter, rising concrete strip runs
    // along both sets of doors, ending at the north stairs.
    local(g,hub)
    concrete(g,-8.382,-10.233,2.362,20.097,1,8)
    g.restore()
  }
  if(near(b,balmoralFrame,61)){
    local(g,balmoralFrame)
    // Paved median refuges between the divided Balmoral Road arms.
    // Extend behind the kerb so the surveyed seal clips both returns.
    concrete(g,-2.221,8.71,5.211,48.73,2,27)
    concrete(g,-3.826,-56.15,5.641,47.42,2,26)
    g.restore()
  }
  if(near(b,mary,41))parish(g)
  if(near(b,panmure,59)){
    local(g,panmure)
    concrete(g,-3.067,1.483,6.192,9.626,4,6)
    concrete(g,-7.678,6.314,4.622,4.798,3,3)
    concrete(g,9.507,-2.15,8.723,2.49,6,2)
    g.restore()
    local(g,{x:9246.45,z:4863.3,c:.965405643,s:.26075265})
    concrete(g,-16.207,3.436,31.827,1.862,17,1)
    g.fillStyle='#00edff'
    g.fillRect(-19.781,9.807,29.406,21.531)
    g.restore()
  }
  if(near(b,teAtatu,89)){
    local(g,teAtatu)
    concrete(g,-15.763,-.23,26.957,3.093,18,2)
    concrete(g,11.192,-2.176,34.067,4.922,23,3)
    concrete(g,-14.158,-46.161,3.384,45.967,2,23)
    concrete(g,44.182,-58.188,3.127,55.885,2,26)
    g.restore()
  }
  if(near(b,birkenhead,44)){
    local(g,birkenhead)
    concrete(g,-16.947,-2.137,12.941,8.925,7,5)
    g.translate(-27.82,2.54)
    g.rotate(.33338)
    // Alternately shaded bands lead from Hinemoa Street to Rawene Road.
    const n=21,w=46.636/n
    for(let i=0;i<n;i++){
      g.fillStyle=i%2?'#02c400':'#0ec400'
      g.fillRect(i*w,-2.731,w+.014,5.46)
    }
    g.restore()
  }
  if(near(b,eden,55)){
    local(g,eden)
    concrete(g,-2.722,-.067,5.533,7.238,2,3)
    concrete(g,5.703,-31.824,5.31,24.432,2,9)
    concrete(g,10.012,-48.163,1.482,16.408,1,7)
    g.restore()
  }
  if(near(b,remuera,23)){
    local(g,remuera)
    g.fillStyle='#00edff'
    g.fillRect(-14.017,-.227,28.728,6.734)
    g.fillRect(-4.881,-1.935,10.42,2.271)
    g.restore()
  }
  if(near(b,fire,37)){
    local(g,fire)
    concrete(g,-6.029,-.074,12.223,16.772,3,4)
    concrete(g,-21.753,2.783,15.98,4.682,6,2)
    concrete(g,-18.652,6.526,2.318,9.682,1,4)
    concrete(g,-27.156,-.611,5.983,13.759,2,5)
    g.restore()
  }
}
