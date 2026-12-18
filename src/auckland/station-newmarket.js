import {stationStrip} from './night-lamps-strips.js'
import {stations,groundPoint,section,localPoint} from './station-index.js'
import {sign} from './station-furniture.js'
import {newmarketHall} from './station-routes.js'
import {guard} from './station-passages.js'

const [s,other]=stations.get('Newmarket')
const ceiling=66.235,deck=53.41,upper=newmarketHall
const dark=0x38404b,cast=0xadaea9,blue=0x293f86,steel=0x858b92
const pale=0xd7d7cf,timber=0xa88864
const at=(b,u,v=-5.55)=>b.covers(...groundPoint(s,u,v))
export const marketSupports=[18.42,27.76,37.1,46.44,68.744,78.084,87.424]
const centres=[-.472,-10.009]
function tree(b,u,v,top){
  const H=ceiling-3.291
  const radius=.336
  b.pipe([u,top-.138,v],[u,H,v],radius,cast,'metal',radius,b.level?8:15)
  if(b.level<2){
    b.pipe([u,H-.133,v],[u,H+.21,v],radius+.055,steel,'metal',radius+.055,11)
    b.pipe([u,top,v],[u,top+.712,v],radius+.023,steel,'metal',radius+.023,12)
    for(const dx of [-1,1])for(const dv of [-1,1]){
      const x=u+dx*.582,z=v+dv*.636
      b.line(u,H+.06,v,u+dx*2.674,ceiling-.167,v+dv*2.677,.249,.239,steel,'metal')
      b.line(u,H,v,x,H+.022,z,.043,.116,dark,'metal')
      b.box(x,H+.054,z,.344,.116,.298,dark,'metal')
      stationStrip(b,x,H-.012,z,.299,.028,.232,0xffeed6,top)
      b.box(x,H+.119,z,.262,.036,.207,0x3829e9,'stationLight')
    }
  }
  if(!b.level){
    for(let dy of [2.191,4.728,7.379]){
      if(top+dy<H-.15)b.pipe([u,top+dy,v],[u,top+dy+.022,v],radius+.004,0x656973,'metal',radius+.004,14)
    }
    b.box(u,top+1.353,v+.344,.206,.297,.022,dark)
  }
}
function roofBay(b,u,w){
  const centre=-5.298
  const H=ceiling
  // Split the floating canopy around the glazed longitudinal ridge.
  for(let d of [-1,1]){
    const z=centre+d*7.246
    b.box(u,H+.192,z,w+.026,.394,10.682,cast,'metal')
    b.box(u,H-.043,z,w+.027,.143,10.347,timber,'paint',.735)
    b.box(u,H+.16,centre+d*12.666,w+.041,.706,.18,dark,'metal')
    b.box(u,H-.203,centre+d*1.987,w+.014,.244,.246,steel,'metal')
    b.box(u,H-.252,centre+d*4.764,w+.021,.346,.242,0x66696f,'metal')
    if(!b.level){
      for(let k=0;k<8;k++){
        b.box(u,H-.119,centre+d*(2.135+k*1.313),w,.014,.023,0x525254,'metal')
      }
      for(let j=0;j<4;j++){
        const x=u+(j/4-.5)*w
        b.box(x,H-.119,z,.033,.018,10.378,0x56555a,'metal')
        for(let k=0;k<4;k++)b.box(x+w*.117,H-.134,centre+d*(2.737+k*2.625),w*.209,.021,1.093,0x7c624e)
      }
    }
  }
  b.box(u,H+.144,centre,w,.047,3.953,0x8a9fa8,'screenGlass')
  for(let i=0,n=b.level?2:5;i<n;i++){
    b.box(u+w*(i/n-.5),H+.045,centre,.096,.174,4.124,steel,'metal')
  }
  b.box(u-w*.5,H-.126,centre,.238,.301,4.381,dark,'metal')
}

function windowWall(b,u,w,v,side){
  // Wind screens frame the station against the apartment towers.
  const l=u-w*.5,r=u+w*.5
  const low=deck-.518,top=ceiling-.119
  const entrance=side>0&&Math.abs(u-73.04)<4.28
  b.box(l,(low+top)*.5,v,.169,top-low,.165,dark,'metal')
  for(const h of [low,deck+1.215,deck+3.071,deck+4.803,upper,upper+1.541,upper+3.115,upper+4.733,top]){
    if(entrance&&h<upper+3.115)continue
    b.box(u,h,v,w,.11,.114,dark,'metal')
  }
  const a=entrance?upper+3.115:low
  b.face('screenGlass',0x8aabad,[l,a,v],[r,a,v],[r,top,v],[l,top,v])
  if(!entrance){
    b.box(u,deck+.376,v,w,1.691,.154,0xadb2ae,'pierFace',.416)
    b.box(u,upper-.337,v,w,.654,.157,blue,'metal')
  }
  if(!b.level)for(const x of [u-w*.25,u,u+w*.25]){
    b.box(x,(top+a)*.5,v,.054,top-a,.069,dark,'metal')
  }
}

