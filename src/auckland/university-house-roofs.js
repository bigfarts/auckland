import {wood,bead,trim,frameWhite,lead,slate,elevation,half} from './university-house-plan.js'
import {windows,balustrade} from './university-house-joinery.js'

const zinc=0xc7cecb,pale=0xd4d5ce,capping=0xaab3af
const ash=0xbcbbae
function hip(f,l,r,a,c,y,h,set,tint=zinc){
  // The older return wings have hip lines along the opposite axis
  // from the ballroom. Both are measured from the eave, not wall.
  const along=r-l>=c-a
  const p=(l+r)*.5,q=(a+c)*.5
  const m=along?[l+set,h,q]:[p,h,a+set]
  const n=along?[r-set,h,q]:[p,h,c-set]
  const corners=[[l,y,c],[r,y,c],[r,y,a],[l,y,a]]
  const ridge=along?[m,n,n,m]:[n,n,m,m]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    f.face(tint,corners[i],corners[j],ridge[j],ridge[i]===ridge[j]?null:ridge[i],27)
    f.line(corners[i],corners[j],.186,ash,.143)
    if(!f.far&&set>.001)f.line(corners[i],ridge[i],.104,capping)
    if(!f.coarse)f.line([corners[i][0],y-.143,corners[i][2]],[corners[j][0],y-.143,corners[j][2]],.083,bead)
  }
  f.line(m,n,.113,capping,.146)
}

function stack(f,x,v,y,top,w,d){
  const size=(a,h,i,col)=>f.box(x,a,v,w+i,h,d+i,col,bead)
  size(y,top-y-.371,0,wood)
  size(top-.831,.151,.127,bead)
  size(top-.412,.181,.163,trim)
  size(top-.232,.182,.309,bead)
  size(top-.046,.072,.178,frameWhite)
  if(f.far)return
  const n=d>2?2:1
  for(let i=0;i<n;i++){
    const t=v+((i+.5)/n-.5)*d
    f.box(x,top+.017,t,w*.614,.152,d*.634/n,wood,pale)
  }
}

const aperture=(x,w,low,high,cols=2,rows=3)=>({x,w,low,high,cols,rows,kind:'side'})
function side(f,l,r,sub,top,n,high,low){
  const lights=[]
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*(r-l)/n
    if(low)lights.push(aperture(x,1.278,...low))
    if(high)lights.push(aperture(x,1.098,...high))
  }
  windows(f,l,r,sub,top,0,lights,1)
  f.mould(l,r,top-.171,top-.057,-.224,.067,bead)
  f.mould(l,r,sub+.263,sub+.416,-.148,.061,wood)
  if(!f.coarse)for(let j=0;j<=2*n;j++){
    const u=l+j*(r-l)/(2*n)
    f.line([u,top-.534,-.053],[u,top-.106,-.422],.089,trim,.097)
  }
}

function wing(f,s){
  const {b}=f
  const x=s*19.571,l=x-3.678,r=x+3.678
  const depth=s===1?16.925:17.172
  const upper=47.232
  const lower=42.632
  const ext=elevation(b,23.252*s,0,s*half)
  const back=elevation(b,0,depth,Math.PI)
  f.box(x,37.176,(depth+.763)*.5,7.001,lower-37.176,depth-1.11,wood,zinc)
  f.box(x,lower,(depth+2.822)*.5,7.014,upper-lower,depth-3.18,wood,zinc)
  const lights=[]
  for(let i=-1;i<=1;i++){
    const u=x+i*2.099
    lights.push(aperture(u,.957,44.441,46.147,3,4))
    lights.push(aperture(u,1.186,43.117,43.926,3,2))
  }
  windows(f,l,r,lower,upper,2.823,lights,1)
  f.mould(l,r,44.11,44.204,2.688,2.884,bead)
  f.mould(l,r,47.011,47.236,2.321,2.948,wood,bead)
  const signs=[]
  for(let i=-1;i<=1;i++){
    const u=x+i*2.099
    signs.push({x:u,w:i===0?1.372:1.168,low:38.825,high:i===0?41.391:40.877,kind:'side',arch:true,rows:3})
  }
  windows(f,l,r,37.199,lower,.761,signs,2)
  f.box(x,42.344,1.616,7.496,.427,2.162,wood,bead)
  f.mould(l,r,42.326,42.437,.439,.977,trim)
  for(let i=0;i<3;i++){
    const u=l+2.451*i
    f.box(u+.167,42.719,.664,.338,.811,.321,trim,bead)
    balustrade(f,u+.341,u+2.424,42.751,.709,.66)
  }
  f.box(r-.119,42.732,.664,.274,.789,.324,trim,bead)
  for(const t of [l+.134,l+2.498,r-2.498,r-.134])f.mould(t-.114,t+.114,37.9,42.324,.623,.89,trim)
  const u0=s===1?.757:-depth,v0=s===1?depth:-.757
  side(ext,u0,v0,37.857,upper,6,[44.246,46.085],[39.039,41.21])
  side(back,-r,-l,37.822,upper,3,[44.234,46.152],[39.043,41.313])
  const inner=s===1?elevation(b,l,0,-half):elevation(b,r,0,half)
  inner.surface(wood,s===1?-depth:9.118,s===1?-9.118:depth,40.546,upper,.018,1)
  const returnEdge=s===1?elevation(b,15.832,0,half):elevation(b,-15.832,0,-half)
  returnEdge.surface(wood,s===1?.313:-2.839,s===1?2.839:-.313,39.35,47.936,0,1)
  hip(f,l-.491,r+.501,2.337,depth+.542,47.235,48.987,4.373,pale)
  if(!f.coarse){
    for(let i=0;i<=8;i++){
      const t=l+.449+.813*i
      f.line([t,46.688,2.803],[t,47.142,2.354],.077,trim,.103)
    }
    const p=x+s*3.491
    f.line([p,38.141,2.372],[p,47.232,2.372],.09,lead)
    f.line([p,38.151,2.371],[p+.132*s,38.027,2.153],.112,lead)
  }
}

