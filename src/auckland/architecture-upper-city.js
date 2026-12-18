// Secondary skyline figures. Roof plant, upper terraces and facade colour
// change with each building. Dimensions are taken from the surface model.
// https://buildingtoday.co.nz/2023/05/24/innovative-dual-hotel-voco-hie-reigns-supreme-at-nzcpa/
// https://www.skyscrapercenter.com/building/oaks-residences/4554
// https://www.skyscrapercenter.com/building/quay-west/4836
// https://www.wendyjones.co.nz/project/auckland-council/
// https://www.oneroof.co.nz/property/auckland/auckland-central/29-customs-street-west/NiFSw
// https://www.barfoot.co.nz/property/residential/auckland-city/city-centre/apartment/855346
// https://www.thermosash.co.nz/project-gallery/office/lumley-tower/
import {word} from './architecture-frame.js'

const wall=0xd9d9d2,aluminium=0xb3babd,iron=0x49505a,dark=0x2f373e
const crown=0xa8afae,cladding=0x7c878a,grille=0x51585c
function rod(f,a,p,w,c,normal=[0,0,-1],depth=w){
  if(f.far)f.strip(a,p,w,c,normal)
  else f.line(a,p,w,c,depth)
}
function blade(f,x,z,y,h,w,c,n=[0,0,-1]){
  rod(f,[x,y,z],[x,h,z],w,c,n,.202)
}
function machinery(f,x,z,w,d,y,h,col=cladding){
  f.box(x,y-.132,z,w,h,d,col,0x969d9c)
  f.box(x,y+h-.135,z,w+.194,.186,d+.223,aluminium,crown)
  for(const s of [-1,1]){
    const l=x-w*.412*s,r=x+w*.412*s,a=z+s*(d*.5+.052)
    const low=y+h*.178,top=y+h*.791
    f.face(grille,[l,low,a],[r,low,a],[r,top,a],[l,top,a])
    if(!f.far)for(let k=1;k<=4;k++){
      const t=low+(top-low)*k/5
      f.line([l,t,a],[r,t,a],.045,cladding)
    }
  }
}

