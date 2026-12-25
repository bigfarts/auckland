// Primary axes, transepts, visible valleys and ridge elevations extracted
// from the Council 2024 1 m surface returns in NZTM. The old coarse podium
// contours miss the pointed nave ends and the final 19.7 m of the spire.
// Exterior colour and form references:
// https://heartofthecity.co.nz/attractions/st-patricks-cathedral
// https://www.metrogreen.co.nz/Projects/St-Patricks-Square/
// https://www.holy-trinity.org.nz/cathedralnave
// https://www.holy-trinity.org.nz/cathedralchancel
// https://www.onesaintstephens.co.nz/location/
export const churchSite={
  patrick:[1198.66,-1138.97,.3703],
  trinity:[2977.01,305.39,.0134],
  mary:[2957.7,410.34,-.0387]
}
export const towerX=7.238,towerZ=18.946
export const naveProfile=[
  [-.089,5.794],[5.644,10.271],[10.293,18.738],[12.034,15.808],[18.232,23.086],
  [24.511,15.804],[26.224,18.738],[30.867,10.297],[36.61,5.817]
]
const white=0xeae5d9,cream=0xefe7d5,stone=0xc3bcae,baseStone=0x8e8a80
const slate=0x585c62,blue=0x313e4c,masonry=0x9b5c42,oak=0xb19473
const zinc=0x788287,glass=0x354b59,green=0x718478

// Use the offset metric band of the cut stone material for coursed walls.
// Feed it local plan coordinates. Y is the actual bed elevation, including
// when a gable triangle starts several metres above the adjoining wall.
export function courseUV(a,d,e,f){
  const dx=d[0]-a[0],dz=d[2]-a[2],span=Math.hypot(dx,dz)
  const u=768+(dx*a[0]+dz*a[2])/span
  return [u,a[1],u+span,d[1],u+span,e[1],u,f[1]]
}

