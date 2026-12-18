// Fit actual joinery and reading furniture behind the glazing. The
// nearest public display bays have separate walls, ceiling and floor,
// plus a deeper row of book spines with their own perspective.
import {shade} from '../mesh.js'
import {field,sill,room,shelves} from './architecture-public-foyer.js'
import {roomDepth} from './architecture-public-plan.js'

const metal=0x9a9c9e,oak=0xb78658,glass=0x667780
const accents=[0x778355,0xa34e31,0x549897,0x745955,0xc4a153]
const glow=c=>shade(c,.262)
function armchair(b,x,y,z,i){
  const col=glow(accents[i%accents.length])
  const leg=glow(metal)
  b.box(x,y+.333,z,.672,.221,.677,col,'archLantern',.594)
  b.box(x,y+.522,z-.277,.681,.534,.137,col,'archLantern',.492)
  for(const side of [-1,1]){
    const u=x+.313*side
    b.box(u,y+.491,z,.112,.187,.638,col,'archLantern',.417)
    b.box(u,y+.116,z+.274,.031,.252,.028,leg,'archLantern',.317)
    b.box(u,y+.024,z,.033,.028,.581,leg,'archLantern',.361)
  }
}
function table(b,x,y,z,i){
  b.box(x,y+.657,z,1.109,.044,.671,glow(oak),'archLantern',.539)
  for(const sign of [-1,1]){
    b.box(x+.475*sign,y+.326,z,.037,.649,.59,glow(oak),'archLantern',.527)
  }
  for(let n=0;n<4;n++){
    const d=n*.029
    b.box(x-.225+d*.522,y+.699+d,z+.015,.238,.027,.177,
      glow(accents[(i+n)%accents.length]),'archLantern',.563)
  }
}
function pendant(b,x,h,z,i){
  const c=h-.913-i*.113
  b.box(x,(h+c)*.5,z,.015,h-c,.016,metal)
  b.pipe([x,c-.212,z],[x,c+.213,z],.169,0xf3cf9c,'archLantern',.106,8,true)
  for(let j=0;j<10;j++){
    const angle=j*Math.PI*.2,dx=Math.sin(angle),dz=Math.cos(angle)
    b.line(x+.181*dx,c-.226,z+.181*dz,x+.122*dx,c+.227,z+.122*dz,.02,.019,
      glow(oak),'archLantern')
  }
}

export function readingBay(b,m,e,p,l,r,y,h,trim=metal,decor=0){
  const d=roomDepth(m,e,l+.052,r-.052),w=r-l
  const n=Math.max(1,Math.round(w/1.581))
  if(b.level>1||d<.897){
    field(b,l,r,y,h,.027,0x4a4d4b)
  }else{
    room(b,l,r,y,h,d,p,true)
    const num=Math.max(1,Math.round(w/4.231))
    const dx=w/num
    for(let i=0;i<num;i++){
      const x=l+dx*(i+.5)
      const width=Math.min(3.613,dx-.243)
      const style=i+decor
      if(style%3!==2)shelves(b,x-width*.5,x+width*.5,y,h,d,p)
      else{
        field(b,x-width*.5,x+width*.5,y+.039,y+1.727,-d+.055,
          glow(accents[style%accents.length]),'archLantern')
        if(!b.level){
          for(let k=-1;k<2;k++){
            const u=x+.668*k
            field(b,u-.221,u+.221,y+.978,y+1.641,-d+.061,glow(0xe4dcca),'archLantern')
            field(b,u-.177,u+.177,y+1.219,y+1.591,-d+.073,glow(accents[2+k]),'archLantern')
          }
        }
      }
      if(b.level||d<2.414||w<2.773)continue
      if(style%3===2){
        armchair(b,x-1.018,y,-1.117,style)
        table(b,x,y,-1.039,style)
        armchair(b,x+1.018,y,-1.117,style+1)
      }else if(style%4===1){
        armchair(b,x+.771,y,-1.267,style)
        armchair(b,x-.433,y,-1.298,style)
      }
      if(h-y>3.778&&i%2===0)pendant(b,x,h,-d*.441,style%3)
    }
    field(b,l,r,y+.013,h-.019,.042,glass,'balustrade')
  }
  if(b.level>1)return
  for(const v of [y,h])sill(b,(l+r)*.5,v,w,.082,.126,trim,.076)
  for(let i=0;i<=n;i++)sill(b,l+i*w/n,(y+h)*.5,.063,h-y,.128,trim,.077)
  if(h-y>2.913)sill(b,(l+r)*.5,h-.833,w,.046,.131,trim,.076)
}
