import {conductorPeak,conductorStems} from './vegetation-conductors.js'
import {regionalSpread} from './vegetation-spread.js'
import {regionalWhorls} from './vegetation-norfolk.js'
import {parkPeaks} from './vegetation-park-fans.js'
// Floor(x,z), height in fifths of a metre, optional legacy AKV2 offsets
// in cm. Only the corresponding old heights can be removed on a refresh.
// Temporary construction equipment and one unfinished roof. Match
// individual returns only, including multiple apparent trees on the
// same jib. See scripts/auckland/vegetation-lifts.md for cross sections.
export const constructionPeaks=[
  [-1901,939,55],[-1893,942,88],[-1148,-1299,251,28,-32],
  [-712,6803,103],[-704,6804,227],
  [1923,290,202],[2108,1596,208],
  [2663,699,187],[2684,696,193],[2719,2520,156],
  [3248,-2913,234],[3254,-2901,187],
  [5278,-387,171],[5285,-392,171,18,-248],
  [5827,-286,133],[5829,-295,142],
  [5936,-233,120,32,-28],[5944,-240,156],[5969,-263,182],
  [7906,1839,203],[7907,1864,202],[7909,1885,193],[7908,1893,187],
  [7903,1904,120],
]

// The individual registered LiDAR peaks on bowling shelters. Match
// position and original fifth-metre height in both walking and AKV2.
export const shadePeaks=[
  // Seddon Fields goal rail. See field-turfs.md.
  [-2920,191,11],
  [1640,4151,12],[3458,2777,12],[2898,9955,12],[2882,9958,12],
  [11379,347,14],[11387,346,12],[11372,348,12],[11400,331,11],[11389,308,11],
  [10930,27301,10],[10935,27308,10],[16371,23294,12]
]

const spikes=[
  // Two narrow Lloyd Elsmore lamp banks. No upper tree canopy.
  // The southwest head shares a real crown. See turf-lights.md.
  [13333,5838,77,60,-60],[13351,5866,77],
  // Floodlight bank at Seddon Fields. See field-turfs.md.
  [-2884,152,81],
  // Ashley Park. The two 19.8 m peaks are the five-lamp banks.
  // No vegetation returns in the crown bands. See field-banks.md.
  [-917,-18583,99],[-922,-18662,99],
  // Site of the centre mast and the rail over the northern goal.
  // See scripts/auckland/ashley-fields.md.
  [-850,-18667,99],[-888,-18676,20],
  // Flat Bush. Two packed stems in the newly recovered roof spans.
  // 22 and 70 building returns within a metre, no class 3–5 vegetation.
  // See survey-additions.md for the packed positions and heights.
  [14009,13694,28,-40,-24],[14214,13727,28,-34,-46],
  // Golden Avenue and Ako Road. These ten old packed stems fall inside
  // recovered two-storey walls. The 2024 cloud has 38–68 class 6 returns
  // and no class 3–5 returns within 1 m. See survey-additions.md.
  [15289,13589,33,-8,30],[15281,13620,26,-36,48],[15278,13634,30,-8,46],
  [15334,13549,33,-48,38],[15334,13557,30,36,-20],[15333,13562,33,-50,-4],
  [15329,13573,34,-24,30],[15322,13597,33,-38,-10],[15321,13601,29,-50,-38],
  [15322,13614,31,6,0],
  // Northcroft Street, 1_-7. The eight apparent ground roots fall
  // inside the parking structure, including a pool coping and pergola.
  // See takapuna.md for the actual raised beds over the garage.
  [2035,-7455,42],[2037,-7447,55],[2009,-7434,74],[2022,-7434,64],
  [2042,-7434,237],[2030,-7429,52],[2009,-7423,58],[2012,-7415,74],
  // Manurewa Central, BB32_1000_1327. Each short registered peak sits
  // on a classroom, a covered walk or one of the fabric shades. See
  // the individual checks and retained trees in manurewa-central.md.
  [12688,18326,17],[12674,18332,18],[12684,18341,18],[12653,18354,17],
  [12616,18356,20],[12649,18357,17],[12645,18359,17],[12635,18363,17],
  [12612,18364,30],[12630,18372,28],[12636,18373,24],[12644,18373,12],
  [12617,18375,18],[12662,18376,18],[12657,18380,28],[12665,18380,18],
  [12659,18383,28],[12667,18396,28],
  // 18 Kawana Street east parapet. No class 3–5 returns within one metre.
  [-576,-5440,55],
  // The Ko Awatea 2 parapet. All 126 elevated building returns within
  // a metre sit above 20.29 m and on the roof in the aerial.
  [8096,11915,64],
  // Both apparent crowns coincide with the continuous scoria roof
  // of the Onehunga park gate. See the sections in monuments.md.
  [2493,6826,22],[2492,6831,24],
  // Road structures, mapped masts and power poles. At most four
  // LINZ 1 m pixels reach 70% of the peak in a 9 m square.
  [-2402,5148,92,148,90],
  [-7552,642,71],
  [14572,8623,88],
  [17074,28267,211],
  [2023,-255,77],
  [7793,6694,88],
  [9759,6427,107],
  [9766,10094,88],
  [12177,4808,61,64,-236],
  [2769,11741,61],
  [5310,882,67,6,42],
  [10272,19770,96],
  // Power poles confirmed within 1.52 m of the isolated peak.
  [-11415,26936,47],
  [-27385,-4103,50,-116,-66],
  [-26583,1990,47],
  [-5121,-8935,58],
  [-6928,-16253,52],
  [-6898,37555,50],
  [734,36899,50],
  [13691,34748,47],
  [13472,34991,47],
  [14010,38798,55],
  [14300,42426,47],
  [15377,40789,47],
  [18725,27990,55],
  [18426,29007,74],
  [19410,33162,52],
  [19671,33632,61],
  [19817,33956,52],
  [19248,37856,58],
  [20520,26156,50],
  [27021,21275,50],
]

