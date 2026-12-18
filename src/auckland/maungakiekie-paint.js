import {deck} from './airport-finish.js'
import {atSummitRoad,circuits} from './maungakiekie-road.js'

const inside=({x,z})=>[x,z]
const outside=({u,v,m,nx,nz})=>[u-nx*m,v-nz*m]
const loops=circuits.map(group=>{
  const rows=[group[0].a,...group.map(p=>p.b)]
  return {rows,edge:[...rows.map(inside),...rows.map(outside).reverse()]}
})

// Sealed area beside the two staircases and the former turning apron.
// Retain the unpaved island bearing the replacement native trees.
const pads=[
  [[2860.51,4846.26],[2863.055,4842.29],[2863.64,4845.39],[2864.76,4847.694],
    [2866.884,4849.378],[2867.541,4851.047],[2868.954,4859.651],[2869.188,4871.279],
    [2870.317,4882.776],[2877.901,4884.38],[2882.572,4878.761],[2884.31,4859.961],
    [2893.058,4860.625],[2893.767,4869.883],[2894.4,4870.794],[2895.363,4870.921],
    [2896.547,4870.11],[2897.114,4870.231],[2895.37,4874.423],[2890.899,4880.208],
    [2881.48,4889.003],[2873.716,4890.386],[2866.389,4882.742],[2863.907,4869.627]],
  [[2812.6,4948.673],[2815.958,4945.291],[2822.484,4944.818],[2827.518,4945.338],
    [2828.848,4949.654],[2823.426,4950.31],[2819.914,4951.171],[2815.38,4955.002]],
  [[2869.921,4826.869],[2876.061,4824.88],[2883.613,4826.093],[2881.214,4828.51],
    [2877.692,4829.726],[2873.872,4829.791],[2871.928,4829.13]]
]
function polygon(g,p){
  g.beginPath()
  g.moveTo(...p[0])
  for(let i=1;i<p.length;i++)g.lineTo(...p[i])
  g.closePath()
  g.fill()
}
export function summitPaving(g,b){
  if(!atSummitRoad(b.cx,b.cz,b.size*.5+7))return
  g.save()
  g.fillStyle=deck.tar
  for(const {edge} of loops)polygon(g,edge)
  for(const p of pads)polygon(g,p)
  g.restore()
}

function line(g,p,w=.107){
  g.lineWidth=w
  g.beginPath()
  g.moveTo(...p[0])
  for(let i=1;i<p.length;i++)g.lineTo(...p[i])
  g.stroke()
}
function word(g,text,x,z,w,h,a){
  g.save()
  g.translate(x,z)
  g.rotate(a)
  g.font='900 100px Arial,sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.scale(w/Math.max(1,g.measureText(text).width),h/72)
  g.fillText(text,0,4)
  g.restore()
}
function check(g,x,z,u,v){
  const w=Math.hypot(x-u,z-v)
  const n=Math.round(w/.208)
  g.save()
  g.translate(x,z)
  g.rotate(Math.atan2(v-z,u-x))
  for(let i=0;i<n;i++)g.fillRect(i*w/n,i%2*.197-.196,w/n,.196)
  g.restore()
}
function arrow(g,x,z,a){
  g.save()
  g.translate(x,z)
  g.rotate(a)
  polygon(g,[[-.081,2.43],[-.081,-.744],[-.431,-.744],[0,-2.4],[.431,-.744],[.081,-.744],[.081,2.43]])
  g.restore()
}

// These markings remain visible in the 2024 imagery despite private
// motor vehicle restrictions. The old bays are deliberately left clear.
const bays=[
  [2890.615,4865.451,2890.913,4860.524],
  [2885.074,4869.136,2888.501,4869.286],
  [2884.829,4871.733,2888.438,4871.924],
  [2884.475,4874.304,2888.262,4874.625],
  [2882.937,4876.651,2886.919,4877.063],
  [2882.694,4878.426,2886.473,4878.748],
  [2894.808,4876.177,2896.736,4877.037],
  [2892.253,4880.797,2894.315,4881.947],
  [2890.032,4881.674,2892.362,4885.423],
  [2888.744,4883.839,2891.079,4887.442],
  [2887.476,4886.45,2889.563,4889.512],
  [2885.934,4887.947,2887.807,4891.22],
  [2884.277,4889.718,2885.745,4893.418],
  [2882.394,4891.163,2883.213,4894.816],
  [2880.195,4891.477,2880.089,4894.944],
  [2877.942,4891.755,2876.705,4894.923],
  [2872.989,4891.76,2871.983,4893.493]
]
export function summitMarkings(g,b){
  if(!atSummitRoad(b.cx,b.cz,b.size*.5+5))return
  g.save()
  g.fillStyle=g.strokeStyle=deck.roadWhite
  g.lineJoin='round'
  g.lineCap='butt'
  g.setLineDash([])
  g.globalAlpha=.418
  for(const {rows} of loops){
    const edge=rows.map(({u,v,nx,nz,m})=>[u-nx*(m+.591),v-nz*(m+.591)])
    if(rows===loops[0].rows)line(g,edge.slice(0,55),.087)
    else line(g,edge.slice(0,13),.083)
  }
  g.globalAlpha=.806
  for(const [x,z,u,v]of bays)line(g,[[x,z],[u,v]],.106)
  for(const p of [
    [[2894.61,4876.73],[2894.808,4876.177]],
    [[2891.964,4881.238],[2892.253,4880.797]],
    [[2877.026,4893.049],[2877.461,4893.163]],
    [[2872.989,4891.76],[2873.464,4891.997]],
    [[2865.274,4866.371],[2865.318,4867.632]],
    [[2865.295,4867.009],[2865.873,4866.999]],
    [[2865.214,4871.316],[2865.283,4872.023],[2865.739,4872.002]],
    [[2882.814,4883.795],[2882.672,4880.641],[2885.847,4880.892],[2879.89,4887.451],[2877.554,4888.589]],
    [[2883.118,4880.749],[2884.053,4882.807]],
    [[2884.017,4880.805],[2884.77,4882.023]],
    [[2884.977,4880.903],[2885.277,4881.462]],
    [[2871.954,4824.201],[2871.293,4827.549]],
    [[2872.315,4824.298],[2871.665,4827.674]],
    [[2861.164,4826.064],[2865.042,4824.409],[2865.228,4826.141],[2861.164,4826.064]]
  ])line(g,p)
  polygon(g,[[2864.28,4824.734],[2865.042,4824.409],[2865.228,4826.141],[2864.39,4826.112]])
  word(g,'GIVE',2850.846,4827.98,1.588,2.421,1.263)
  word(g,'WAY',2867.882,4825.367,1.461,2.483,1.505)
  for(const [x,z,a]of [[2862.435,4859.763,-.087],[2924.184,4877.569,3.14],[2860.377,4946.967,-1.688]]){
    const tx=-Math.sin(a),tz=Math.cos(a)
    word(g,'SLOW',x,z,1.171,.674,a)
    word(g,'HAERE',x+tx*2.184,z+tz*2.184,1.31,.669,a)
    word(g,'ĀTA',x+tx*3.341,z+tz*3.341,.822,.601,a)
  }
  check(g,2862.07,4837.823,2864.41,4839.285)
  check(g,2896.75,4829.276,2898.271,4826.507)
  check(g,2923.328,4898.011,2926.076,4898.102)
  check(g,2836.329,4945.116,2836.147,4948.233)
  arrow(g,2883.086,4830.126,2.004)
  arrow(g,2817.45,4950.01,-2.261)
  g.restore()
}