export function ranges(f){
  // Main state rooms, the two hipped wings and the short return
  // behind the portico. A separate, steeper roof covers the ballroom.
  const {b}=f
  f.box(0,36.982,4.997,31.561,10.903,8.965,wood,zinc)
  f.box(0,37.018,10.911,6.425,10.661,7.933,wood,zinc)
  hip(f,-15.961,15.953,.238,9.693,47.936,50.192,3.838)
  hip(f,-3.476,3.477,.786,14.933,47.887,49.605,3.317,pale)
  for(const s of [-1,1]){
    wing(f,s)
    stack(f,15.557*s,4.818,47.23,51.484,1.061,2.526)
    stack(f,s===1?19.497:-18.392,s===1?11.526:12.241,48.273,50.331,.977,.686)
  }
  stack(f,.591,8.738,49.033,51.249,.917,.811)
  side(elevation(b,0,14.77,Math.PI),-3.266,3.267,41.163,47.836,3,[44.246,46.419],null)
  for(const s of [-1,1]){
    const t=s>0?-15.599:3.267
    side(elevation(b,0,9.469,Math.PI),t,t+12.332,41.211,47.901,4,[44.241,46.338],null)
  }
  if(f.far)f.line([0,50.081,5.027],[0,57.823,5.027],.091,frameWhite)
  else{
    b.pipe(f.pos(0,50.081,5.027),f.pos(0,57.823,5.027),.102,frameWhite,'paint',.037,9)
    b.pipe(f.pos(0,57.814,5.027),f.pos(0,57.902,5.027),.071,bead,'metal',.068,9)
  }

  const hall=elevation(b,0,32.966,Math.PI)
  f.box(-3.794,37.42,26.931,22.407,5.751,11.828,wood,zinc)
  side(hall,-7.653,15.421,37.698,43.163,7,null,[39.011,41.848])
  hip(f,-15.475,7.599,20.607,33.125,43.188,46.965,0,0xc3c8c6)
  for(const [x,s]of [[-15.373,-1],[7.538,1]]){
    const t=elevation(b,x,0,s*half)
    const q=26.865*s,w=6.241
    t.surface(wood,q-w,q+w,37.721,43.199,0,1)
    t.face(wood,[q+w,43.168,0],[q-w,43.168,0],[q,46.961,0],null)
    for(const sign of [-1,1])t.line([q+w*sign,43.182,-.076],[q,46.965,-.076],.187,frameWhite)
  }
  f.box(-18.923,37.31,27.778,6.714,3.936,10.614,wood,zinc)
  hip(f,-22.501,-15.217,22.194,32.854,41.43,44.011,3.648,capping)
  f.box(-19.054,37.291,19.939,7.697,7.844,5.199,wood,zinc)
  hip(f,-22.998,-14.952,17.205,22.593,45.16,45.534,2.671,capping)
  f.box(12.953,37.22,20.075,6.828,4.759,5.814,wood,zinc)
  hip(f,9.359,16.571,17.129,23.224,41.966,43.643,3.085,zinc)
  f.box(-2.683,37.488,15.837,25.467,3.71,12.2,wood,0xb4b6b2)
  f.box(8.908,37.37,25.404,2.877,4.179,15.1,wood,zinc)
  for(let i=0;i<2;i++){
    const x=i?8.183:-8.739
    const roof=[[x-4.907,41.519,15.006],[x+4.907,41.519,15.006],[x+4.907,43.375,9.277],[x-4.907,43.375,9.277]]
    f.face(0xa9b6b7,...roof,27)
    if(!f.far){
      for(let j=0;j<7;j++){
        const u=x-4.897+j*1.631
        f.line([u,41.524,15.002],[u,43.389,9.279],.074,zinc)
      }
    }
  }

  // Covered link and single-storey eastern return.
  f.box(29.826,36.812,12.359,13.099,4.021,8.156,wood,zinc)
  side(elevation(b,0,8.117),23.318,36.482,37.066,40.871,5,null,[38.604,40.032])
  side(elevation(b,0,16.582,Math.PI),-36.479,-23.451,37.066,40.871,5,null,[38.604,40.032])
  hip(f,23.219,36.734,7.999,16.762,40.911,42.136,4.218,0xbfc7c3)
  f.box(25.364,36.861,6.372,3.977,3.841,4.227,wood,zinc)
  hip(f,23.171,27.575,4.195,8.564,40.736,41.687,2.154,zinc)
  if(!f.coarse){
    for(const t of [1,3,5]){
      const u=-15.475+t*3.781
      f.box(u,44.384,30.454,.681,.77,.706,lead,slate)
      f.box(u,45.148,30.454,.758,.137,.809,zinc,pale)
    }
  }
}