// Both the walking worker and the horizon packer support face() and line().
// Express the whole structure in one measured local frame, with no dependency
// on a camera, a front entrance heuristic or the loaded neighbourhood.
export function churchFrame(b,key,y,detail){
  const [ox,oz,angle]=Array.isArray(key)?key:churchSite[key]
  const c=Math.cos(angle),s=Math.sin(angle)
  const place=([u,h,v])=>[ox+c*u-s*v,y+h,oz+s*u+c*v]
  const batch=(colour,a,d,e,f,id='plaster',uv=null,dim=null)=>{
    if(id==='limestone'){
      if(b.level<3)uv=courseUV(a,d,e,f)
      id='ashlar'
    }
    b.face(id,colour,place(a),place(d),place(e),f?place(f):null,uv,dim)
  }
  const brace=(a,d,w,col)=>b.line(...place(a),...place(d),w,w,col)
  function profile(path,from,to,foot,body,cover,turn=false,material='plaster',options={}){
    const lo=options.back??from,hi=options.front??to
    const point=(u,h,v)=>turn?[v,h,u]:[u,h,v]
    const side=(col,a,d,e,f,id=material,scale=1,shadow=true)=>{
      const x=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2])/scale
      const l=Math.hypot(f[0]-a[0],f[1]-a[1],f[2]-a[2])/scale
      const r=Math.hypot(e[0]-d[0],e[1]-d[1],e[2]-d[2])/scale
      const off=id==='archSlate'&&key==='mary'?256/.615:0
      const uv=detail?[off,0,off+x,0,off+x,r,off,l]:null
      const dim=shadow?[.487,.487,.923,.923]:null
      if(turn)batch(col,d,a,f,e,id,uv,dim)
      else batch(col,a,d,e,f,id,uv,dim)
    }
    for(let j=1;j<path.length;j++){
      const [u,h]=path[j-1],[v,t]=path[j]
      const a=point(u,h,from),d=point(v,t,from),l=point(u,h,to),r=point(v,t,to)
      const roof=options.roof??(key==='trinity'?'roof':'archSlate')
      const low=options.low??foot
      side(cover,a,l,r,d,roof,.615,false)
      if(detail&&(lo>from||hi<to)){
        const soffit=(x,z)=>side(options.soffit??oak,point(u,h-.262,x),point(v,t-.262,x),
          point(v,t-.262,z),point(u,h-.262,z),'paint',1,false)
        if(lo>from)soffit(from,lo)
        if(hi<to)soffit(hi,to)
      }
      if(detail&&Math.abs(t-h)>.2){
        brace(a,d,.214,options.trim??body)
        brace(l,r,.214,options.trim??body)
        if(j>1)brace(a,l,.109,options.flash??cover)
      }
      side(options.backward??body,point(v,low,lo),point(u,low,lo),point(u,h,lo),point(v,t,lo),
        options.backwardMaterial??material)
      side(body,point(u,low,hi),point(v,low,hi),point(v,t,hi),point(u,h,hi))
      if(!detail)continue
      if(lo>from)side(options.trim??cover,point(v,t-.279,from),point(u,h-.279,from),a,d,'paint')
      if(hi<to)side(options.trim??cover,point(u,h-.279,to),point(v,t-.279,to),r,l,'paint')
    }
    const [a,h]=path[0],[d,t]=path.at(-1)
    side(body,point(a,foot,lo),point(a,foot,hi),point(a,h,hi),point(a,h,lo))
    side(body,point(d,foot,hi),point(d,foot,lo),point(d,t,lo),point(d,t,hi))
    if(detail){
      brace(point(a,h,from),point(a,h,to),.166,options.flash??cover)
      brace(point(d,t,from),point(d,t,to),.166,options.flash??cover)
    }
  }
  const slab=(u,w,v,d,a,h,body,cover=slate,id='plaster')=>
    profile([[u,h],[w,h]],v,d,a,body,cover,false,id)
  const cross=(x,z,h,span,col,turn=false)=>{
    const u=turn?0:span*.5,v=turn?span*.5:0
    brace([x,h-.131,z],[x,h+1.437*span,z],span*.143,col)
    brace([x-u,h+span*.872,z-v],[x+u,h+span*.872,z+v],span*.128,col)
  }
  return {batch,brace,profile,slab,cross,detail}
}
function steeple({batch,brace,detail}){
  const x=towerX,z=towerZ
  const band=(v,h,r,q)=>[x+Math.cos(v)*r*q,h,z+Math.sin(v)*r*q]
  const stages=[[23.468,3.038,1],[26.882,2.422,0],[32.44,1.719,0],[39.81,.487,0],[41.036,.074,0]]
  for(let k=1;k<stages.length;k++){
    const [h,r,square]=stages[k-1],[top,width]=stages[k]
    for(let j=0;j<8;j++){
      const a=Math.PI*.25*j,d=a+Math.PI*.25
      const l=band(a,h,r,square&&j%2?Math.SQRT2:1),u=band(d,h,r,square&&!(j%2)?Math.SQRT2:1)
      const t=band(a,top,width,1),v=band(d,top,width,1)
      batch(k===1?stone:white,u,l,t,v,'plaster')
      if(detail&&k>1)brace(l,t,.061,stone)
    }
  }
  brace([x,41.036,z],[x,42.704,z],.104,baseStone)
  brace([x-.486,42.093,z],[x+.486,42.093,z],.096,baseStone)
}
function patrick(out){
  const {profile,slab,cross}=out
  // Main west nave and northern and southern transepts meet at 17.4 m.
  profile([[11.174,7.418],[14.33,11.688],[18.942,17.526],[23.85,11.584],[26.294,7.446]],
    4.092,51.033,-1.53,white,slate,true)
  profile([[32.414,7.36],[40.095,17.461],[47.774,7.36]],.024,34.623,-1.527,white,slate)
  profile([[47.746,7.378],[50.974,5.493]],.047,34.569,-1.524,white,slate)
  profile([[.041,5.452],[4.021,7.742],[7.772,5.38],[11.292,4.19]],25.935,32.513,-1.525,stone,slate,true)
  profile([[15.761,3.86],[18.953,6.794],[22.321,3.86]],-.033,4.539,-1.53,cream,slate,true)
  slab(8.812,14.182,9.674,11.267,-1.52,4.332,white)
  slab(4.634,8.901,12.622,16.107,-1.528,9.75,white)
  slab(towerX-2.831,towerX+2.831,towerZ-2.839,towerZ+2.839,-1.552,23.392,white)
  for(const [y,d,width,col] of [[13.631,.219,3.016,stone],[17.575,.447,3.104,cream],[22.387,.228,2.944,stone],[23.124,.348,3.13,cream]]){
    slab(towerX-width,towerX+width,towerZ-width,towerZ+width,y,y+d,col,col)
  }
  steeple(out)
  for(const z of [.075,34.561])cross(40.095,z,17.461,.981,white)
  cross(51,18.942,17.526,.857,white,true)
}
function trinity(out){
  const {profile,slab}=out
  // The three peaks are independent. The front projects over a recessed
  // curtain wall and a pair of lower, gabled entrances.
  profile(naveProfile,37.929,84.816,-4.492,0xada99e,blue,false,'batten',{
    back:40.367,backward:glass,backwardMaterial:'paint',soffit:oak,trim:0x444947,flash:0x414645
  })
  profile([[11.057,22.691],[18.092,25.837],[24.564,22.731]],
    75.955,118.925,-2.601,masonry,green,false,'archBrick',{trim:stone,flash:green})
  profile([[84.639,19.601],[89.957,22.381],[94.786,19.827]],
    2.648,34.267,-2.602,masonry,green,true,'archBrick',{trim:stone})
  slab(24.51,34.412,94.732,108.691,-2.61,9.284,masonry,zinc,'archBrick')
  slab(34.16,41.837,95.633,107.621,-2.622,6.711,masonry,zinc,'archBrick')
  profile([[78.475,9.639],[81.759,11.391],[85.159,9.472]],34.182,41.096,-4.01,masonry,zinc,true,'archBrick')
  slab(24.522,27.791,108.742,118.867,-2.61,9.186,masonry,zinc,'archBrick')
  profile([[30.415,5.341],[32.318,7.243],[34.229,5.412]],.03,38.182,-1.735,0xc5c5b7,slate)
  profile([[28.831,5.713],[30.577,6.357],[32.318,7.243]],2.288,32.629,5.175,
    0xd1cdc1,slate,false,'batten',{trim:0x494b47})
  slab(34.177,41.973,2.007,37.963,-4.492,5.276,0xc1c0b4,zinc)
  slab(36.592,41.793,37.844,48.977,-4.492,5.319,0xc1c0b4,zinc)
}
function mary(out){
  const {profile,cross}=out
  const shade=0x52524e
  profile([[7.622,8.139],[12.178,14.389],[16.542,8.096]],4.532,46.51,-2.71,cream,shade,false,'batten')
  profile([[2.928,6.082],[7.531,8.631],[9.484,6.117]],4.953,35.048,-2.791,cream,shade,false,'batten')
  profile([[14.149,6.256],[16.921,8.628],[21.439,6.118]],4.681,35.514,-2.753,cream,shade,false,'batten')
  profile([[7.926,6.683],[11.829,10.391],[15.855,6.77]],-.018,8.03,-2.82,cream,shade,true,'batten')
  profile([[34.913,7.092],[38.514,11.939],[41.823,7.116]],1.708,11.518,-2.827,cream,shade,true,'batten')
  profile([[7.523,3.408],[12.034,5.947],[16.615,3.475]],.031,4.968,-2.796,cream,shade,false,'batten')
  profile([[8.064,8.621],[12.204,12.781],[16.44,8.752]],45.594,48.395,-2.796,cream,shade,false,'batten')
  cross(12.178,4.573,14.389,.961,baseStone)
  cross(12.178,46.456,14.389,.738,baseStone)
  cross(1.741,38.514,11.939,.714,baseStone,true)
}
export function cathedralShell(b,key,y,detail=false){
  const local=churchFrame(b,key,y,detail)
  if(key==='patrick')patrick(local)
  if(key==='trinity')trinity(local)
  if(key==='mary')mary(local)
}
