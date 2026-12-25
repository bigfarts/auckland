import {spencer,block,hall,deck} from './architecture-spencer-plan.js'
import {towerWall} from './architecture-tower-wall.js'

const pier=0xd5cdc1,concrete=0xbbb5aa,trim=0x60625d,bedTop=19.824
// Approximately 8 m centres. The end spans terminate at the measured
// wall, not a further bay. Upper relief is measured, glazing inferred.
const high=[[block[17][0],5.972],[11.61,13.899],[19.677,21.93],[27.842,30.004],[34.068,block[18][0]]]
const beds=[[15.47,21.274],[28.382,34.212]]

function bay(b,f,x,r,loading,index){
  const d=r-x,w=towerWall(b,spencer,[x,hall],[r,hall],concrete,trim)
  const [u,z]=spencer.point((x+r)*.5,hall)
  const base=f.far?19.318:b.ground(u,z)
  const a=loading?.842:.339,t=d-a
  w.fill(0,a,15.84,23.9)
  w.fill(t,d,15.84,23.9)
  w.window(a,t,15.84,loading?23.134:22.846,{top:23.9,sill:base+(loading?.108:.617),
    room:true,alcove:loading,depth:loading?.538:.244,lights:4,seed:191+index})
  if(loading){
    // A separate low hood over the service entrance, visible in the
    // survey immediately above the route endpoint.
    w.band(a-.113,t+.113,23.165,23.264,1.115,-.013,trim)
    if(!f.far)for(let y=base+.111;y<23.047;y+=.137)
      w.fill(a,t,y,y+.119,-.468,0x727673,'metal')
  }
  w.fill(0,.417,23.9,deck)
  w.fill(d-.417,d,23.9,deck)
  w.window(.417,d-.417,23.9,26.913,{top:deck,sill:24.951,lights:4,depth:.177,seed:127+index})
}

function island(f,l,r){
  const x=(l+r)*.5,d=r-l
  f.box(x,18.92,24.907,d,.841,2.918,0x928f83)
  f.box(x,19.743,24.907,d+.045,bedTop-19.743,2.96,concrete,0x635a52)
  f.box(x,18.92,26.802,d-1.069,.849,.938,0x928f83)
  f.box(x,19.743,26.828,d-1.028,bedTop-19.743,.864,concrete,0x635a52)
  if(f.far)f.box(x,bedTop,25.277,d-.188,.781,3.45,0x506247,0x687653)
}

export function spencerFront(b,f){
  for(const [i,[x,r]] of high.entries()){
    const w=towerWall(b,spencer,[x,hall],[r,hall],pier,trim)
    w.fill(0,r-x,15.692,deck)
    if(i<4)bay(b,f,r,high[i+1][0],i===2,i)
    const y=31.202
    f.box((x+r)*.5,deck,23.748,r-x,y-deck,.939,pier,concrete)
    f.box((x+r)*.5,y,23.748,r-x+.058,.07,.984,trim)
    if(i<4){
      const end=high[i+1][0]
      f.box((r+end)*.5,deck,23.959,end-r,29.371-deck,.32,pier,concrete)
    }
  }
  const x=high[0][0],r=high[4][1]
  f.box((x+r)*.5,23.869,23.66,r-x,.289,.976,concrete,pier,true)
  f.box((x+r)*.5,27.847,(24.17+hall)*.5,r-x,deck-27.847,24.17-hall,pier,concrete,true)
  for(const [l,r] of beds){
    island(f,l,r)
    if(!f.far)b.hit(...spencer.point((l+r)*.5,25.273),r-l-.37,3.593,-spencer.axis[2])
  }
  // The strip separating the western stalls is higher in its central
  // 5.5 m. The dense flat top is distinct from the parked cars.
  for(const [lo,hi,h] of [[1.791,9.135,20.11],[9.135,14.723,20.838],[14.723,22.176,19.954]]){
    const centre=(lo+hi)*.5
    f.box(-34.129,18.946,centre,1.162,h-19.011,hi-lo,0x8b8b83)
    f.box(-34.129,h-.066,centre,1.256,.066,hi-lo,concrete)
  }
  if(!f.far)b.hit(...spencer.point(-34.129,11.984),1.252,20.381,-spencer.axis[2])
}

export function spencerPlants(b,pot){
  const [x,z,a]=spencer.axis
  if(Math.abs(b.cx-x)>b.size*.5+46||Math.abs(b.cz-z)>b.size*.5+21)return
  if(!b.region.at(x,z)?.b?.some(spencer.unit))return
  for(const [l,r] of beds){
    const dx=(r-l-.09)/6
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      if(j===3&&(i===0||i===5))continue
      const u=l+.045+(i+.5)*dx,v=23.53+(j+.5)*.937
      const h=.765+.044*j+.066*Math.sin(u*2.316+j*4.13)
      const hue=[.935+.093*Math.sin(u),1.04,.855+.102*Math.sin(v)]
      pot(b,spencer.point(u,v),bedTop+.017,'hedge',h,dx*.619,hue,-a,.559)
    }
  }
}
