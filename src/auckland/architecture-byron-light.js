import {localVolumes} from './university-volumes.js'
import {byron,byronOffice,origin,run,crest,eave,turn,lip,heel,ridge,valley} from './architecture-byron-plan.js'

const {terrace,parapet,roof,peak}=byron
const body=[
  [[[40.653,0],[40.566,-34.225],[.95,-34.523],[-.705,0]],14.39,terrace],
  [5.472,-27.37,28.498,0,terrace,parapet],
  [28.498,-27.37,36.047,-16.106,terrace,48.162],
  [28.498,-16.106,36.047,-7.567,terrace,40.922],
  [28.498,-7.567,36.047,0,terrace,33.903],
  [8.289,-18.282,22.072,-9.1,roof,peak],
  [12.56,-24.359,25.35,-18.228,roof,74.673],
  [origin,lip,origin+4*run,12.898,22.592,22.946]
]

// Include only the opaque parts of the entry shelter. The folded
// sheet rises to the ridge and lets daylight through the glazed hip.
// Keep each slope a thin skin, so the wavefront can travel beneath it.
const half=run*.5
for(let i=0;i<4;i++){
  const x=origin+(i+.5)*run
  for(const sign of [-1,1])for(let j=0;j<3;j++){
    const k=j/3,t=(j+1)/3
    const a=x+half*k*sign,b=x+half*t*sign
    const z=turn+(lip-turn)*k,v=turn+(lip-turn)*t
    const u=heel+(valley-heel)*k,w=heel+(valley-heel)*t
    const y=crest+(eave-crest)*(k+t)*.5
    body.push([[[a,u],[a,z],[b,v],[b,w]],y-.125,y+.051])
    // The low edge stops halfway to the lobby. Each rear triangle
    // climbs back to the roof line rather than shading the upper wall.
    const end=x+half*sign
    const rear=[[a,u],[b,w]]
    if(j<2)rear.push([end,w])
    rear.push([end,u])
    body.push([rear,y-.125,y+.051])
  }
  body.push([x-half,0,x+half,heel,crest-.125,ridge+.051])
}
const volumes=localVolumes(byron.axis,body)
export function byronVolumes(r){
  return byronOffice(r)?volumes:undefined
}
