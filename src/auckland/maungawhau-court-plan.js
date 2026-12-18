// Measured visitor parking loop on Puhi Huia Road. The western edge
// is the vehicle lane. The inside of the loop includes the slanted
// parking bays. Keep the original approach and return under the trees.
export const west=[
  [1248.3,1971.9],
  [1245.06,1985.89],
  [1242.82,1998.57],
  [1241.42,2006.49],
  [1239.7,2015.36],
  [1237.83,2025.81],
  [1235.79,2034.57],
  [1233.61,2040.28],
  [1230.35,2046.38],
  [1227.04,2051.51],
  [1225.54,2053.97],
  [1224.19,2055.55],
  [1222.53,2056.31],
  [1220.87,2056.19],
  [1216.12,2054.92],
  [1214.83,2059.98],
  [1218.12,2060.69],
  [1220.21,2061.13],
  [1222,2061.94],
  [1223.06,2062.67],
  [1223.9,2063.86],
  [1224.66,2066.54],
  [1224.69,2068.53],
  [1224.36,2071.12],
  [1227.15,2071.54],
  [1227.52,2069.24],
  [1227.85,2066.65],
  [1228.36,2064.56],
  [1229.38,2063.82],
  [1230.5,2063.52],
  [1231.93,2063.69],
  [1233.98,2064.04],
  [1234.31,2063.69],
  [1234.41,2062.88],
  [1234.89,2061.26],
  [1235.38,2060.69],
  [1236.64,2060.34],
  [1246.46,2060.42]
]
export const east=[
  [1252.16,1975.02],
  [1251.17,1984.17],
  [1251.75,1991.43],
  [1252.27,1996.7],
  [1252.08,2000.75],
  [1251.35,2006.89],
  [1249.86,2015.61],
  [1248.28,2023.5],
  [1246.74,2033.37],
  [1244.56,2041.29],
  [1244.21,2042.01],
  [1242.23,2043.27],
  [1240.02,2044.46],
  [1237.8,2045.67],
  [1237.44,2046.44],
  [1237.1,2047.66],
  [1236.44,2050.2],
  [1235.83,2051.13],
  [1235.1,2053.62],
  [1235.23,2054.46],
  [1235.82,2055.32],
  [1237.41,2055.79],
  [1241.98,2056.06],
  [1245.76,2055.92]
]
export const approach=[
  [1247.26,1971.6],
  [1243.58,1985.3],
  [1241.23,1998.31],
  [1239.88,2006.12],
  [1238.11,2015.1],
  [1236.33,2025.53],
  [1234.26,2034.04],
  [1232.14,2039.62],
  [1228.99,2045.63],
  [1225.63,2050.74],
  [1224.22,2053.11],
  [1222.87,2054.4],
  [1221.54,2054.69],
  [1218.36,2054.46]
]
export const gatePath=[
  [1227.71,2067.08],
  [1228.25,2065.99],
  [1229.18,2065.2],
  [1230.46,2064.88],
  [1232.4,2065.07],
  [1234.9,2065.1],
  [1238.21,2064.63],
  [1241.12,2064.21],
  [1244.18,2064.08]
]

export const nearPuhiGate=(x,z,r=0)=>x>1185-r&&x<1288+r&&z>1964-r&&z<2076+r
export const puhiLane=id=>id===523336218||id===1093980267||id===1278041648
export const inPuhiCourt=(x,z)=>x>1214.8&&x<1263&&z>1972&&z<2072
export const gateEnd=(x,z)=>x>1223.79&&x<1228.57&&z>2063.69&&z<2072

// Coordinates follow the 20 mm local grid of road rings. Some atlas
// revisions contain a different set of vertices, so match both ends
// and leave unmatched rings untouched. Never modify the raw survey.
const cache=new WeakMap()
const local=([x,z])=>[Math.round((x-1200)*50),Math.round((z-1200)*50)]
const find=(p,[x,z])=>{
  for(let i=0;i<p.length;i+=2)if(p[i]===x&&p[i+1]===z)return i
  return -1
}
function polygons(source){
  return source.map(rings=>{
    const outer=rings[0]
    const start=find(outer,local(west[0]))
    if(start<0)return rings
    const end=find(outer,local(west[west.length-1]))
    const ix=rings.findIndex(p=>find(p,local(east[0]))>=0)
    if(end<=start||ix<=0)return rings
    const inner=rings[ix]
    const a=find(inner,local(east[0])),b=find(inner,local(east[east.length-1]))
    if(a<2||b<=a)return rings
    const main=[...outer.slice(0,start),...west.flatMap(local),...outer.slice(end+2)]
    const branch=[...inner.slice(a,b),...east.slice(1).reverse().flatMap(local),...local(east[0])]
    const replacement=rings.slice()
    replacement[0]=main
    replacement[ix]=branch
    return replacement
  })
}
export function puhiRings(tile){
  if(tile.x!==1200||tile.z!==1200)return tile.c
  if(!cache.has(tile))cache.set(tile,polygons(tile.c))
  return cache.get(tile)
}

