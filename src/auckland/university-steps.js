// Public stairs at the edges of the City Campus. Run widths and the
// level breaks are estimates from the 2024 elevation profile. Unlike
// a uniformly inclined path, the flights meet flat intermediate landings.
import {between,passage,both,guard} from './university-paths.js'

function stair(a,b,width,stations){
  const pt=between(a,b)
  for(let i=1;i<stations.length;i++){
    const [t,h]=stations[i-1],[u,k,n,rail]=stations[i]
    const m=passage(pt(t,0,h),pt(u,0,k),width,{cut:true,pass:true,n})
    if(rail===false)continue
    if(rail)guard(m,rail,0,m.l,'bank')
    else both(m,'bank')
  }
}

// Engineering 405 to Grafton Road. OSM 1090638976 and 780087912 are
// two different flights separated by an east-west path at 33.31 m.
stair([1826.303,-397.39],[1841.3,-398.75],2.588,[
  [0,35.49],[2.52,35.471,0,false],[6.784,33.346,12],[9.018,33.312,0,false],
  [12.657,31.466,11],[15.057,31.515,0,false]
])
// OSM 923695036 and 923695045 below the south return. The upper landing
// fronts the undercroft. Leave the adjoining forecourt open laterally.
stair([1780.6,-293.1],[1770.25,-301.95],2.568,[
  [0,35.602],[1.48,35.625,0,false],[4.965,37.228,9],[6.374,37.228],
  [9.988,38.892,10],[12.104,38.894],[13.618,39.348,3]
])
stair([1796.1,-281.1],[1802.1,-276.35],2.318,[
  [0,34.818],[5.256,32.413,14],[7.652,32.354,0,false]
])
// OSM 107501601 off Symonds Street. The stair is concentrated in the
// middle of the mapped line, sheltered by trees on both sides.
stair([1704.4,-320.05],[1722.95,-306],3.145,[
  [7.72,45.236],[9.548,45.227,0,false],[13.638,43.413,11],[16.17,43.666,0,false]
])
// OSM 730161362, Alfred Street down to the Kate Edger lower courtyard.
stair([1786,-508.9],[1783.05,-497.8],2.936,[
  [1.275,40.919],[4.683,40.742,0,false],[7.595,39.378,8],[8.536,39.378],
  [11.484,38.031,8]
])
// OSM 1088704334 from the eastern Symonds Street footpath, and
// 1213510555 towards Wynyard Street.
stair([1833.75,-457.25],[1818.1,-459.1],2.404,[
  [0,37.369],[3.487,38.72,8],[5.411,38.764],[8.152,39.926,7],[9.883,39.942,0,false]
])
stair([1859.7,-446.5],[1873.5,-447.6],2.11,[
  [0,35.401],[1.777,35.163,0,false],[5.806,33.169,12],[7.271,33.131],
  [11.057,31.51,10],[13.844,31.366,0,false]
])
