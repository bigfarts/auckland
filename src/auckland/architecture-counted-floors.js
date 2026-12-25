// © OpenStreetMap contributors (ODbL 1.0), LINZ, Auckland 2024 LiDAR
// (CC BY 4.0). Evidence and limits in scripts/auckland/counted-floors.md.
import {smallHomePages} from './architecture-small-homes.js'

export const countedPages={
  '-6_4':{size:[200357,265401],sites:[
    {"source":[-1364969204,[1133,10316,1188,10312,1194,10390,1139,10394],251,52,80,7897474,9,1,2,"",[],[],[343,56,28,4,69,-26]],"kind":1,"levels":2,"wall":64,"period":"modern","tone":6316641,"facade":[6316641,83,12],"span":[194711,61,365337857,7173751]},
    {"source":[-1364969205,[1296,10286,1304,10366,1244,10372,1236,10292],251,52,75,10396064,9,1,2,"",[],[],[337,57,24,33,86,-30]],"kind":1,"levels":2,"wall":59,"period":"modern","tone":5396310,"facade":[5396310,190,12],"span":[194772,61,3335484907,9211790]},
  ]},
  '2_-6':{size:[199327,261681],sites:[
    {"source":[-816877009,[1838,6736,1901,6699,1924,6736,1861,6774],312,52,62,5989996,9,1,3,"",[],[],[-124,-22,12,59,76,12]],"kind":2,"levels":2,"wall":55,"period":"terrace","facade":[13290696,312,12],"span":[194532,61,1470833732,5332323]},
    {"source":[-714977551,[1986,6612,2027,6676,2068,6651,2027,6586],315,52,61,6910583,9,1,3,"",[],[],[231,-15,8,-35,14,67]],"kind":2,"levels":2,"wall":53,"period":"terrace","facade":[10395030,16,12],"span":[194241,48,390266556,6318446]},
  ]},
  '3_-4':{size:[145879,191565],sites:[
    {"source":[-739002524,[2610,4993,2806,5030,2916,4442,3274,4311,3281,4332,3375,4298,3324,4160,2786,4356,2730,4346],109,125,125,8620422,6,1,0],"kind":3,"levels":2,"wall":63,"peak":63,"tiers":[[95,[3254,4187,2786,4358,2731,4348,2612,4992,2805,5028,2915,4441,3275,4309,3282,4330,3304,4322]],[128,[3121,4237,2786,4359,2732,4350,2614,4991,2804,5026,2913,4440,3161,4349]]],"span":[142955,57,971651147,7830906]},
    {"source":[-797873773,[1574,4691,1774,5230,1937,5170,1899,5068,2086,4998,2122,5096,2300,5030,2269,4951,2106,4504,1936,4567,2040,4846,1858,4914,1751,4626],124,166,166,7896443,6,1,0,"",[],[],null,[-81,1750,5062,47,37,13]],"kind":3,"levels":5,"wall":157,"peak":157,"span":[143048,105,4328340,7238513]},
  ]},
  '0_-14':{size:[84384,110880],sites:[
    {"source":[-961421686,[2415,8560,1906,8462,2040,7773,2564,7874,2524,8084,2208,8024,2154,8300,2454,8358],42,153,153,14542052,6,1,0,"",[],[],null,[44,2156,7983,24,34,9,2026,8016,20,10,0,2115,8047,40,25,0,2070,8035,35,10,0]],"kind":3,"levels":4,"wall":129,"peak":129,"tiers":[[157,[2433,8065,2461,7918,2419,7910,2426,7876,2241,7840,2246,7815,2041,7775,2001,7981]]],"span":[83161,74,2502910832,13290443]},
  ]},
}

export function countedPlan(site,tone){
  const {source,wall,peak=source[4],roof=source[8],kind=2,levels=2,tiers,facade,fitted}=site
  const r=source.slice()
  // A measured outline can also retire displaced legacy roof plant.
  if(site.outline)r[1]=site.outline
  if(site.plant)r[13]=site.plant
  r[3]=wall
  r[4]=peak
  r[5]=tone??source[5]
  r[6]=kind
  r[7]=levels
  r[8]=roof
  if(tiers||fitted){
    r[9]??=''
    r[10]=tiers??[]
    r[11]??=[]
  }
  // The pitch offset is measured from the wall. Preserve the original
  // pitched surface when uncapping a shed to the true low eave.
  if(fitted)r[12]=fitted
  else if(r[12]){
    r[12]=r[12].slice()
    r[12][2]-=wall-source[3]
  }
  if(tone!=null&&facade)r[9]=facade
  return r
}

const observed=new Map()
for(const group of [countedPages,smallHomePages])for(const page of Object.values(group))for(const site of page.sites)
  observed.set(site.source[0],site)

// These observations belong only to the exact upgraded home. This must
// survive both sheet unpacking and the structured clone to a worker.
export function countedHome(r){
  const site=observed.get(r[0])
  if(site?.period&&JSON.stringify(r)===JSON.stringify(countedPlan(site)))return site
}

// The complete deck was surveyed, including the location chosen by the
// procedural ventilation placement. Keep all explicit rooftop returns.
export function surveyedDeck(r){
  const site=observed.get(r[0])
  return !!site?.tiers&&JSON.stringify(r)===JSON.stringify(countedPlan(site,r[5]))
}
