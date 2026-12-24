import {courtLevel,lampBase,flights,panels,railings,railLevel,standards} from './architecture-memorial-plan.js'
import {hash} from './world-math.js'

// The two fields of diagonal flags, stepped pale perimeter and dark
// chevrons are measured from the 7.5 cm image. Texture coordinates
// run across the full court so that no two adjacent flags share the
// same crop of the stone grain.
const palette=[0x888881,0x82847f,0x8d8d86,0x898a85,0x878880,0x91918a]
const trim=[0xa09d91,0x9b998e,0xa7a296,0xa29e92]
const basalt=[0x70726f,0x6e706c,0x767672,0x767874,0x71736e]
const limestone=[0xcdc9bb,0xc5c2b5,0xc8c6ba,0xd1ccc0,0xcbc9bf]
const stone=0x808079,granite=0x92928b,iron=0x393e3b
const mix=(a,b,t)=>a+(b-a)*t
const V=35.57

function flag(b,p,l,r,a,c,d,e,col,h=0){
  const point=(u,v)=>[u,p.y(u,v)+h,v]
  b.face('path',col,point(l,c),point(r,e),point(r,d),point(l,a),
    [l/2.8,c/2.8,r/2.8,e/2.8,r/2.8,d/2.8,l/2.8,a/2.8])
}
function shade(m,v){
  const t=Math.abs(v-V)
  if(m<5.09&&t<5.76)return basalt
  const edge=m<7.62?8.03:m<11.27?7.17:6.29
  if(t<4.48&&m>10.68&&m<33.88&&m+t>14.88)return basalt
  if(t<edge&&(t>edge-1.6||m>34.19)&&m<35.72)return trim
  if(m>41.46||t>12.74)return basalt
  return palette
}

// Clip the diagonal setts against the ends and inward points of the
// field. Cutting the actual faces avoids broad decal strips at eye level.
function cut(points,a,b,c){
  const result=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const u=p[0]*a+p[1]*b-c,v=q[0]*a+q[1]*b-c
    if(u>=0)result.push(p)
    if((u>0&&v<0)||(u<0&&v>0))result.push([mix(p[0],q[0],u/(u-v)),mix(p[1],q[1],u/(u-v))])
  }
  return result
}
function diagonals(b){
  const stride=b.level?1.27:.635,d=stride-.008
  for(const side of [-1,1])for(const half of [-1,1]){
    for(let i=-1;i<23/stride+1;i++)for(let j=-1;j<3.61/stride+1;j++){
      if((i+j)&1)continue
      const x=11.566+i*stride,z=j*stride
      const tile=[[x,z+d],[x+d,z],[x,z-d],[x-d,z]]
      const polygon=cut(cut(cut(cut(tile,0,1,0),0,-1,-3.563),-1,0,-33.014),1,1,15.986)
      if(polygon.length<3)continue
      if(side*half<0)polygon.reverse()
      const pts=polygon.map(([x,z])=>[x*side,courtLevel(V+z*half)+.013,V+z*half])
      const col=palette[hash(i,j,side+27)%palette.length]
      for(let n=1;n+1<pts.length;n++){
        const [a,c,e]=[pts[0],pts[n],pts[n+1]]
        const area=(c[2]-a[2])*(e[0]-a[0])-(c[0]-a[0])*(e[2]-a[2])
        if(area>.00001)b.face('path',col,a,c,e,null,[a[0]/2.8,a[2]/2.8,c[0]/2.8,c[2]/2.8,e[0]/2.8,e[2]/2.8])
      }
    }
  }
}

function surface(b,p){
  const {a,aa,b:c,bb:e,l,r,kind,y}=p
  const step=kind==='step',court=kind==='court',light=!court&&!step&&kind!=='rest'
  const base=light?0xc7c4b9:stone
  const detail=b.level<2&&!step
  flag(b,p,l,r,a,c,aa,e,detail?(light?0x99978e:0x595954):base,detail?-.018:0)
  if(detail){
    const pitch=b.level?1.86:.938
    const n=court?(b.level?48:96):Math.max(1,Math.round((r-l)/pitch))
    const m=court?(b.level?15:30):Math.max(1,Math.round((Math.max(c-a,e-aa))/pitch))
    const gap=b.level?.003:.0054
    for(let i=0;i<n;i++){
      const x=mix(l,r,i/n)+gap,u=mix(l,r,(i+1)/n)-gap
      const low=t=>mix(mix(a,aa,(x-l)/(r-l)),mix(c,e,(x-l)/(r-l)),t)
      const high=t=>mix(mix(a,aa,(u-l)/(r-l)),mix(c,e,(u-l)/(r-l)),t)
      for(let j=0;j<m;j++){
        const v=low(j/m)+gap,w=low((j+1)/m)-gap
        const z=high(j/m)+gap,f=high((j+1)/m)-gap
        if(v>=w||z>=f)continue
        const centre=Math.abs((x+u)*.5)
        let colours=court?shade(centre,(w+v)*.5):light?limestone:palette
        if(kind==='apron'&&Math.abs((centre+.14)%4-.31)<.421)colours=trim
        const col=colours[hash(i,j,501+Math.round(a))%colours.length]
        flag(b,p,x,u,v,w,z,f,col)
      }
    }
    if(court)diagonals(b)
  }
  // Each outside face has outward winding. Close the deck down to the
  // recessed ground, including underneath the two return ramps.
  const skirt=(x,z,u,v,drop)=>{
    const h=y(x,z),k=y(u,v)
    b.face('kerb',granite,[x,h-drop,z],[u,k-drop,v],[u,k-.001,v],[x,h-.001,z],null,[.53,.53,.96,.96])
  }
  if(!step)skirt(r,aa,l,a,.662)
  if(step){
    const h=y()
    b.face('kerb',0x797971,[l,h-p.rise-.013,c],[r,h-p.rise-.013,c],
      [r,h-.023,c],[l,h-.023,c],null,[.51,.51,.85,.85])
    b.face('kerb',0xa6a398,[l,h-.023,c],[r,h-.023,c],[r,h,c],[l,h,c])
    if(!b.level)for(let j=Math.ceil(l/1.62);j*1.62<r;j++){
      const x=j*1.62+(Math.round(a*8)%2)*.54
      if(x>r-.042)continue
      b.face('paint',0x61635f,[x,h+.005,c],[x+.01,h+.005,c],[x+.01,h+.005,a],[x,h+.005,a])
    }
  }else skirt(l,c,r,e,.664)
  skirt(l,a,l,c,.774)
  skirt(r,e,r,aa,.774)
}