function voco(f){
  const a=0x76818c,c=0xa2a9ab
  const north=[0,0,-1],west=[-1,0,0]
  for(const x of [5.363,37.41])blade(f,x,4.329,60.8,137.74,1.279,c,north)
  for(const x of [5.382,37.344])blade(f,x,24.467,60.8,137.47,1.184,c,[0,0,1])
  for(let j=1;j<12;j++){
    const x=5.518+j*2.632
    blade(f,x,4.403,74.88,137.22,.222,a,north)
    blade(f,x,24.392,60.81,137.22,.226,a,[0,0,1])
  }
  for(let j=0;j<7;j++){
    const z=4.651+j*3.252
    blade(f,5.09,z,60.56,137.42,.235,a,west)
  }
  for(const z of [4.38,24.44]){
    f.line([4.89,75.64,z],[37.993,75.64,z],.84,0x727e82,.813)
    f.line([4.89,137.34,z],[37.993,137.34,z],.631,0xbebeb9,.411)
  }
  // Exposed concrete on the east return and the lift head above the bar.
  f.box(36.77,75.05,18.644,2.134,62.467,11.313,c)
  f.box(7.733,60.7,7.139,5.184,77.013,5.748,0xbcbdb6)
  f.box(21.67,137.09,14.932,32.32,.718,19.196,aluminium,cladding)
  machinery(f,22.49,12.31,16.19,4.387,137.76,4.997)
  machinery(f,28.61,16.11,5.401,5.192,137.78,2.516)
  f.box(44.13,74.729,14.13,12.86,.519,19.736,c,0x949997)
  f.line([5.13,60.43,4.31],[5.13,60.43,24.3],.867,a,.691)
  for(const z of [5.13,23.4])blade(f,38.015,z,75.38,137.84,.956,c,[1,0,0])
  f.mast(15.943,142.947,12.529,3.19)
}
function oaks(f){
  const porcelain=0xe3e0db
  const z=34.725
  f.box(9.671,124.58,17.47,14.68,4.67,31.831,crown,0xb3b3ab)
  machinery(f,11.54,16.738,8.03,12.272,128.24,1.48)
  f.box(8.261,124.31,17.43,17.89,.618,35.82,porcelain)
  f.box(13.829,6.21,16.753,7.412,123.583,3.37,porcelain)
  for(const side of [-1,1]){
    const x=side>0?17.01:-.089
    const n=[side,0,0]
    const rib=(v,w)=>blade(f,x,v,6.31,124.63,w,porcelain,n)
    for(const t of [1.161,12.34,22.457,33.326])rib(t,1.161)
    rib(17.5,3.608)
    f.box(x,6.286,17.297,1.348,120.82,1.633,porcelain)
    const u=side>0?z+.124:.083
    f.box(2.718,6.186,u,5.719,62.57,.373,porcelain)
    f.box(13.493,6.194,u,6.938,62.61,.37,porcelain)
    for(const s of [5.76,11.121]){
      blade(f,s,u,6.34,124.6,1.26,porcelain,[0,0,side])
    }
  }
  f.beacon([14.731,129.74,15.61],.163)
}
function victoria(f){
  const brick=0x91413d,bright=0xcfcdc9,slate=0x293645
  for(const side of [-1,1]){
    const facade=side<0
    const n=facade?[0,0,-1]:[-1,0,0]
    const slat=(x,y,h,w,c)=>blade(f,facade?x:-.213,facade?-.178:x,y,h,w,c,n)
    for(const x of [1.886,7.114,12.22,17.321,22.187]){
      slat(x,4.647,17.653,1.667,brick)
      slat(x-.318,17.61,85.473,.488,bright)
      slat(x+.057,17.61,85.473,.203,slate)
      slat(x+.49,17.61,85.473,.222,aluminium)
    }
    for(const y of [5.381,8.58,11.582,14.596,17.04]){
      const l=[facade?0:-.18,y,facade?-.156:0],r=[facade?25.38:-.18,y,facade?-.156:23.74]
      rod(f,l,r,1.012,brick,n,.226)
    }
    for(const y of [22.143,39.366,56.438,73.483])slat(.73,y,y+2.55,1.461,bright)
  }
  machinery(f,7.184,10.924,6.472,15.919,85.37,1.08)
  f.box(19.677,85.29,6.239,6.346,.928,6.174,cladding)
}
function quayWest(f){
  const limestone=0xe7e0d3,stone=0xcbbfac
  // Main vertical risers, harbourside and eastern wall.
  f.box(17.474,16.08,27.712,6.427,92.337,.368,limestone)
  f.box(.754,16.08,43.623,.674,89.454,6.262,limestone)
  for(const x of [1.32,7.294,13.127,21.382,26.952,32.956]){
    blade(f,x,27.461,16.12,104.199,.754,limestone)
  }
  for(const z of [28.44,35.94,53.761,61.894]){
    blade(f,.341,z,16.04,104.114,.64,limestone,[-1,0,0])
  }
  f.box(8.279,104.18,41.189,14.821,4.97,27.704,limestone,stone)
  f.box(20.277,104.16,35.817,11.877,5.697,15.37,limestone,stone)
  f.box(19.006,109.673,41.213,13.186,4.868,6.523,limestone,stone)
  f.box(6.573,109.055,31.91,11.472,7.076,8.737,limestone,stone)
  f.box(6.564,115.991,31.891,11.836,.456,9.173,stone,limestone)
  word(f,'QUAY WEST',[6.537,112.614,27.371],1.573,10.351,0x8d4b42)
  const sections=9
  const edge=(u,a)=>[1.203+11.855*u,109.197+7.132*(1-a)**2,32.106+21.344*a]
  for(let j=0;j<sections;j++){
    const a=j/sections,b=(j+1)/sections
    f.face(0xd7d0c1,edge(0,a),edge(0,b),edge(1,b),edge(1,a))
    for(const side of [0,1]){
      const p=edge(side,a),q=edge(side,b)
      f.line(p,q,.297,limestone)
      const l=[p[0],108.966,p[2]],r=[q[0],108.966,q[2]]
      if(side===0)f.face(0xd8cebd,l,r,q,p)
      else f.face(0xd8cebd,r,l,p,q)
    }
  }
  f.line([12.78,109.1,31.91],[12.78,116.31,31.91],.118,cladding)
}
function parkResidences(f){
  const paint=0xbfc5c4
  for(const x of [.34,5.711,10.431,15.21]){
    blade(f,x,.124,52.249,101.66,.383,paint)
    blade(f,x,20.751,52.249,101.66,.414,paint,[0,0,1])
  }
  for(const z of [1.03,6.24,15.703,20.123])blade(f,.014,z,52.12,101.77,.355,paint,[-1,0,0])
  f.box(12.881,52.119,8.742,4.917,53.43,13.61,0xd6d7d0,cladding)
  machinery(f,7.125,12.399,7.334,6.811,101.43,3.88)
  f.mast(13.24,105.515,3.3,2.18)
}
function shortland(f){
  // The corners of the podium remain below two triangular cutaways.
  // Connect each glazed side to a recessed louvred penthouse at the cut.
  const x0=.087,x1=33.712,z0=11.52,z1=53.195
  const a=32.467,b=49.043,c=65.287
  const h=t=>102.882-Math.abs(t-b)*.419
  const pt=(t,side)=>{
    const x=side?Math.min(t-z0,x1):Math.max(t-z1,x0)
    return [x,h(t),t-x]
  }
  const step=[a,x1+z0,b,x0+z1,c],edge=0xd4dadd,ink=0x233946,slate=0x3b5056
  const lerp=(p,q,t)=>p.map((v,k)=>v*(1-t)+q[k]*t)
  const lifted=(p,y)=>[p[0],p[1]+y,p[2]]
  const field=(u,t)=>lerp(pt(t,0),pt(t,1),u)
  for(let j=0;j<step.length-1;j++){
    const r=step[j],s=step[j+1]
    const p=pt(r,0),q=pt(s,0),v=pt(s,1),u=pt(r,1)
    // Blue glass cheeks, separated by a black framing joint at each turn.
    f.face(j<2?0x202f39:0x24363f,p,q,v,u)
    for(const side of [0,1]){
      const left=pt(side?s:r,side),right=pt(side?r:s,side)
      const low=v=>[v[0],87.037,v[2]]
      f.glass(0x283e47,0,Math.max(1,Math.round((s-r)/2.21)),3,low(left),low(right),right,left)
      const n=left[0]===right[0]?[side?1:-1,0,0]:[0,0,side?-1:1]
      f.line(left,right,.456,edge)
      for(let k=1;k<5;k++){
        const y=87.16+k*2.628
        if(y>=Math.min(left[1],right[1]))continue
        const shift=u=>[u[0]+n[0]*.09,y,u[2]+n[2]*.09]
        f.strip(shift(left),shift(right),.114,0x9aadb2,n)
      }
      f.line(low(left),left,.172,aluminium)
    }
  }
  for(const t of [a,c]){
    const k=t===a?1:-1
    const p=pt(t,k===1?1:0),q=pt(t,k===1?0:1)
    const at=(u,y=0,w=0)=>{
      const [x,h,z]=lerp(p,q,u)
      return [x-k*w,h+y,z-k*w]
    }
    const normal=[-k,0,-k]
    f.face(0x414e56,at(0,-5.776),at(1,-5.776),q,p)
    f.line(p,q,.437,edge)
    f.line(at(0,-5.776),at(1,-5.776),.366,edge)
    // Upper metal screen. Its stanchions lean over the hanging platform.
    for(let j=0;j<=26;j++){
      const u=j/26
      f.strip(at(.04+.92*u,-5.803,.114),at(u,0,.114),.192,0x929fa1,normal)
    }
    f.glass(ink,0,14,1,at(0,-9.08),at(1,-9.08),at(1,-5.81),at(0,-5.81))
    const dark=0x435c68
    f.box((p[0]+q[0])*.5,86.81,(p[2]+q[2])*.5,3.139,1.038,3.139,dark)
    for(const u of [0,1])f.line(at(u,0),at(.076+.848*u,-8.971),.439,edge)
    const slab=(y,w,u,s)=>f.face(u,at(.224,y,0),at(.224,y,w),at(.776,y,w),at(.776,y,0),s)
    slab(-7.021,1.774,edge)
    slab(-7.372,1.774,0x829598)
    f.face(edge,at(.224,-7.372,1.774),at(.776,-7.372,1.774),at(.776,-7.021,1.774),at(.224,-7.021,1.774))
    for(let j=0;j<=8;j++){
      const u=.227+j*.068
      f.line(at(.5+(u-.5)*.871,-9.05,.078),at(u,-7.171,1.774),.186,edge)
    }
  }
  for(let j=0;j<=4;j++){
    const t=a+(c-a)*j/4
    f.line(pt(t,0),pt(t,1),j===2?.416:.192,edge)
  }
  // Maintain the line spacing as the ridge widens at the two hips.
  for(let k=1;k<32;k++){
    const u=k/32
    for(let j=0;j<4;j++){
      const p=lifted(field(u,step[j]),.09),q=lifted(field(u,step[j+1]),.09)
      if(f.far)f.strip(p,q,.173,aluminium,[0,1,0])
      else f.line(p,q,.145,aluminium,.175)
    }
  }
  // Rounded elevator enclosure above the old Fort Street facade.
  let last=null
  for(let i=0;i<10;i++){
    const a=(i/9-1)*Math.PI,r=7.18
    const v=[12.34+r*Math.cos(a),15.09,8.011+r*Math.sin(a)]
    if(last)f.glass(0x30465b,0,2,17,v,last,[last[0],81.641,last[2]],[v[0],81.641,v[2]])
    last=v
  }
  f.mast(.127,102.49,49.33,9.401,0x626e76)
}
function house(f){
  const ring=[[-21,-6.04],[-18,3.88],[-10.83,16.27],[-5.19,20.38],[12.7,20.38],[20,13.3],[24,4.17],[12.41,-18.39],
    [3.28,-23.67],[-5.56,-23.67],[-13.61,-18.84]]
  const high=(y,f)=>ring.map(([x,z])=>[x*f,y,z*f])
  f.shell(high(110.52,.94),high(113.33,.94),0xaeb6b3,0x777c79)
  f.shell(high(113.32,.799),high(114.776,.794),0x7e878a,0x90918b)
  machinery(f,.796,-5.122,12.701,9.526,114.69,1.374)
  for(const j of [0,2,4,6,7,8,9]){
    const [x,z]=ring[j]
    f.box(x,.163,z,.876,110.766,.876,0x282c30)
  }
  for(const [x,z] of [[-9,-9],[11.48,6.09]])f.mast(x,113.332,z,4.183)
}
function aon(f){
  const black=0x292c31,grey=0x888e8a
  const ring=[[-111.3,-14.75],[-111.3,10.75],[-107.93,16.08],[-74.6,16.08],[-74.6,-14.75],[-78.33,-19.41],[-107.93,-19.41]]
  const level=y=>ring.map(([x,z])=>[(x+93)*1.011-93,y,(z+1.6)*1.011-1.6])
  f.shell(level(86.651),level(91.998),black,grey)
  machinery(f,-93.41,-2.378,15.802,14.319,91.92,1.978)
  word(f,'AON',[-93.201,87.817,-19.781],3.34,10.95,wall)
  for(let i=0;i<7;i++){
    const x=-107.713+i*4.913
    blade(f,x,-19.521,6.297,86.658,.477,black)
    blade(f,x,16.192,6.297,86.658,.477,black,[0,0,1])
  }
  f.mast(-84.599,92.1,3.284,6.592)
}
function bronze(f){
  const d=0x846e55
  f.box(18.89,82.71,-87.142,50.335,1.076,26.397,d,0x878786)
  machinery(f,27.476,-86.281,14.26,14.451,83.713,3.377)
  machinery(f,3.866,-87.415,8.211,12.619,83.688,3.092)
  for(let j=0;j<17;j++){
    const x=-6.791+3.196*j
    blade(f,x,-102.481,17.1,82.938,.254,d)
  }
}

export const secondary={voco,oaks,victoria,quayWest,parkResidences,shortland,house,aon,bronze}
