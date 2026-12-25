// Estimate the low bed, pale backless seat and two groups of planting
// from the architect's elevation and the Auckland 2024–25 aerial.
import {axis,point,awateaPlan} from './architecture-awatea-plan.js'
import {groundAt} from './streetscape-height.js'

const y=8.926
const outline=[[1.36,-6.87],[1.73,-4.11],[6.39,-2.27],[5.44,-7.86],[2.45,-7.86]]
const seat=[3.64,-8.247]

export function awateaBeds(b,f){
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    const a=[x,y,z],c=[u,y,v]
    f.face(0x87553c,[x,8.36,z],[u,8.36,v],[u,y+.058,v],[x,y+.058,z])
    f.face(0x44342c,a,c,[3.91,y,-5.17])
    if(!f.coarse)f.line([x,y+.051,z],[u,y+.051,v],.051,0x794a36)
  }
  const [u,v]=seat,h=groundAt(b,...point(u,v))
  for(const x of [u-.67,u+.67]){
    const low=groundAt(b,...point(x,v))-.063
    f.box(x,low,v,.121,h+.393-low,.328,0xa9abac)
  }
  f.box(u,h+.345,v,1.96,.067,.438,0x999e9d)
  for(const i of [-1,0,1])f.box(u,h+.408,v+.155*i,2.17,.052,.142,0xbcbfbe,0xdad8d0)
  b.at(axis[0],0,axis[1],-axis[2],()=>{
    b.hit(u,v,2.17,.48)
    b.hit(3.14,-5.66,.22,.22)
    b.hit(20.18,-4.28,.19,.19)
  })
}

export function awateaPlants(b,pot){
  if(Math.abs(b.cx-8085)>b.size*.5+13||Math.abs(b.cz-11909)>b.size*.5+8)return
  if(!b.region.at(8085,11909)?.b?.some(awateaPlan))return
  const green=[.908,1.034,.859],lime=[1.12,1.21,.865]
  const bronze=[1.03,.788,.945],grey=[1.084,1.138,1.119]
  function plant(u,v,form,h,r,tint){
    const p=point(u,v),soil=u<8?y:groundAt(b,...p)
    pot(b,p,soil,form,h,r,tint,axis[2]+.47*u)
  }
  plant(3.14,-5.66,'verge',3.83,1.64,green)
  plant(20.18,-4.28,'verge',4.19,1.47,grey)
  for(const [k,[u,v]] of [[1.93,-6.74],[2.28,-5.6],[2.91,-6.99],[3.81,-4.08],
    [4.73,-5.04],[4.17,-6.29],[5.15,-6.79],[5.43,-4.06]].entries()){
    plant(u,v,k%2?'astelia':'flax',.858+.094*(k%4),.714,k%3?green:grey)
  }
  for(let j=0;j<8;j++){
    plant(2.64+.36*j,-7.506,'hebe',.418+.08*(j%2),.33,j<4?bronze:lime)
    plant(5.19+.121*j,-7.32+.63*j,'sedge',.556+.128*(j%3),.43,j%2?lime:green)
  }
  for(let j=0;j<12;j++){
    plant(11.18+.567*j,-8.26+.127*Math.sin(j),'hebe',
      .618+.247*Math.cos(.83*j),.569,j<4?bronze:lime)
  }
  for(let j=0;j<7;j++)for(let i=0;i<3;i++){
    plant(18.58+i*1.09+.286*Math.sin(3*j+i),-8.46+.874*j,
      i===1&&j%2?'astelia':i===2?'shrub':'sedge',.731+.129*((i+j)%4),.694,j%3?lime:green)
  }
}