function cheeks(b){
  for(const sign of [-1,1]){
    for(const {w,a,b:c,top,foot} of flights){
      const entry=a<2,d=a>40?1.187:.893
      const x=sign*(w+(entry?-.09:d*.5))
      if(entry){
        b.line(x,top+.902,a,x,foot+.902,c,.058,.055,iron,'metal')
        for(let i=0;i<=4;i++){
          const v=mix(a,c,i/4),y=mix(top,foot,i/4)
          b.pipe([x,y-.091,v],[x,y+.902,v],.026,iron,'metal',.026,6,false)
        }
        continue
      }
      b.line(x,top-.11,a,x,foot-.11,c,1.257,d-.057,stone,'kerb')
      b.line(x,top+.52,a,x,foot+.52,c,.145,d,granite,'kerb')
      for(const [v,y] of [[a,top],[c,foot]])b.box(x,y+.194,v,d,.773,.434,stone,'kerb',.65)
    }
    b.box(sign*18.055,75.75,19.09,.89,.938,.86,stone,'kerb',.58)
    for(const [a,z,c,v,k] of railings){
      const low=railLevel(a,z,k),high=railLevel(c,v,k)
      const n=Math.ceil(Math.hypot(c-a,v-z)/1.934)
      b.line(sign*a,low+.872,z,sign*c,high+.872,v,.045,.046,iron,'metal')
      if(b.level===2)continue
      for(let j=0;j<=n;j++){
        const x=sign*mix(a,c,j/n),h=mix(low,high,j/n),d=mix(z,v,j/n)
        b.pipe([x,h-.103,d],[x,h+.882,d],.022,iron,'metal',.022,6,false)
      }
    }
    // The two returns wrap a triangular planted bank. Close the
    // narrow wedges too, from the edges of both paved terraces.
    const turf=(...row)=>{
      const pts=row.map(([x,h,v])=>[sign*x,h-.07,v])
      if(sign<0)pts.reverse()
      b.face('lawn',0xb4c78d,...pts)
    }
    const low=railLevel(21.17,19.15,0),high=railLevel(21.17,16.23,1)
    const a=[21.17,high,16.23],c=[21.17,low,19.15]
    turf([18.52,high,16.23],[18.52,low,19.15],c,a)
    turf(a,c,[40.17,75.673,17.13])
    turf([21.17,high,12.47],[40.17,75.673,14.56],[40.17,high,12.47])
    turf([40.17,high,12.47],[40.17,75.673,14.56],[42.51,75.673,14.56],[42.51,high,12.47])
    turf([21.17,low,22.12],[40.17,low,22.12],[40.17,75.673,19.82])
    turf([40.17,75.673,19.82],[40.17,low,22.12],[42.51,low,22.12],[42.51,75.673,19.82])
    const x=sign*42.378
    b.line(x,courtLevel(22.12)-.144,22.12,x,courtLevel(49.02)-.144,49.02,.783,.838,stone,'kerb')
    for(const v of [22.51,48.63]){
      b.box(31.8*sign,courtLevel(v)-.112,v,21.18,.718,.78,stone,'kerb',.639)
      b.box(sign*41.372,courtLevel(v)+.073,v+(v>35?-1:1),2.112,.391,1.485,granite,'kerb')
    }
  }
}

function lantern(b,x,v){
  const base=lampBase(x,v)
  const pale=0xd9d5c8
  b.at(x,base,v,0,()=>{
    b.hit(0,0,.732,.732)
    b.box(0,.153,0,.782,.375,.782,granite,'kerb')
    b.box(0,.565,0,.514,.455,.514,pale)
    b.pipe([0,.735,0],[0,4.685,0],.186,pale,'paint',.089,8)
    b.pipe([0,4.571,0],[0,5.249,0],.101,pale,'paint',.042,7)
    b.box(0,4.66,0,1.53,.073,.111,pale)
    for(const sign of [-1,1]){
      const a=sign*.631
      b.line(0,4.363,0,a,4.675,0,.047,.042,pale)
      b.pipe([a,4.636,0],[a,4.895,0],.064,iron,'metal',.148,8)
      b.pipe([a,4.855,0],[a,5.296,0],.133,0xe7e2cd,'archLantern',.248,8)
      b.pipe([a,5.296,0],[a,5.467,0],.265,iron,'metal',.036,8)
      b.pipe([a,5.451,0],[a,5.616,0],.032,iron,'metal',.017,5)
      if(!b.level)for(const dx of [-1,1])
        b.line(a+dx*.126,4.861,0,a+dx*.233,5.296,0,.024,.024,iron,'metal')
    }
  })
}
export function memorialPaving(b){
  for(const panel of panels)surface(b,panel)
  cheeks(b)
  for(const [u,v] of standards)for(const sign of [-1,1])lantern(b,u*sign,v)
}