function marketEntrance(b){
  // An illuminated glass marker and the sloping fascia above Remuera
  // Road face the end of the link, 75 metres beyond the station hall.
  if(!at(b,163.18,-11.1))return
  b.at(163.138,58.727,-11.63,Math.PI/2+.181,()=>{
    for(const dir of [-1,1]){
      b.box(dir*4.776,1.712,-2.97,3.975,3.437,6.521,0x8f5846,'brick',.703)
      b.box(dir*4.776,.312,.352,3.971,.611,.225,cast,'pierFace')
      b.box(dir*4.776,1.492,.377,1.673,1.137,.088,dark,'metal')
      sign(b,'route',s.title,dir>0?1:2,dir*4.776,1.493,.425,.559,1.082)
    }
    b.box(0,3.349,-.179,14.008,.261,4.49,dark,'metal')
    b.at(0,3.984,1.236,0,()=>{
      b.box(0,0,-.926,14.446,.338,3.122,0x646673,'metal')
      sign(b,'name','NEWMARKET STATION',0,0,.369,.666,9.143,.874)
    },0,.074)
    const colours=[0x473cce,0x276ec7,0x22909f,0x6b77cb,0xa13792,0xaa503a]
    for(let j=0;j<6;j++)for(let k=0;k<3;k++){
      const x=5.421+k*.743,y=.548+j*1.023
      b.box(x,y,.474,.711,.991,.116,colours[(j+k)%6],'archSign')
      b.box(x+.372,y,.554,.03,1.083,.138,dark,'metal')
    }
    for(let j=0;j<=6;j++)b.box(6.186,j*1.023,.553,2.318,.037,.129,dark,'metal')
    for(let d of [-1,1])b.box(d*2.795,1.78,.419,.177,3.562,.243,steel,'metal')
  })
}

function lobby(b){
  if(!at(b,76,-5.5))return
  b.box(77.948,upper-.463,-5.536,22.8,.773,22.327,cast,'pierFace')
  b.box(66.623,upper-.241,-5.514,.126,.591,22.445,blue,'metal')
  for(const [a,c] of [[-16.491,-11.738],[-8.307,-1.924],[1.061,5.689]]){
    b.at(66.731,upper,0,-Math.PI/2,()=>guard(b,a,c,0,0,0,true))
  }
  for(const d of [-1,1]){
    b.box(75.316,upper+.062,d<0?-16.517:5.498,10.185,.156,.311,dark,'metal')
  }
  if(b.level===2)return
  // Narrow glazing frames on the lift shafts allow the through trains
  // to remain visible below the mezzanine.
  for(const [v,num] of [[-.367,'1 / 2'],[-9.864,'3 / 4']]){
    for(const l of [-1,1])for(const t of [-1,1]){
      b.box(81.1+l*1.163,58.139,v+t*.971,.096,9.468,.082,steel,'metal')
    }
    b.box(81.1,58.17,v,2.269,9.458,1.843,0xb6c2c9,'screenGlass')
    for(const y of [deck+.187,upper+.046,upper+2.774])b.box(81.1,y,v,2.387,.149,2.017,steel,'metal')
    b.at(79.906,upper+2.303,v,-Math.PI/2,()=>{
      b.box(0,0,0,1.997,.361,.092,0x213c98)
      sign(b,'name','Platforms '+num,0,0,0,.052,1.876,.342)
    })
  }
  b.at(67.121,upper+3.143,-5.014,Math.PI/2,()=>{
    b.box(0,0,0,3.819,.573,.135,dark)
    sign(b,'name','Newmarket',0,0,0,.071,3.544,.516)
    for(let x of [-1.228,1.228])b.box(x,1.914,0,.059,3.68,.048,steel,'metal')
  })
  for(const x of [71.03,71.962,74.114,75.071]){
    b.box(x,upper+.511,3.371,.179,.911,1.663,0xbebfbe,'metal')
    b.box(x,upper+1.,3.371,.197,.096,1.742,0x343b44)
    b.box(x,upper+1.048,2.735,.182,.048,.347,0x28955f,'stationLight')
  }
}

export function newmarket(b){
  if(Math.abs(b.cx-s.x)>166||Math.abs(b.cz-s.z)>213)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    const n=16,a=14.62,r=90.182,w=(r-a)/n
    for(let j=0;j<n;j++){
      const u=a+(j+.5)*w
      if(!at(b,u))continue
      roofBay(b,u,w)
      windowWall(b,u,w,-17.862,-1)
      windowWall(b,u,w,6.508,1)
    }
    for(const u of marketSupports)for(const v of centres){
      if(at(b,u,v))tree(b,u,v,u>67?upper:deck)
    }
    lobby(b)
    marketEntrance(b)
  })
}
