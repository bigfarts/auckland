// Shallow sheet-metal hips. Edges were fit separately to returns on
// either side of each change of direction. Inner folds have no fascia.
import {frame} from './architecture-frame.js'
import {facets,plane,level,knots,at} from './architecture-wing-math.js'
import {turn,end} from './architecture-northbridge-plan.js'

const pale=0xd8d8d3,edge=0x797c7e,cap=0xc3c6c7,metal=0xb1b4b7,soffit=0x997b63
const rect=(l,r,t,d)=>[[l,t],[l,d],[r,d],[r,t]]
function sheet(f,y,ring,planes,internal=[]){
  const base=([u,v])=>[u,y,v]
  const high=([u,v])=>[u,level(planes,u,v),v]
  for(let j=2;j<ring.length;j++)f.face(soffit,base(ring[0]),base(ring[j]),base(ring[j-1]))
  for(const [j,a] of ring.entries()){
    if(internal.includes(j))continue
    const b=ring[(j+1)%ring.length]
    let A=a
    for(const t of knots(planes,a,b).slice(1)){
      const B=at(a,b,t)
      if(Math.hypot(B[0]-A[0],B[1]-A[1])>.002){
        f.face(edge,base(A),base(B),high(B),high(A))
        if(!f.far)f.strip([A[0],y+.029,A[1]],[B[0],y+.029,B[1]],.062,cap,
          [A[1]-B[1],0,B[0]-A[0]])
      }
      A=B
    }
  }
  facets([[null,planes,ring]],(poly,p)=>{
    const P=poly.map(([u,v])=>[u,plane(p,u,v),v])
    const centre=[0,1,2].map(k=>P.reduce((a,q)=>a+q[k],0)/P.length)
    for(const [k,a] of P.entries()){
      const b=P[(k+1)%P.length]
      if(Math.hypot(b[0]-a[0],b[2]-a[2])<.002)continue
      f.face(metal,a,b,centre,null,27)
      if(!f.far&&planes.some(q=>q[0]<p[0]&&Math.abs(plane(q,a[0],a[2])-a[1])<.0001&&
        Math.abs(plane(q,b[0],b[2])-b[1])<.0001)){
        f.strip([a[0],a[1]+.035,a[2]],[b[0],b[1]+.035,b[2]],.226,cap,[0,1,0])
      }
    }
  })
}

// Rows on the street and garden slopes are visible in the aerial.
// Keep them parallel to the actual eaves on all streaming tiers.
function panels(f,p,rows,cross=false){
  const pos=(x,z,d)=>{
    const [u,v]=cross?[z,x]:[x,z]
    return [u,plane(p,u,v)+d,v]
  }
  const strip=(x,z,r,v,d,color)=>{
    const q=rect(x,r,z,v).map(([x,z])=>pos(x,z,d))
    f.face(color,...(cross?q.reverse():q))
  }
  for(const [x,a,d] of rows){
    const r=x+1.729
    strip(x,a,r,d,.054,0x616669)
    strip(x+.028,a+.035,r-.028,d-.035,.089,0x333940)
    if(f.coarse)continue
    const n=Math.round((d-a)/1.034)
    for(let k=1;k<n;k++){
      const v=a+(d-a)*k/n
      strip(x,v-.017,r,v+.017,.101,0x919594)
    }
  }
}