const cell=(x,z)=>Math.floor(x)*262144+Math.floor(z)
const tile=(i,j)=>i*1024+j
const heights=new Map(),pages=new Map()
const roofs=new Map(shadePeaks.map(([x,z,h])=>[cell(x,z),h]))
for(const [x,z,h,dx=0,dz=0] of spikes.concat(parkPeaks,constructionPeaks,shadePeaks)){
  heights.set(cell(x,z),h)
  const key=tile(Math.floor(x/1200),Math.floor(z/1200))
  if(!pages.has(key))pages.set(key,[])
  pages.get(key).push([x+.5+dx*.01,z+.5+dz*.01,Math.round(h*.8)*.25])
}

export function falsePeak(t){
  if(t.tagged||t.reference||t.inferred)return false
  if(t.h>=1.99&&t.h<2.81&&roofs.get(cell(t.x,t.z))===Math.round(t.h*5))return true
  return (t.h>=9||t.x>=-888&&t.x< -887&&t.z>=-18676&&t.z< -18675||
      t.x>=2035&&t.x<2036&&t.z>=-7455&&t.z< -7454||
      t.x>=12612&&t.x<12689&&t.z>=18326&&t.z<18397||
      t.x>=2492&&t.x<2560&&t.z>=6826&&t.z<6863)&&
    (heights.get(cell(t.x,t.z))===Math.round(t.h*5)||conductorPeak(t))
}

// An old regional buffer stores the resolved, sometimes shifted base
// rather than the raw survey point. Work in its original 2 cm grid.
export function filterReturns(i,j,trees){
  regionalSpread(i,j,trees)
  regionalWhorls(i,j,trees)
  const exclusions=pages.get(tile(i,j))
  const wire=conductorStems(i,j)
  if(!exclusions&&!wire)return trees
  const {stem,spread,kind}=trees
  let write=0
  for(let k=0;k<stem.length;k+=4){
    if(wire?.(stem[k],stem[k+2],stem[k+3],kind[k]))continue
    if(exclusions?.some(([x,z,h])=>Math.abs(stem[k]-x)<.014&&
      Math.abs(stem[k+2]-z)<.014&&stem[k+3]===h))continue
    if(write!==k){
      stem.copyWithin(write,k,k+4)
      spread.copyWithin(write,k,k+4)
      kind.copyWithin(write,k,k+4)
    }
    write+=4
  }
  if(write===stem.length)return trees
  if(!write)return null
  return {stem:stem.subarray(0,write),spread:spread.subarray(0,write),kind:kind.subarray(0,write)}
}
