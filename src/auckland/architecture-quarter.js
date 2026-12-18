// Apartment, office and hotel facades along the tram route. Bearings,
// recesses and roof crest levels follow the measured local envelopes.
// https://www.cntraveler.com/hotels/auckland/park-hyatt-auckland
// https://www.nzia.co.nz/awards/local-architecture-awards/12-madden-street/8072
// https://architecturenow.co.nz/articles/first-look-30-madden/
// https://www.oneroof.co.nz/property/auckland/auckland-central/58-gaunt-street/Fm22x
// https://www.interest.co.nz/business/137498/air-new-zealand-would-be-better-placed-ride-out-its-current-turbulence-if-it-had
import {band,fins,cabinet} from './architecture-cityside.js'
import {word} from './architecture-frame.js'

const ink=0x272b2c,black=0x292826,brass=0xb98f60,timber=0x79513e,steel=0x566061
const white=0xe2ded4,cream=0xc7c6c1,grey=0x999c99,zinc=0x757b7b,ash=0xb8bcbb

// Each local plane faces the street. A strip suffices for thin blades at
// city scale. Nearby, the full-depth returns shade the recessed glazing.
function street(f,x,z,u,v){
  const w=Math.hypot(u-x,v-z),dx=(u-x)/w,dz=(v-z)/w
  const n=[-dz,0,dx],p=(a,y,d)=>[x+a*dx-d*dz,y,z+a*dz+d*dx]
  function horizontal(y,h,d,col,depth=.23,l=0,r=w){
    band(f,p(l,y,d),p(r,y,d),h,col,n,depth)
  }
  function post(a,y,t,d,b,col,depth=.28){
    if(f.far)f.strip(p(a,y,d),p(a,t,d),b,col,n)
    else{
      const [x,,z]=p(a,y,d)
      f.box(x,y,z,b*Math.abs(dx)+depth*Math.abs(dz),t-y,
        b*Math.abs(dz)+depth*Math.abs(dx),col,col,true)
    }
  }
  function soffit(y,d,out,col,l=0,r=w){
    if(f.far)return
    f.face(col,p(l,y,d),p(r,y,d),p(r,y,out),p(l,y,out))
  }
  function pane(a,b,y,t,d,colour,cols,rows){
    f.glass(colour,0,cols,rows,p(a,y,d),p(b,y,d),p(b,t,d),p(a,t,d))
  }
  return {w,p,n,post,horizontal,soffit,pane}
}
function hyatt(f){
  const bronze=0x805a43,edge=0x483d34,umber=0x523d35,copper=0x9b6b4d
  const levels=[4.291,8.119,11.937,15.756,19.571,23.422]
  function veil(s,cols){
    const {w,post,horizontal,soffit,pane}=s
    const pitch=w/cols
    for(const y of levels){
      horizontal(y,.263,.47,edge,.928)
      horizontal(y+.139,.076,.931,copper,.056)
      soffit(y-.124,-.156,.924,bronze)
      if(!f.far&&y<23)horizontal(y+1.126,.068,.917,brass,.069)
    }
    for(let j=0;j<=cols;j++){
      post(j*pitch,4.162,23.595,.593,.223,bronze,.76)
      if(!f.far&&j<cols){
        for(const d of [.33,.67])post((j+d)*pitch,4.371,23.469,.51,.082,umber,.382)
      }
    }
    // Sliding wood screens gather in groups, leaving alternating views
    // into the suites. Avoid a continuous dark curtain at a distance.
    for(let j=0;j<cols;j++){
      const a=pitch*j,l=a+pitch*.059,r=a+pitch*.962
      const top=j%5===4?3:5,low=(j*19)%7<3?0:3
      if(low>=top)continue
      if(f.far)post(l+.48,levels[low],levels[top],.963,.88,bronze)
      else for(let k=0;k<6;k++)post(l+k*.166,levels[low],levels[top],.99,.095,copper,.135)
      if(j%7===2)pane(l+.9,r,levels[low],levels[top],.468,0x453732,3,top-low)
    }
  }
  for(const [x,z,u,v,n] of [
    [0,3.09,0,102.883,23],[53.7,103.312,53.7,2.649,23],
    [35.141,3.139,.081,3.171,8],[46.431,0,35.109,.073,3],[53.718,2.652,46.436,2.652,2],
    [0,102.889,7.131,102.889,2],[7.082,106.23,18.297,106.231,3],[18.333,103.426,53.688,103.268,8]
  ])veil(street(f,x,z,u,v),n)
  for(const d of [-1,1]){
    const z=d<0?13.388:92.812
    const x=27.486
    f.box(x,23.377,z-7.043*d,10.971,7.344,14.171,black,steel)
    f.box(x,30.666,z-7.043*d,11.231,.163,14.33,0x555757,zinc)
    word(f,'PARK HYATT',[x,29.299,z+d*.119],.837,9.794,white,[d,0])
    f.line([x,30.791,z-5.044*d],[x,33.747,z-5.044*d],.076,ash)
    const u=27.488+11.763*d
    f.box(u,28.063,52.837,.432,1.052,52.716,ink)
    fins(f,u,26.656,u,78.954,23.518,28.276,13,.318,.337,edge)
  }
  f.box(27.4,27.961,52.833,24.41,.249,53.421,zinc,0x74746f)
  cabinet(f,27.184,60.149,13.377,22.492,28.12,1.837,black)
  cabinet(f,23.784,38.209,8.264,11.103,28.192,1.234)
  for(const [x,z] of [[40.729,6.146],[12.211,99.241]]){
    f.box(x,23.451,z,11.613,2.128,11.822,0x405059)
    f.box(x,25.435,z,12.73,.353,12.711,ink,0x757b7b,true)
  }
}
function grid(f){
  const cedar=0x846044,mid=0x54463c,clad=0x393a39
  const roof=25.433
  for(const [x,z,u,v,cols] of [
    [31.27,-.013,.026,0,6],[.031,0,0,56.019,10],
    [0,56.018,29.321,56.04,6],[29.338,56.041,29.333,16.118,7],
    [31.238,16.138,31.262,0,3]
  ]){
    const {horizontal,post,w,soffit}=street(f,x,z,u,v)
    for(let j=0;j<=5;j++)horizontal(5.649+3.932*j,.316,.324,mid,.723)
    horizontal(25.469,.43,.354,clad,.812)
    for(let i=0;i<=cols;i++)post(i*w/cols,5.54,roof,.352,.237,cedar,.768)
    for(let j=1;j<cols;j+=4){
      const a=j*w/cols,b=Math.min(w,(j+2)*w/cols)
      const lo=j%5===1?9.62:17.495,hi=lo+7.857
      for(const y of [lo,hi]){
        horizontal(y,.426,.944,cream,1.855,a,b)
        soffit(y-.209,.147,1.901,timber,a,b)
      }
      for(const x of [a,b])post(x,lo,hi,.906,.442,white,1.948)
      horizontal(lo+3.932,.239,.817,ink,1.639,a,b)
      if(!f.far)for(const y of [lo,lo+3.932])horizontal(y+1.071,.074,1.833,steel,.064,a,b)
    }
  }
  // Deep north canopy with a warm soffit over the two-storey lobby.
  f.box(15.741,7.862,-1.279,31.893,.483,3.02,clad,steel,true)
  for(const x of [.947,10.676,20.403,30.067])f.box(x,-.324,-2.064,.282,8.383,.311,ink)
  f.box(15.202,25.351,28.274,14.078,3.192,30.317,clad,zinc)
  f.box(15.202,28.48,28.274,14.466,.237,30.584,ink,steel)
  cabinet(f,13.712,28.374,8.537,14.813,28.703,.688)
}
function madden(f){
  const wood=0x997354,rails=0x536060
  function stands(s,rows,units,base,major){
    const {w,horizontal,post,soffit}=s
    const pitch=3.296,h=base+rows*pitch,d=major?1.278:.607
    for(let k=0;k<=rows;k++){
      const y=base+k*pitch
      horizontal(y,.314,d,white,d+.078)
      soffit(y-.169,-.062,d*1.5,wood)
      if(k===rows)continue
      horizontal(y+.244,.144,d,wood,d+.068)
      if(!f.far){
        horizontal(y+1.196,.067,d*1.467,rails,.09)
        for(let j=0;j<units;j++){
          post((j+.5)*w/units,y+.187,y+1.196,d*1.46,.046,ash,.07)
        }
      }
    }
    for(let j=0;j<=units;j++){
      const left=j*w/units
      const concrete=j%3===0||j===units
      post(left,base-.138,h+.151,concrete?d:d*.56,concrete?.424:.342,
        concrete?white:0xac967f,concrete?d*1.194:d*.775)
    }
  }
  function tower(l,r,top,count){
    const n=.413,t=63.603
    stands(street(f,r,n,l,n),count,3,7.04,false)
    stands(street(f,l,t,r,t),count,3,7.04,false)
    stands(street(f,l,n,l,t),count,9,7.04,true)
    stands(street(f,r,t,r,n),count,9,7.04,true)
    f.box((l+r)*.5,top-.061,31.89,r-l+1.331,.223,64.628,white,0x828585,true)
    cabinet(f,(l+r)*.5,50.121,8.953,14.456,top+.098,1.828)
  }
  tower(.698,20.055,23.55,5)
  tower(57.353,78.771,30.061,7)
  const h=30.109
  stands(street(f,57.951,.55,57.951,27.95),4,5,h,false)
  stands(street(f,68.59,27.95,68.59,.55),4,5,h,false)
  stands(street(f,68.59,.519,57.935,.519),4,2,h,false)
  f.box(63.211,43.214,14.248,11.53,.374,28.102,white,zinc)
  cabinet(f,63.297,14.701,6.322,7.533,43.561,.662)
  // Recessed planted court over the shared garage.
  f.box(38.94,6.989,31.73,33.148,.128,59.793,0x75765c,0x707556)
  for(const x of [24.867,51.419]){
    for(const z of [9.25,27.513,47.306]){
      f.box(x,7.05,z,3.081,.471,12.656,cream,0x49533d)
      f.box(x,7.479,z,2.697,.648,12.153,0x42543d,0x5f733f)
    }
  }
}

