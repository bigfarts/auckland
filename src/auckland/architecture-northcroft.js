// The beds in way 625058995 have a low, nearly square stone rim
// and a clipped top. Keep both parts on the same absolute datum.
// See scripts/auckland/takapuna.md for the point measurements.
import {frame} from './architecture-frame.js'
import {sentinel} from './architecture-takapuna-plan.js'
import {pavilionSurvey} from './architecture-pavilion-plan.js'

const beds=new Map([
  [-165243322648,[[25.040,9.365,3.63,4.19,17.998],[24.552,-18.649,3.79,4.104,17.963]]],
  [-165243298821,[[22.206,-46.645,3.85,4.082,18.012]]]
])

export function northcroftBeds(b,m){
  const boxes=beds.get(m.id)
  if(!boxes)return
  const f=frame(b,sentinel.axis,0)
  for(const [x,z,w,d,y] of boxes){
    f.box(x,17.214,z,w,y-17.267,d,0x898680)
    f.box(x,y-.055,z,w+.063,.076,d+.063,0xd3d0c7)
    f.box(x,y+.019,z,w-.306,.014,d-.312,0x56493f)
    if(f.far)f.box(x,y+.024,z,w-.358,.717,d-.309,0x49563f,0x657852)
    else b.hit(...sentinel.point(x,z),w+.063,d+.063,-sentinel.axis[2])
  }
}

export function northcroftPlants(b,pot){
  const [x,z,a]=sentinel.axis
  if(Math.abs(b.cx-x)>b.size*.5+49||Math.abs(b.cz-z)>b.size*.5+63)return
  const sheet=b.region.at(x,z)
  if(!sheet?.b)return
  const tone=[.924,1.02,.794]
  for(const [id,boxes] of beds){
    const row=sheet.b.find(q=>q[0]===id)
    if(!row||!pavilionSurvey(row)?.awning?.glazed)continue
    for(const [u,v,w,d,y] of boxes){
      const du=(w-.245)/3,dv=(d-.28)/3
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const h=.762+.027*Math.cos(2.72*i+v+j*4)
        pot(b,sentinel.point(u+i*du,v+j*dv),y+.032,'hedge',h,du*.65,tone,-a,dv*.662)
      }
    }
    // Preserve the taller trunks in the regional forest and fill only
    // the gaps on the measured planted side of the boundary.
    const north=boxes.length===1
    const line=north?[-41.046,-18.304,28.52,29.19]:[-13.386,13.57,30.896,31.545]
    const [l,r,u,v]=line
    const n=Math.ceil((r-l)/1.64)
    for(let i=0;i<n;i++){
      const q=(i+.5)/n,t=l+q*(r-l)
      if(north?Math.abs(t+25.9)<1.64:Math.abs(t-11.5)<1.64)continue
      const p=sentinel.point(u+q*(v-u),t)
      if(!b.covers(...p))continue
      const h=(north?3.742:3.155)+.427*Math.sin(2.046*i)
      pot(b,p,b.ground(...p),'bush',h,1.037,tone,-a,1.331)
    }
  }
}
