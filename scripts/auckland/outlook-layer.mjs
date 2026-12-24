// Keep the offline packer and the footprint audit on one selection rule.
import {landmark} from '../../src/auckland/architecture-landmarks.js'

export function outlookLayer({id,r,x,z,a,b,c,d}){
  if(id===3972670||id===-1041821932||id===3951925||id===3951926)return 'grouped'
  if(landmark(x,z,id)||r[3]>220||r[10]?.some(p=>p[0]>220))return 'skyline'
  if(r[6]===11||r[6]===13)return 'canopy'
  if((c-a)*(d-b)<18)return 'small'
  return 'town'
}
