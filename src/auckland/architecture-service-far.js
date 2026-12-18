// Narrow replacement for the historic canopy-height roofs in surveyed
// amenity blocks. Each page is keyed by its native vertex/index counts
// and each address by FID, first vertex, length and packed XYZ checksum.
import {serviceHeights} from './architecture-service-heights.js'
import {applyOutbuilding} from './architecture-service-use.js'
import {shapeHash} from './architecture-clearance.js'

const former={
  '-14_12':[13273,17643,[3651012,8359,54,2845240457]],
  '-15_-4':[24450,32100,[2700036,9162,54,1705091281]],
  '-16_17':[358,480,[-986596187,198,50,3871987731]],
  '-1_-2':[141776,185676,[-339841321,140108,102,966889555]],
  '-1_0':[265315,348513,[3990239,238789,54,745226009]],
  '-2_0':[228707,301659,[4001173,156324,50,2178317097]],
  '-2_32':[7125,9549,[-1087098333,6508,54,1871285779]],
  '-3_0':[118354,156414,[-614275384,112131,54,2087990499]],
  '-3_6':[188230,248016,[-562115586,181573,54,1173813781]],
  '-4_0':[222962,294186,[-508148627,219556,54,2089187345]],
  '-5_-7':[119476,158670,[3814096,810,54,3660804465]],
  '-6_-8':[138551,181677,[3870341,87377,54,4143208397]],
  '-8_0':[223866,294174,[-1296813822,219236,54,2131824969]],
  '0_-1':[89236,118104,[-480350670,85306,54,2095560809],
    [-814025413,85663,50,1752847821],
    [-1091972897,87163,50,2386431795]],
  '0_-2':[43698,62178,[-355450484,33548,138,1680836734],
    [-1137191828,38617,54,447240697]],
  '0_-4':[11580,15126,[3834304,50,50,2475286407]],
  '11_13':[74858,97032,[-557922945,72157,50,3790056659]],
  '12_1':[18152,23928,[-1111237328,17640,121,4130758549]],
  '14_22':[49674,66144,[-1099940858,47470,110,2551963972]],
  '1_-1':[60697,84675,[-825077149,57597,54,1816204913],
    [-1343431861,58724,54,790313307]],
  '1_-10':[77313,101811,[-979782933,76218,99,2222788903]],
  '1_1':[107347,140517,[-1186688036,105390,50,1522536915]],
  '2_3':[62472,81594,[3984994,21766,54,3114408079]],
  '34_8':[58,78,[5064427,0,58,569775513]],
  '3_-3':[200234,263274,[-339843396,196517,112,3559413836]],
  '6_12':[117071,154791,[-988983630,111230,54,2716075901]],
  '6_8':[150560,199872,[-1513400083,147425,149,3398296144]],
  '7_3':[99684,131862,[-1070461520,96206,54,1879704629]],
  '8_11':[267078,348738,[-958530759,259586,54,3977176391]],
  '9_1':[123753,163311,[-612372959,105272,58,360500211],
    [-897409607,105560,54,122448929]]
}

// Recover the original decimetre outline from tagged wall corners.
// Only ground-storey quads with a common plinth may contribute a point.
// The 1/32 m packing grid resolves every corner of the 10 cm survey.
function outline(p,n,first,count,base){
  const value=(axis,k)=>(p[axis*n+k]|p[(axis+1)*n+k]<<8)<<16>>16
  const sample=(axis,k)=>Math.round(value(axis,k)*.3125)+6000
  const floor=Math.round((base-68.6)*3.2)
  const points=[]
  for(let k=first;k<=first+count-4;k++){
    const f=p[11*n+k]
    if(f<128||f>=160||p[11*n+k+1]!==f+32||
       p[11*n+k+2]!==f+96||p[11*n+k+3]!==f+64)continue
    if(value(2,k)!==floor||value(2,k+1)!==floor)continue
    points.push(sample(0,k),sample(4,k))
  }
  return points
}

export function serviceOutlook(i,j,p,n,len,prior){
  const page=former[i+'_'+j]
  if(!page||page[0]!==n||page[1]!==len)return prior
  let rows=prior
  for(let k=2;k<page.length;k++){
    const [id,first,count,crc]=page[k],h=serviceHeights.get(id)
    if(!h||shapeHash(p,n,first,count)!==crc)continue
    const end=first+count
    if(prior?.some(q=>first<q.end&&end>q.first))continue
    const ring=outline(p,n,first,count,h[0])
    if(ring.length<6)continue
    const roof=p[8*n+first]<<16|p[9*n+first]<<8|p[10*n+first]
    const r=[id,ring,h[0],h[1],h[2],roof,9,1,2]
    applyOutbuilding(r)
    if(r[3]!==h[3]||r[4]!==h[4])continue
    // Keep the stored roof paint and avoid inventing windows or shops.
    r[9]=[0x878583,0,10]
    if(rows===prior)rows=prior?prior.slice():[]
    rows.push({first,end,r})
  }
  if(prior&&rows!==prior)rows.sort((a,b)=>a.first-b.first)
  return rows
}
