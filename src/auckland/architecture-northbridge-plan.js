// Akoranga Drive, Northcote. Four linked buildings form three
// orientations. The garden path runs under the end of Hauraki and
// behind its ground floor. The footways remain independent of the
// apartment outlines. See scripts/auckland/northbridge.md.
import {apartmentSite} from './architecture-apartment-site.js'

const degree=Math.PI/180
const root=[700.6,-6384.75,-35.71*degree]
function axes([u,v,yaw]){
  const a=yaw*degree,c=Math.cos(a),s=Math.sin(a)
  const local=([x,z])=>[u+x*c-z*s,v+x*s+z*c]
  const line=(x,y)=>(y-v-x*s)/c
  const [x,z,b]=root,C=Math.cos(b),S=Math.sin(b)
  const axis=[x+u*C-v*S,z+u*S+v*C,b+a]
  const point=([l,r])=>[axis[0]+l*Math.cos(b+a)-r*Math.sin(b+a),axis[1]+l*Math.sin(b+a)+r*Math.cos(b+a)]
  return {axis,local,line,point}
}
export const end=axes([1.59,-41.04,-7.8])
export const main=axes([0,0,0])
export const turn=axes([.1,38.07,-6.5])

const rect=(l,r,t,d)=>[[l,t],[l,d],[r,d],[r,t]]
const cross=(a,x,v)=>a.local([x,a.line(x,v)])
const seam=-40.9,change=35.25
const toe=x=>[x,end.line(x,seam)]
const E=[[.93,-50.31],[.93,-27.92],[-3.16,-27.92],[-3.16,-19.28],[.93,-19.28],
  toe(.93),toe(16.23),[16.23,-42.9],[14.83,-42.9],[14.83,-50.31]]
const low=cross(end,.93,seam)[0],high=cross(end,16.23,seam)[0]
const F=[[low,seam],[low,-30.01],[-1.61,-30.01],[-1.61,-21.23],[low,-21.23],
  [low,0],[high,0],[high,seam]]
const G=[[low,0],[low,20.63],[-1.41,20.63],[-1.41,29.57],[low,29.57],
  [low,change],cross(turn,1.53,change),turn.local([1.53,15.68]),turn.local([14.03,15.68]),
  cross(turn,14.03,change),[18.06,change],[18.06,8.25],[16.51,8.25],[16.51,0]]
const H=rect(-39.48,-5.76,1.51,14.58)
const wall=(shape,local)=>shape.map(local)
const group=(id,name,base,levels,eave,peak,coords,outline,upper,lift,walks)=>({
  id,name,base,levels,eave,peak,coords,outline,upper,lift,tone:0xdcdcd9,
  trace:wall(outline,coords.local),
  tiers:[[eave,wall(upper,coords.local)],[lift[4],wall(rect(...lift),coords.local)]],
  walks:walks.map(poly=>wall(poly,coords.local))
})
const units=[
  group(-832516648,'Endeavour',24.77,3,34.94,36.44,end,E,E,
    [-3.16,1.91,-27.92,-19.28,35.72],
    [rect(-1.1,1.32,-19.16,-15.93),rect(-1.2,1.14,-5.31,-2.14),rect(8.72,13.06,-53.55,-50.18),
      [[14.69,-49.91],[14.69,-42.74],[16.11,-42.74],[16.11,2.45],[19.39,2.91],[19.39,-49.91]]]),
  group(-1088754398,'Fernlea',24.77,3,34.98,35.86,main,F,F,
    [-1.61,3.92,-30.01,-21.23,35.86],[rect(-.15,2.78,-21.24,-17.97),rect(17.84,21.48,-41.1,.09)]),
  group(-1088754399,'Gardenia',24.77,5,41.28,42.88,main,G,G,
    [-1.41,3.64,20.63,29.57,41.96],[rect(-5.91,2.74,29.57,35.39),
      [[16.42,-.14],[16.42,9.16],[17.94,9.16],[17.94,35.07],[12.94,35.07],
        [14.91,54.02],[21.77,54.02],[21.77,-.14]]]),
  group(-1088754400,'Hauraki',24.77,5,41.28,41.96,turn,H,rect(-40.52,1.53,.47,16.05),
    [-16.91,-8.12,15.7,20.89,41.96],
    [rect(-5.87,1.68,-3.041,16.36),rect(-31.93,-2.61,14.45,17.74),rect(-20.96,-7.56,16.1,21.53),
      rect(-33.21,-30.05,-1.34,1.71),rect(-9.48,-5.74,.567,1.71)])
]
units[0].tiers.push([36.44,wall([[.72,-8.85],toe(.72),toe(16.87),[16.87,-8.85]],end.local)])
units[2].tiers.push([42.88,wall(rect(1.56,15.1,-3.01,16.62),turn.local)])

export const northbridge=apartmentSite({
  i:0,j:-6,axis:root,stamp:2705299770,counts:[75868,100380],units,
  routes:[
    [665354875,1875129611],[1105388769,2763711281],[1105388756,326209326],
    [1132349746,232182216],[1132349747,2499767976],[1132349748,1000322636],
    [1135022997,1065288298],[1135022998,4092542288],[1135022999,585114817],
    [1135023000,827125400],[1135023001,2972402770],[1137741848,1566988676],
    [1416702674,3071701019],[1422603819,1575787484],[1422603820,2885561897],
    [1422605487,2901809233],[1422605488,3254588381],[1422605489,1449642571],
    [665354876,1125480010],[1486421052,3250909860]
  ],
  former:[
    [3868743,301866460,3231427235,[128,22,2613823413]],
    [3868742,4279087832,170410759,[45294,338,3094790682]],
    [3868744,15009882,896825352,[45632,22,2728573221]],
    // Ground and shrubs beside Endeavour. No class 6 returns.
    [3868745,3000036722,765644891,[45654,62,2080149351]],
    [3868746,740438803,894725709,[45716,316,4126830810]],
    [3868748,2268712968,2759840159,[46338,22,3724965632]],
    [3868749,80169679,4127047267,81649783,[46360,48,1604498753]],
    [3881971,3975535722,1752932627,2518790475,[61630,182,2762171444]],
    [3882986,1597356556,2394634439,[65941,22,719694951]],
    [3882987,570425527,634815862,[65963,54,1094673745]],
    [3883002,1866228989,2106173630,[68071,162,898985658]],
    [3883399,2651494227,1854372000,[70126,22,3880471440]],
    [3883400,2389458209,481310642,[70148,54,2514593581]],
    [-164245067651,915153648,3408152388,[75017,43,2944880602]]
  ]
})
