// Map symbols and coordinate copies locate the object. A visit goes to
// an approach on the public walking surface, clear of any memorial or pool.
const sites=[
  ['Maungakiekie','One Tree Hill','One Tree Hill',2875.487,4876.785,
    [2862,4840,-2.778,.357],['One Tree Hill','One Tree Hill Obelisk','Maungakiekie / One Tree Hill','One Tree Hill Summit']],
  ['Auckland Cenotaph','Cenotaph','Court of Honour · Auckland Domain',2479.61,399.294,
    [2472.55,379.3,-2.802,.154],['Cenotaph','War Memorial','Auckland War Memorial Museum Cenotaph']],
  ['South African War Artillery Memorial','Artillery Memorial','Albert Park · Auckland Central',1609.64,-720.16,
    [1613.63,-717.531,.988,.038],['Albert Park Memorial','Albert Park Flagstaff','Auckland Artillery Memorial']],
  ['Michael Joseph Savage Memorial','Savage Memorial','Takaparawhau · Ōrākei',6811.587,-1092.16,
    [6804.948,-1054.613,-.175,.158],['Bastion Point','Takaparawhau','MJ Savage','Savage Memorial','Michael Joseph Savage Memorial Park']],
  ['First World War Memorial Beacon','Memorial Beacon','Quay Street · Auckland Central',1454.69,-1501.13,[1446.8,-1506.5,-2.168,0.124],['Quay Street War Memorial','Auckland Harbour Board Memorial','Quay Street Beacon']],
  ['Howick and Pakuranga First World War Memorial','Stockade Hill Memorial','Stockade Hill · Howick',15777.72,4248.94,[15769,4251.9,-1.244,0.182],['Stockade Hill','Howick War Memorial','Howick Obelisk']],
  ['Manurewa First World War Memorial','Manurewa Memorial','Great South Road · Manurewa',12638.02,18460.03,[12635.92,18466.1,-0.333,0.172],['Manurewa War Memorial']],
  ['Clevedon War Memorial','Clevedon Memorial','Monument Road · Clevedon',25210.13,15865.05,[25211.5,15858.4,2.938,0.133],['Clevedon Monument']],
  ['Drury-Runciman War Memorial','Drury Memorial','Drury Hall · Drury',17530.35,27634.77,[17529.3,27640.9,-0.17,0.05],['Drury Memorial','Drury War Memorial']],
  ['Waiuku War Memorial','Waiuku Memorial','Queen Street · Waiuku',-2490.96,44212.36,[-2493.8,44205.3,-2.759,0.204],['Waiuku Cenotaph']],
  ['Three Lamps','Three Lamps','College Hill · Ponsonby',-503.947,-1032.046,[-505.05,-1018.5,-.0813,.31],['Ponsonby Three Lamps','Three Lamps Post'],'lamp'],
  ['Waikumete Cenotaph','Waikumete Cenotaph','Waikumete Cemetery · Glen Eden',-8563,4890.47,[-8551.251,4894.244,1.26,0.205],['Waikumete Memorial','Waikumete War Memorial']],
  ['Warkworth War Memorial','Warkworth Memorial','Warkworth',-6774.81,-50651.29,[-6765.675,-50646.641,1.1,0.104],['Warkworth Monument']],
  ['Wellsford War Memorial','Wellsford Memorial','Memorial Gates · Wellsford',-19301.28,-62386.4,[-19309.576,-62391.353,-2.109,-0.06],['Wellsford Memorial Gates','Wellsford Memorial']],
  ['Port Albert War Memorial','Port Albert Memorial','Port Albert',-24105.26,-64490.414,[-24096.946,-64489.006,1.403,-0.018],['Port Albert Monument']],
  ['Northcote War Memorial','Northcote Memorial','Onewa Road · Northcote',-486.985,-5093.051,[-482.282,-5084.408,0.498,0.132],['Northcote Memorial','Northcote Memorial Pavilion','Northcote Loggia']]
]

export const memorialPlaces=sites.map(([name,caption,sub,x,z,[u,v,yaw,pitch],synonyms,symbol])=>({
  name,caption,sub,x,z,standing:[u,v],pose:[yaw,pitch],marker:true,memorial:true,symbol,
  zoom:1.14,synonyms,aliases:[...synonyms,symbol?'landmark':'memorial','monument'].join(' ')
}))