// Crossfall in the eastern parking strip. Relative to the main lane
// these diagonal spaces follow a gentler plane under the trees. Remove
// spurious bumps caused by the bank beyond the kerb in the coarse DTM.
// z, reference x, laser ground level and lateral slope per two metres.
const grades=[
  [1991,1249.12,132.5296,0.0349],
  [1993,1249.12,132.9116,0.0426],
  [1995,1248.8675,133.137,0.0458],
  [1997,1248.5886,133.4073,0.0409],
  [1999,1248.3096,133.6605,0.0312],
  [2001,1248.0307,133.8683,0.0211],
  [2003,1247.7517,134.1114,0.0161],
  [2005,1247.4727,134.4226,0.0161],
  [2007,1247.1619,134.7012,0.0165],
  [2009,1246.8261,134.9806,0.0141],
  [2011,1246.4903,135.2652,0.0092],
  [2013,1246.1545,135.5599,0.0032],
  [2015,1245.8187,135.8559,-0.0025],
  [2017,1245.4829,136.1217,-0.0084],
  [2019,1245.147,136.42,-0.0158],
  [2021,1244.8112,136.7065,-0.0235],
  [2023,1244.4754,137.0079,-0.029],
  [2025,1244.0353,137.2577,-0.0322],
  [2027,1243.5745,137.5425,-0.0347],
  [2029,1243.1138,137.8153,-0.0382],
  [2031,1242.653,138.0924,-0.0424],
  [2033,1242.1922,138.3715,-0.0453],
  [2035,1241.7315,138.65,-0.0456],
  [2037,1241.2707,138.9386,-0.0438],
  [2039,1240.8277,139.2001,-0.0408],
  [2041,1240.3854,139.4604,-0.0374],
  [2043,1239.9432,139.7284,-0.035]
]
const clamp=t=>Math.max(0,Math.min(1,t))
export const atPuhiBays=(x,z,p=0)=>x>1236-p&&x<1255+p&&z>1991-p&&z<2043+p
export function puhiBaysGrade(x,z,raw){
  if(!atPuhiBays(x,z))return raw
  const u=(z-1991)*.5,i=Math.floor(u),t=u-i
  const a=grades[i],b=grades[i+1]
  const s=x-a[1]-(b[1]-a[1])*t
  const weight=clamp((5.09-Math.abs(s-.824))*.6)*clamp((z-1991)*.44)*clamp((2043-z)*.48)
  return raw+weight*(a[2]+(b[2]-a[2])*t+s*(a[3]+(b[3]-a[3])*t)-raw)
}


// The thin kerb on the photo is continuous beside the parallel
// walking path. Leave the wheelchair transfer across the zebra open.
export function puhiLot(items){
  for(const item of items)if(puhiLane(item.id))item.flags&=~768
}
export const zebra={ax:1227.91,az:2046.59,bx:1238.9,bz:2049.58,half:1.28,drive:true}
export function puhiRise(x,z,d){
  if(d<=0)return 0
  if(x>1227&&x<1239&&Math.abs((z-zebra.az)*.965-(x-zebra.ax)*.262)<1.328){
    return .132*clamp(d/1.09)
  }
  return .132
}

// These are the two reserve edges at the gate and the western
// parking boulders. Preserve the adjacent unmapped fence segments.
const rockNodes=new Set([
  1190620737,1196220730,1222220704,1222020784,1221020951,
  1229920694,1237120690
])
const rockNode=(x,z)=>rockNodes.has(Math.round(x*10)*100000+Math.round(z*10))
export const followsStones=({ax,az,bx,bz})=>ax>1190&&ax<1238&&az>2068&&az<2096&&
  rockNode(ax,az)&&rockNode(bx,bz)