function gaunt(f){
  const concrete=0xcac6bc,pine=0x9d7653
  function east(s){
    const {post,w,pane,horizontal}=s
    const m=w*.5
    for(const x of [0,m-2.093,m+2.093,w]){
      post(x,8.191,29.689,.611,1.154,concrete,1.443)
    }
    post(m,8.156,29.679,.091,3.717,pine,.291)
    for(let j=0;j<2;j++){
      const a=j===0?1.359:m+3.374
      const pitch=(m-4.613)/9
      for(let i=0;i<=9;i++){
        const x=a+pitch*i
        post(x,8.017,29.557,.44,.194,ink,.95)
        if(i===9)continue
        for(let y=0;y<5;y++){
          if((i+y*3)%2!==1)continue
          pane(x+.115,x+pitch-.115,8.84+y*4.171,11.024+y*4.171,.981,0x8a9899,1,1)
        }
      }
    }
    horizontal(8.027,.334,.347,ink,.848)
  }
  function long(s){
    const {w,post,horizontal}=s
    const pitch=w/29
    for(let j=0;j<=5;j++){
      const y=8.262+4.117*j
      horizontal(y,.449,.29,concrete,.547)
      if(j===5)continue
      for(let k=0;k<29;k++){
        const body=(k%5===0||(k+j)%3===1)&&k>0
        if(body)post(pitch*(k+.505),y+.171,y+4.042,.319,pitch*.927,white,.425)
        else if(!f.far)post(pitch*k,y+.116,y+4.167,.291,.076,zinc,.145)
      }
    }
    horizontal(4.049,.271,.439,steel,.971)
    horizontal(29.173,1.437,.492,concrete,.848)
  }
  east(street(f,.016,.086,0,42.934))
  east(street(f,69.914,43.336,69.226,.052))
  long(street(f,69.282,.068,.018,0))
  long(street(f,0,42.94,69.929,43.348))
  f.box(34.871,29.661,21.377,74.258,.364,47.519,ash,0x8d908f,true)
  f.box(34.871,29.273,21.377,73.875,.39,47.211,pine,pine,true)
  f.box(35.407,29.937,21.706,53.978,2.122,24.886,0x535c5d,0x878c8d)
  for(const x of [23.609,47.886])cabinet(f,x,21.775,12.447,19.287,31.987,.481)
  f.box(8.629,27.316,-1.041,13.226,2.263,.11,0x24385c)
  word(f,'DATACOM',[8.629,27.743,-1.143],1.256,11.332,white)
}
function airNZ(f){
  const edges=[
    [24.778,-.025,1.511,-.035],[79.979,0,59.383,0],[59.31,15.587,24.839,15.587],
    [1.513,0,1.493,35.594],[80,47.304,79.978,.022],
    [0,45,25.21,45],[30.123,47.533,40.585,47.476],[40.553,49.242,55.229,49.226],
    [59.39,48.817,75,48.839]
  ]
  for(const [x,z,u,v] of edges){
    const {w,horizontal,post}=street(f,x,z,u,v)
    for(let j=0;j<=5;j++){
      const y=4.513+4.097*j
      horizontal(y,j===5?.56:1.639,.166,white,.376)
      if(!f.far&&j!==5)horizontal(y-.826,.073,.23,cream,.358)
    }
    for(const k of [0,w])post(k,4.081,25.341,.198,.427,white,.411)
    if(z>1)continue
    horizontal(4.282,.265,1.732,ash,3.591)
    horizontal(25.199,.244,1.871,cream,3.871)
  }
  cabin(f,13.043,21.357,14.324,26.493)
  cabin(f,68.817,34.983,13.325,19.903)
  cabinet(f,42.186,34.127,17.371,8.31,25.187,1.428)
  word(f,'AIR NEW ZEALAND',[13.126,8.137,-.413],.953,19.184,ink)
}
function cabin(f,x,z,w,d){
  f.box(x,25.191,z,w,1.918,d,0x686f70,0x8a9090)
  f.box(x,27.018,z,w+.281,.177,d+.274,ash,0x999d9c)
  cabinet(f,x,z,w*.516,d*.561,27.184,.417)
}
export const quarter={hyatt,grid,madden,gaunt,airNZ}
