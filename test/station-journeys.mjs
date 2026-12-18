// node test/station-journeys.mjs
// Continuous walks across every join on a route. The eye retains the
// last real floor at intersections, including when entering a chamber
// with a street or a second deck directly overhead.
import assert from 'node:assert/strict'
import {stations,groundPoint} from '../src/auckland/station-index.js'
import {stationFloor,stationBlocked} from '../src/auckland/station-walk.js'
import {stairPoint,stairLength} from '../src/auckland/station-manukau-access.js'

let samples=0,walks=0
function journey(name,label,points,first,last,order=0){
  const s=stations.get(name)[order]
  for(const reverse of [false,true]){
    const path=reverse?[...points].reverse():points
    const id=name+' '+label+(reverse?' inbound':' outbound')
    let height=reverse?last:first
    for(let i=1;i<path.length;i++){
      const [u,v]=path[i-1],[l,r]=path[i]
      const n=Math.ceil(Math.hypot(l-u,r-v)/.114)
      for(let j=0;j<=n;j++){
        const t=j/n,a=u+(l-u)*t,b=v+(r-v)*t
        const [x,z]=groundPoint(s,a,b)
        const y=stationFloor(x,z,height)
        const blocked=stationBlocked(x,z,height)
        if(y==null||Math.abs(y-height)>.333||blocked){
          assert.fail(id+' at '+a.toFixed(2)+', '+b.toFixed(2)+
            ' from '+height+' to '+y+(blocked?' (blocked)':''))
        }
        height=y
        samples++
      }
    }
    assert.ok(Math.abs(height-(reverse?first:last))<.304,id+' arrival')
    walks++
  }
}

// From either side of the Manukau trench, pass the ticket gates, use
// either stair or escalator, then continue to each of the three doors.
for(const lane of [-3.411,-.881,.881,3.411]){
  const paid=[
    stairPoint(-9.211,0),stairPoint(-4.384,0),stairPoint(-.611,lane),
    stairPoint(stairLength+.54,lane),stairPoint(stairLength+2.144,lane)
  ]
  const exits=[
    [[115.337,-11.433],[113.263,-16.216],[113.316,-27.83]],
    [[117.53,-3.553],[122.591,-3.244],[131.75,-2.34]],
    [[117.183,1.121],[113.322,6.521],[107.143,7.032],[103.962,10.315],
      [101.378,12.11],[94.081,12.582],[79.054,6.633],[56.55,5.62],[51.947,5.432]]
  ]
  for(const side of [1,2]){
    const start=side===1?[[83.764,11.764],[88.51,11.89],[91.101,11.221]]:
      [[82.672,.48],[88.51,.495],[90.518,.337]]
    for(const [i,path] of exits.entries()){
      const label='platform '+side+', lane '+lane+', exit '+i
      journey('Manukau',label,start.concat(paid,path),23.081,[28.82,28.82,30.1][i])
    }
  }
}

console.log(walks+' station journeys, '+samples+' continuous walk samples')
