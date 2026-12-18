import {nearbyPlatforms,localPoint} from './station-index.js'

// Soffits over the running lines. Coordinate the messenger, contact and
// train shoes with the actual deck. A contact drop starts in advance of
// the bridge. The messenger can collapse farther than the contact.
const lowSpans={
  'Swanson':[[18.245,21.445,-2.601,15.493,50.183]],
  'Drury':[[-20.8,-16.167,-14.67,4.4,16.774]],
  'Paerata':[[-62.403,-57.769,-27.352,-7.53,50.183]],
  'Manukau':[[-88.547,92.012,-4.352,16.391,28.239]],
  'Henderson':[[-124.21,-100.552,-16.182,14.227,21.664],[135.064,138.614,-16.104,-0.102,22.097]],
  'Papakura':[[-21.965,-17.054,-30.927,26.321,24.895]],
  'Otahuhu':[[-28.97,-25.211,-18.78,-1.084,16.638],[70.39,80.512,-19.944,3.928,16.998],[117.99,155.726,-13.691,23.418,16.251]],
  'Panmure':[[-84.054,-76.963,-15.317,3.699,26.816],[-9.247,10.384,-16.551,5.053,26.315],[31.149,76,-17.12,7.956,26.133]],
  'Middlemore':[[-129.42,-126.17,-1.81,16.12,15.962],[8.66,15.317,-1.4,26.091,16.004]],
  'Sylvia Park':[[43.62,50.111,-1.553,11.92,16.157]],
  'Pukekohe':[[35.12,39.621,-38.88,18.3,66.619]],
  'Manurewa':[[-45.762,-38.819,-5.219,15.151,34.087]],
  'Te Mahia':[[-86.408,-82.146,-24.2,18.7,22.941]],
  'Takaanini':[[80.444,84.797,-15.562,16.992,22.24]],
  'Kingsland':[[10.919,24.775,-2.42,15.869,52.146]],
  'Grafton':[[38.311,56.416,-7.396,9.67,70.873]],
  'Mt Albert':[[-73.666,-65.571,-17.554,4.079,51.144],[-124.512,-72.864,-1.012,6.022,50.716]],
  'Remuera':[[79.312,81.975,-1.6,15,85.878]],
  'Greenlane':[[-119.42,-113.854,-1.24,1.29,62.583]],
  'Ellerslie':[[-91.2,-84.51,-47.36,13.288,37.582]],
  'Penrose':[[-36.499,-33.281,-18.282,23.893,29.115]],
  Maungawhau:[[-14.551,3.611,39.1,73.48,75.028],[-107.531,-91.967,-13.603,19.318,75.328],
    [101.682,125.145,143.161,176.738,74.525]],
  Homai:[[130,150,-21,11,35.772]],
  Newmarket:[[66.4,90,-19,8,58.355],[159,194,-30,30,57.914]],
  Puhinui:[[-95,-66,-22,22,26.597]],
  'Glen Innes':[[34.92,38.41,-15,2,27.837]],
  Meadowbank:[[26.24,29.415,.473,12.532,13.948]],
  Orakei:[[109.311,112.434,-14,2.736,10.649]],
  Papatoetoe:[[95.412,112.437,-9.36,16.11,24.53]]
}
const fade=t=>t<=0?1:t>=1?0:1-t*t*(3-2*t)
export function stationWire(p){
  for(const s of nearbyPlatforms(p.x,p.z)){
    if(s.order!==0||!lowSpans[s.name])continue
    const [u,v]=localPoint(s,p.x,p.z)
    for(const [l,r,a,b,cap] of lowSpans[s.name]){
      if(v<a-1.7||v>b+1.7)continue
      const d=Math.max(l-u,u-r)
      if(d>58)continue
      const lower=s.name==='Homai'?p.y+4.878:Math.max(p.y+4.856,cap-.263)
      p.low-=Math.max(0,p.low-lower)*fade((d-5.97)/49.76)
      const upper=s.name==='Homai'?p.y+5.036:Math.max(cap-.067,p.low+.128)
      p.high-=Math.max(0,p.high-upper)*fade((d-5.97)/21.28)
    }
  }
}
export function stationMast(x,z){
  for(const s of nearbyPlatforms(x,z)){
    if(s.order!==0||!lowSpans[s.name])continue
    const [u,v]=localPoint(s,x,z)
    for(const [l,r,a,b] of lowSpans[s.name])if(u>l-1.628&&u<r+1.628&&v>a-.49&&v<b+.49)return true
  }
  return false
}