function endeavour(f){
  const w=[33.351,.17605,-.00137],e=[36.591,-.17972,.00156]
  const n=[42.799,0,.17867],r=[36.721,-.176,.0015]
  sheet(f,33.263,rect(-.32,15.51,-52.13,-42.42),[w,e,n])
  sheet(f,33.263,rect(.63,16.94,-42.42,-8.86),[w,r])
  const cross=[[.63,-8.86],[.63,end.line(.63,-40.7)],[16.94,end.line(16.94,-40.7)],[16.94,-8.86]]
  sheet(f,34.303,cross,[[34.591,.10981,.00616]])
  // A clerestory under the raised mono-pitch at the return to Fernlea.
  const rim=[[.94,-8.91],[.94,end.line(.94,-40.91)],[16.22,end.line(16.22,-40.91)],[16.22,-8.91]]
  f.shell(rim.map(([x,z])=>[x,33.227,z]),rim.map(([x,z])=>[x,34.307,z]),0x565758)
  panels(f,r,[[10.57,-39.01,-13.57],[12.38,-37.11,-15.62]])
}
function fernlea(f){
  const e=[36.728,-.176,0],w=[33.089,.1745,-.00029]
  sheet(f,33.276,rect(2.36,18.61,-40.9,.18),[w,e])
  panels(f,e,[[11.99,-39.29,-16.22],[13.79,-39.29,-16.22],[15.61,-30.89,-18.48],
    [11.99,-10.79,-.66],[13.79,-10.79,-.66]])
}
function gardenia(b,f){
  const w=[39.396,.176,-.0006],e=[42.743,-.176,0],front=[39.767,0,.176],back=[46.029,0,-.176]
  const large=[43.183,-.176,0],cut=[38.291,0,.176]
  // Along this diagonal the two hips meet at precisely the same height.
  const l=1.52,m=17.31,v=x=>(e[0]-cut[0])/.176-x
  sheet(f,39.455,[[l,-.56],[l,v(l)],[m,v(m)],[m,-.56]],[w,e,front,back],[1])
  sheet(f,39.455,[[l,v(l)],[l,36.94],[19.41,36.94],[19.41,v(m)],[m,v(m)]],
    [w,large,cut,back],[4])
  panels(f,e,[[9.71,8.02,12.2],[11.52,7.98,10.06]])
  panels(f,large,[[11.98,17.34,27.52],[13.77,15.39,29.67],[15.57,13.47,31.48]])
  const t=frame(b,turn.axis,0)
  const east=[44.423,-.18168,-.00071]
  sheet(t,41.457,[[1.63,-4.36],[1.63,15.09],[15.23,16.78],[15.23,-2.7]],
    [[41.3517,.17776,.00167],[44.366,.02139,-.17839],east,[42.537,-.02075,.17701]])
  panels(t,east,[[9.28,4.26,10.37],[11.11,3.31,11.49]])
}
function hauraki(f){
  const n=[39.844,-.00007,.176]
  sheet(f,39.397,rect(-41.61,2.78,-.94,17.5),
    [[42.757,.00122,-.17609],n,[46.926,.17495,.00156]])
  panels(f,n,[[.47,-38.03,-.35],[2.33,-35.19,-1.25],[4.13,-34.11,-4.03]],true)
}
// The sloping service roofs sit below a level parapet. Each one has
// a measured fall towards the apartment building.
const service=[
  [35.2922,-.105,.0001],[35.4312,-.102,-.0013],[41.4663,-.0982,.0014],[39.7521,.0011,.092]
]
export function northbridgeRoof(b,u,index){
  const f=frame(b,u.coords.axis,0)
  if(index===0)endeavour(f)
  if(index===1)fernlea(f)
  if(index===2)gardenia(b,f)
  if(index===3)hauraki(f)
  const [l,r,t,d,y]=u.lift
  const south=index===3
  const top=y-1.018
  const [a,c]=south?[t,d]:[l,r]
  const [p,q]=south?[l,r]:[t,d]
  const slope=service[index]
  const ring=rect(l,r,t,d)
  f.face(metal,...ring.map(([x,z])=>[x,plane(slope,x,z),z]),27)
  for(const x of [l,r])f.box(x,top,(t+d)*.5,.127,y-top,d-t,pale,edge)
  for(const v of [t,d])f.box((l+r)*.5,top,v,r-l,y-top,.126,pale,edge)
  for(const [x,z,w,h] of [[.42,.346,.83,.36],[.61,.72,1.28,.42]]){
    const U=a+(c-a)*x,V=p+(q-p)*z
    const l=south?V:U,t=south?U:V
    f.box(l,plane(slope,l,t)-.103,t,w,h,.836,0x999b9b,0xc2c6c8)
  }
}
