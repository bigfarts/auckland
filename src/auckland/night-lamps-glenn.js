import {court,grafton,glennFrame,localPoint,stairs,stairHeight} from './university-glenn-plan.js'
import {groundAt} from './streetscape-height.js'

// Recessed white riser lamps on the Wynyard side, below the top rail.
// Set out on the actual treads, independently of the ground mesh.
function stairLamps(b,stair,x,side){
  const yaw=side*Math.PI*.5
  for(let flight=0;flight<2;flight++){
    const start=stair.v[flight*2],end=stair.v[flight*2+1]
    const n=stair.counts[flight]
    for(let k=0;k<3;k++){
      const j=2+k*5
      const z=start+(end-start)*(j+.5)/n
      const y=stairHeight(stair,start+(end-start)*(j+1)/n)+.558
      if(y>court-.118)continue
      b.at(x,y,z,yaw,()=>{
        const lip=(a,d,r,col,id='metal')=>b.pipe([0,0,a],[0,0,d],r,col,id,r,b.level?6:12)
        lip(-.018,.011,.087,0x909898)
        if(!b.level)lip(.009,.014,.071,0x374044)
        lip(.012,.017,.054,0xd5e6ff,'archBeacon')
        const p=b.worldPoint(0,0,.043)
        b.canopyLights.push([p.x,p.z,p.y,1.041,yaw-glennFrame[2],1,8])
      })
    }
  }
}

// On Grafton Road the facade and the lower forecourt use the street
// grid. The two lit bollards occupy their own places in the steel row.
function streetEntrance(b){
  const [u,v]=localPoint(0,0)
  b.at(u,0,v,glennFrame[2],()=>{
    for(let i=0;i<10;i++){
      const x=1874.314,z=-391.41+i*1.692
      const y=groundAt(b,x,z)
      const lit=i===5||i===8
      const post=(h,t,r,c,id='metal')=>b.pipe([x,y+h,z],[x,y+t,z],r,c,id,r,b.level?6:10)
      post(-.174,.821,.075,0x616666)
      post(.821,.859,.079,0x899093)
      if(lit){
        post(.859,.923,.073,0xffddb3,'archLantern')
        post(.923,.95,.079,0x555958)
        b.canopyLights.push([x,z,y+.887,.892,0,.155,7])
      }
      if(!b.level){
        post(-.043,.066,.082,0x4d5053)
        post(.786,.804,.076,0x9c9e9b)
      }
      b.hit(x,z,.154,.154)
    }
    // The canopy below the projecting office has narrow recessed
    // circular downlights, visible from the steps and upper landing.
    for(let i=0;i<4;i++)for(const x of [1877.396,1881.54]){
      const z=-374.11+i*4.452,y=40.154
      b.pipe([x,y,z],[x,y+.054,z],.153,0x393f40,'metal',.159,10)
      b.pipe([x,y-.011,z],[x,y,z],.101,0xe2e0cb,'archLantern',.101,10)
      b.canopyLights.push([x,z,y-.027,y-grafton[5][1],0,.207,3])
    }
  })
}

export function glennLights(b){
  if(b.level>=2)return
  b.canopyLights??=[]
  stairLamps(b,stairs[0],stairs[0].left,1)
  stairLamps(b,stairs[0],stairs[0].right,-1)
  stairLamps(b,stairs[1],stairs[1].right,-1)
  // Continuous cool-white strip tucked under the lawn's projecting cap.
  for(const side of [-1,1]){
    b.box(.4,30.038,-.035+side*10.909,14.567,.018,.019,0xaebeee,'archSign')
    b.box(.4+side*7.284,30.038,-.035,.021,.018,21.814,0xb0c3f2,'archSign')
  }
  streetEntrance(b)
}
