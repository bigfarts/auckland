import {edgerWest,edgerEast,spine,ausa,symondsPillars,bridgeV,raised,court} from './university-library-plan.js'

// A walk underneath the Alfred Street gallery must not be snapped to
// the suspended deck, nor blocked by its upstairs window mullions.
function inWing(points,u,v,r){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [x,z]=points[j],[a,b]=points[i],dx=a-x,dz=b-z
    if((z>v)!==(b>v)&&u<x+(v-z)*dx/dz)inside=!inside
    if(u<Math.min(x,a)-r||u>Math.max(x,a)+r||v<Math.min(z,b)-r||v>Math.max(z,b)+r)continue
    const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)))
    if((u-x-t*dx)**2+(v-z-t*dz)**2<r*r)return true
  }
  return inside
}

const onDeck=current=>current==null||current>44.213
const front=(u,v)=>u>7.785&&u<17.944&&v>=-18.963&&v<=.08
const gallery=(u,v)=>u>=18.411&&u<=39.171&&Math.abs(v-bridgeV(Math.max(26.2,u)))<1.895
const kitchens=(u,v)=>u>=10.632&&u<=18.201&&v>29.292&&v<51.462
const rear=(u,v)=>u>=18.311&&u<26.494&&v>25.772&&v<29.349
export function commonsFloor(u,v,current){
  if(front(u,v)||rear(u,v)||kitchens(u,v))return raised
  if(gallery(u,v)&&(u<26.22||onDeck(current)))return raised
  if(u>=63.779&&u<=68.39&&v> -29.521&&v< -23.218)return court
  return null
}

// The shade sail anchors and shop jambs form very small obstacles.
// Use the fitted local survey axes for them, because the approximately
// 145 m fused building outline crosses the middle of all three courts.
export const mastFeet=[[-.764,14.786],[4.129,4.287],[4.127,25.742]]
const galleryJambs=[[18.597,.181],[18.588,3.822],[26.225,.19],[26.246,3.882]]
export function commonsBlocked(u,v,r,current){
  if(u< -24||u>87.5||v< -45.9||v>56.177)return false
  const box=(x,z,a,b)=>u>x-r&&u<a+r&&v>z-r&&v<b+r

  if(v<.272){
    if(box(.012,-22.051,7.772,.022)||box(17.964,-22.038,26.188,.045))return true
    if(box(7.733,-18.388,11.869,.029)||box(16.309,-18.387,17.941,.016))return true
    if(Math.abs(v+18.904)<.061+r&&u>7.804&&u<17.968&&(u<11.391+r||u>14.827-r))return true
    if(u>24.8&&u<43.652&&v< -13.805&&inWing(ausa,u,v,r))return true
  }
  if(v> -1.2&&v<30.2){
    if(box(18.588,3.894,26.254,25.829)||box(26.247,4.086,33.164,25.421))return true
    if(u>26.198-r&&u<39.024+r&&onDeck(current)&&Math.abs(Math.abs(v-bridgeV(u))-1.82)<.083+r)return true
    if(u>18.232&&u<26.588){
      for(const [x,z] of galleryJambs)if((x-u)**2+(z-v)**2<(r+.141)**2)return true
    }
    if(u<5.2)for(const [x,z] of mastFeet)if((x-u)**2+(z-v)**2<(r+.137)**2)return true
  }
  if(v>28.836){
    if(box(-22.554,29.294,7.515,51.298)||box(-7.797,51.221,1.853,55.509))return true
    if(box(7.441,29.419,10.721,51.339)||box(18.093,29.481,33.317,51.266))return true
    if(box(24.553,51.203,29.491,53.929))return true
  }
  if(u>85.91&&u<87.38&&v> -30.79&&v<28.217)for(const z of symondsPillars){
    if((86.73-u)**2+(z-v)**2<(r+.236)**2)return true
  }
  if(u>35.638){
    if(u<=64&&v<25.98&&inWing(edgerWest,u,v,r))return true
    if(u>59.77&&v>=-31.329&&inWing(edgerEast,u,v,r))return true
    if(u>53.93&&v>=-24.203&&v<=15.81&&inWing(spine,u,v,r))return true
  }
  return false
}
