// The low strip in front of the recessed lobby is separate from the
// three small crowns between the steps, parking spaces and public road.
import {point,axis,kawana} from './architecture-kawana-plan.js'
import {groundAt} from './streetscape-height.js'

const l=39.97,r=47.28,t=7.96,d=9.59
const soil=u=>7.748-(u-l)*.026
export function kawanaBed(b,f){
  if(f.far)return
  const light=0xb2aba3,stone=0xaca89c,dirt=0x544839
  const path=[[r,t],[l,t],[l,d],[r,d]]
  for(let i=0;i<4;i++){
    const [x,z]=path[i],[u,v]=path[(i+1)%4]
    const a=soil(x),h=soil(u)
    f.face(stone,[x,6.971,z],[u,6.971,v],[u,h,v],[x,a,z])
    if(!f.coarse){
      f.line([x,a,z],[u,h,v],.082,light,.115)
      f.line([x,a-.211,z],[u,h-.211,v],.013,0x7a786d)
    }
  }
  f.face(dirt,[l,soil(l),t],[l,soil(l),d],[r,soil(r),d],[r,soil(r),t])
  b.at(axis[0],0,axis[1],-axis[2],()=>{
    b.hit((l+r)/2,(t+d)/2,r-l,d-t)
  })
}

export function kawanaPlants(b,pot){
  if(Math.abs(b.cx+583)>b.size*.5+14||Math.abs(b.cz+5506)>b.size*.5+7)return
  if(!b.region.at(-583,-5506)?.b?.some(kawana.unit))return
  const warm=[1.164,1.092,.861],pale=[1.138,1.183,.939],dark=[.972,1.008,.919]
  for(const [u,v,h,r] of [[42.03,3.39,2.32,.735],[47.09,3.5,2.56,.807],[59.14,4.01,2.91,.842]]){
    const p=point(u,v)
    pot(b,p,groundAt(b,...p),'verge',h,r,u<45?pale:dark,axis[2]+u)
  }
  // Low spreads are estimates from the edge of the 2024 orthophoto.
  for(let i=0;i<17;i++){
    const u=40.12+.91*i
    const v=3.44+.56*Math.cos(i*2.5)
    const p=point(u,v)
    pot(b,p,groundAt(b,...p),i%3?'sedge':'hebe',.337+.098*Math.cos(i),.475,
      i%4?warm:dark,axis[2]+i)
  }
  for(let j=0;j<2;j++)for(let i=0;i<10;i++){
    const u=l+.45+.691*i+.185*j,v=t+.421+.69*j+.072*Math.sin(4.5*i)
    const k=i+10*j
    pot(b,point(u,v),soil(u),k%4?'sedge':'astelia',.323+.091*Math.cos(k),.417,
      k%3?pale:warm,axis[2]+k*.71)
  }
}
