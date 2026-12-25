// Lloyd Elsmore Park. Roof envelopes and camera checks in
// scripts/auckland/dugouts.md. Local V increases away from the pitch.
import {countedPlan} from './architecture-counted-floors.js'

const sites=[
  {
    source:[4063081,[696,10548,720,10578,699,10594,675,10564],104,23,23,8431029,9,1,0],
    outline:[695,10552,713,10580,688,10596,669,10568],kind:11,levels:1,wall:21,peak:25,
    span:[777,22,1887410717,7378083],axis:[13270.391,5856.565,0.99012986],
    half:1.68,depth:3.06,crown:12.89,back:2.44,tone:0xabb9c4,panel:[0x989c98,0x989c98]
  },
  {
    source:[4063082,[648,10466,688,10526,664,10543,623,10482],103,25,25,11122871,9,1,0],
    outline:[645,10476,680,10528,654,10545,619,10493],kind:11,levels:1,wall:22,peak:26,
    span:[799,22,3937168979,9938597],axis:[13266.222,5850.211,0.99012986],
    half:3.15,depth:3.06,crown:12.90,back:2.44,tone:0xafbec8,panel:[0x414b51,0x414b51]
  },
  {
    source:[4063088,[731,10600,768,10654,744,10671,707,10617],103,26,26,9742524,9,1,0],
    outline:[727,10601,762,10654,737,10671,702,10618],kind:11,levels:1,wall:22,peak:26,
    span:[873,22,1959520112,8623786],axis:[13274.467,5862.777,0.99012986],
    half:3.18,depth:3.06,crown:12.90,back:2.44,tone:0xb0bec8,panel:[0x414b51,0x414b51]
  },
  {
    source:[4063767,[1998,9693,2017,9721,1992,9738,1973,9710],105,23,23,7700895,9,1,0],
    outline:[1990,9743,1971,9715,1996,9699,2014,9727],kind:11,levels:1,wall:20,peak:24,
    span:[4516,22,438768217,6911379],axis:[13398.034,5772.867,-2.15149805],
    half:1.68,depth:2.93,crown:12.95,back:2.74,tone:0x9ea6af,panel:[0x989c98,0x989c98]
  },
  {
    source:[4063809,[2035,9751,2068,9795,2047,9811,2014,9767],104,25,25,8555689,9,1,0],
    outline:[2039,9818,2004,9764,2029,9747,2065,9801],kind:11,levels:1,wall:21,peak:25,
    span:[4749,22,3824495026,7634586],axis:[13402.133,5779.112,-2.15149805],
    half:3.21,depth:3.06,crown:12.93,back:2.74,tone:0xa5acb5,panel:[0x880f08,0x17191c]
  },
  {
    source:[4063810,[1950,9623,1988,9671,1968,9687,1931,9638],105,24,24,10001584,9,1,0],
    outline:[1955,9691,1921,9639,1947,9622,1981,9674],kind:11,levels:1,wall:20,peak:24,
    span:[4771,22,2811537447,8882846],axis:[13393.849,5766.488,-2.15149805],
    half:3.1,depth:3.06,crown:12.93,back:2.74,tone:0x9da5ae,panel:[0x880f08,0x17191c]
  },
]
export const dugoutPages={'11_4':{size:[152312,199338],sites}}
const signatures=new Map()
for(const site of sites)signatures.set(site.source[0],{
  site,keys:[site.source[5],site.span[3]].map(tone=>JSON.stringify(countedPlan(site,tone)))
})
export function dugoutPlan(r){
  const q=signatures.get(r[0])
  if(q?.keys.includes(JSON.stringify(r)))return q.site
}
