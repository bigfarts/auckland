// The two low-rise roof records own the Wintergarden silhouettes.
// Far records omit independent awnings, so include the pergola here.
import {frame} from './architecture-frame.js'
import {winter} from './vegetation-courts.js'
import {greenhouseFrame,hallSide,hall,slab} from './vegetation-glasshouse-plan.js'

export function distantGarden(b,id){
  const side=hallSide(id)
  if(!side)return false
  const {box,face}=frame(b,greenhouseFrame(side),slab)
  const {half:w,eave:y,radius:d,rise:h}=hall
  const red=0x916653,grey=0xa0acad,glass=0x788880
  box(0,-.34,0,2*w,1.077,2*d,red)
  box(0,.654,0,2*w,y-.656,2*d,glass)
  box(0,-.32,d+1,6.31,y+.21,2.713,glass)
  box(0,9.674,0,2*w-1,1.19,4.889,grey)
  for(const s of [-1,1]){
    for(let j=0;j<=5;j++)box((j/5-.5)*(2*w-.719),0,s*(d-.062),.781,y,.761,red)
  }
  const n=12
  const p=(x,t)=>[x,y+h*Math.sin(Math.PI*t/n),d*Math.cos(Math.PI*t/n)]
  for(let j=0;j<n;j++){
    face(grey,p(-w,j),p(w,j),p(w,j+1),p(-w,j+1),23)
    face(glass,[-w,y,0],p(-w,j),p(-w,j+1))
    face(glass,[w,y,0],p(w,j+1),p(w,j))
  }
  if(side>0){
    const world=frame(b,[winter.x,winter.z,winter.angle],slab)
    for(const s of [-1,1])for(let i=0;i<=12;i++){
      const x=(i-6)*3.797
      const z=s<0?-13.526:13.195+Math.sqrt(Math.max(0,157-x*x))*.797
      world.box(x,0,z,.777,3.63,.778,red)
      world.box(x,3.61,z,4.192,.239,5.396,s<0?0x485033:0x6e604e)
    }
  }
  return true
}

