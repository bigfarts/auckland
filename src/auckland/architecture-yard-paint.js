// The SeaLink apron was surveyed before the permanent ticket office.
// The same local guides are used for the street surface and its markings.
const c=Math.cos(.83),s=Math.sin(.83)
const nearby=(b)=>Math.abs(b.cx-561)<43+b.size*.5&&Math.abs(b.cz+2003)<46+b.size*.5
function marketPaving(g,b){
  if(Math.abs(b.cx-627)>103+b.size*.5||Math.abs(b.cz+1679)>85+b.size*.5)return
  const c=Math.cos(.3155),s=Math.sin(.3155)
  g.save()
  g.transform(c,s,-s,c,578.7,-1753.4)
  g.fillStyle='#00edbf'
  g.fillRect(.03,-.087,79.941,38.61)
  g.fillRect(32.161,31.692,46.639,22.673)
  g.fillRect(70.146,80.161,61.2,23.46)
  g.fillStyle='#00edff'
  g.fillRect(.334,37.235,32.109,67.121)
  g.fillStyle='#00edbf'
  g.fillRect(31.171,34.126,4.823,19.423)
  g.restore()
}
function wharfPaving(g,b){
  if(Math.abs(b.cx-686)>116+b.size*.5||Math.abs(b.cz+1705)>105+b.size*.5)return
  g.save()
  g.transform(Math.cos(.3384),Math.sin(.3384),-Math.sin(.3384),Math.cos(.3384),608.27,-1790.41)
  g.fillStyle='#00edbf'
  g.fillRect(-.081,-.454,80.423,4.363)
  g.fillRect(131.43,-.662,52.776,4.711)
  g.fillRect(84.837,-.16,42.022,3.027)
  g.fillStyle='#00edff'
  g.fillRect(85.389,15.321,40.876,5.952)
  g.restore()
  g.save()
  g.transform(Math.cos(.3498),Math.sin(.3498),-Math.sin(.3498),Math.cos(.3498),658.73,-1724.78)
  g.fillStyle='#00edbf'
  // Sunken tree strip against the kerb and broad stone pavement across
  // the ASB frontage. Keep the coastal path open into Halsey Street.
  g.beginPath()
  g.moveTo(-.373,-5.231)
  g.lineTo(111.047,-6.071)
  g.lineTo(116.324,.216)
  g.lineTo(117.92,107.467)
  g.lineTo(73.198,107.667)
  g.lineTo(73.198,99.322)
  g.lineTo(110.131,99.191)
  g.lineTo(109.617,5.772)
  g.lineTo(-.412,5.224)
  g.closePath()
  g.fill()
  g.fillRect(.167,46.472,67.933,6.173)
  g.fillRect(.163,12.092,4.632,34.613)
  g.fillRect(66.961,-.561,7.733,34.276)
  g.fillRect(74.659,57.174,39.131,5.751)
  g.fillStyle='#00edff'
  g.beginPath()
  g.moveTo(74.104,39.469)
  g.lineTo(109.334,55.663)
  g.lineTo(104.158,63.263)
  g.lineTo(73.921,61.533)
  g.closePath()
  g.fill()
  g.restore()
}
function glenfieldPaving(g,b){
  if(Math.abs(b.cx+2301)>204+b.size*.5||Math.abs(b.cz+8317)>201+b.size*.5)return
  g.save()
  g.transform(Math.cos(.424),Math.sin(.424),-Math.sin(.424),Math.cos(.424),-2316.6,-8324.1)
  g.fillStyle='#00edff'
  g.fillRect(-97.72,2.87,42.18,43.19)
  g.fillRect(91,-98,24.48,58.87)
  g.fillRect(114.11,14.33,8.11,63.17)
  g.beginPath()
  g.moveTo(46.17,84.09)
  g.lineTo(117.38,81.43)
  g.lineTo(116.1,103.62)
  g.lineTo(94.1,111.77)
  g.lineTo(64.17,116.11)
  g.lineTo(24.93,116.21)
  g.closePath()
  g.fill()
  g.restore()
  g.save()
  g.transform(Math.cos(.168),Math.sin(.168),-Math.sin(.168),Math.cos(.168),-2177.6,-8265.5)
  g.fillStyle='#00edff'
  g.fillRect(-45.34,-85.91,36.76,41.59)
  g.fillStyle='#00edbf'
  g.fillRect(-15.29,-79.14,6.23,21.48)
  g.restore()
}
export function hamerPaint(g,b){
  glenfieldPaving(g,b)
  wharfPaving(g,b)
  marketPaving(g,b)
  if(!nearby(b))return
  g.save()
  g.transform(c,-s,s,c,442,-1977)
  g.fillStyle='#00edff'
  g.fillRect(77.795,41.434,40.477,58.191)
  g.fillStyle='#00edbf'
  g.fillRect(86.138,76.794,11.91,22.771)
  g.fillRect(110.841,79.177,6.624,20.519)
  g.restore()
}
export function hamerLanes(b,height){
  if(!nearby(b))return
  const white=0xe0decc,yellow=0xc79a34
  const pos=(u,v)=>{
    const x=442+u*c+v*s,z=-1977-u*s+v*c
    return [x,height(x,z)+(b.level?.173:.148),z]
  }
  const line=(x,z,u,v,w=.111,col=white)=>{
    const length=Math.hypot(u-x,v-z)
    const count=Math.max(1,Math.ceil(length/(b.level?1.3:.502)))
    const dx=(v-z)*w*.5/length,dz=(x-u)*w*.5/length
    for(let k=0;k<count;k++){
      const a=x+(u-x)*k/count,p=x+(u-x)*(k+1)/count
      const r=z+(v-z)*k/count,t=z+(v-z)*(k+1)/count
      const q=442+(a+p)*.5*c+(t+r)*.5*s,g=-1977-(a+p)*.5*s+(t+r)*.5*c
      if(!b.covers(q,g))continue
      b.face('stripe',col,pos(a+dx,r+dz),pos(a-dx,r-dz),pos(p-dx,t-dz),pos(p+dx,t+dz))
    }
  }
  for(const u of [97.969,101.971,105.963,109.941]){
    line(u,49.053,u,79.292)
    line(u,81.447,u,97.679)
  }
  for(let i=0;i<10;i++)line(97.848+i*1.292,79.58,97.848+i*1.292,81.119,.561)
  for(let v=82.498;v<97.28;v+=1.229)line(97.701,v,98.441,v+.719,.139,yellow)
  for(let j=0;j<6;j++)line(110.405,73.796+j*.878,113.522,75.023+j*.878,.155,yellow)
  for(let j=0;j<8;j++)line(87.47+j*1.274,75.248,87.47+j*1.274,76.689,.091)
  for(let j=0;j<13;j++)line(117.592,45.054+j*2.379,117.592,46.391+j*2.379,.082,yellow)
  if(b.level)return
  const numbers=[
    [[-.146,-.104,0,-.292],[0,-.292,0,.311],[-.118,.311,.134,.311]],
    [[-.131,-.257,.142,-.257],[.142,-.257,.142,-.039],[.142,-.039,-.146,.197],[-.146,.197,-.146,.301],[-.146,.301,.15,.301]],
    [[.139,-.281,.139,.303],[-.161,-.281,.139,-.281],[-.109,0,.14,0],[-.161,.303,.139,.303]]
  ]
  for(let j=0;j<3;j++){
    const u=99.946+3.987*j,v=71.114
    const angle=t=>[u+.624*Math.cos(t),v+.624*Math.sin(t)]
    for(let i=0;i<22;i++)line(...angle(i*Math.PI/11),...angle((i+1)*Math.PI/11),.077)
    for(const [x,z,a,p]of numbers[j])line(u+x,v+z,u+a,v+p,.083)
    line(u,86.533,u,85.21,.144)
    for(const d of [-1,1])line(u,85.21,u+d*.49,85.811,.163)
  }
}
