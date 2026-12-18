// The folded steel parapets and narrow blade rail below follow the
// built condition photographed by David St George for Isthmus.
// https://landezine-award.com/te-wananga/
import {heritageFence,eastLanding} from './quay-kiosk.js'
import {jitterSeed,within} from './world-math.js'
import {plazaBeds,plazaSoil,plazaLights,terrace,tread,head,heritage,grating,
        kupenga,soundings,plazaOutline,deckTop,point,basin} from './quay-plaza.js'
import {highFace,lowFace,apronHeight,expand,lip,top,sill,stair,portions,triangulate,netLevel,plazaLevel} from './quay-terraces.js'

const shell=0xacb8c6,edge=0x8a98a6,iron=0x353537,bronze=0x343439,black=0x27282b
const timber=0x865e44,stain=0x694937,dirty=0x645e56
const underside=2.192
const coord=(p,i,height)=>[p[i],typeof height==='number'?height:height(p[i],p[i+1]),p[i+1]]
const corner=(p,height)=>[p[0],height,p[2]]
const bedRadius=i=>[.245,.092,.535,.519,.16,.315,.556][i]
const value=(level,x,z)=>typeof level==='number'?level:level(x,z)

function horizontal(b,faces,col,id='shelf',solid=false){
  const uv=([x,y,z])=>[(.944*(x-1430)+.33*(z+1516)),(.944*(z+1516)-.33*(x-1430))]
  for(const [a,c,d] of faces){
    b.face(id,col,a,c,d,null,[...uv(a),...uv(c),...uv(d)])
    if(solid)b.face('harbourPile',dirty,corner(a,underside),corner(d,underside),corner(c,underside))
  }
}
// Join rings with continuous oriented metric UVs around mitred corners.
// A decreasing height darkens the undersides but leaves the top clean.
function band(b,p,q,lo,hi,col,id='paint',width=.12,light=.88,scale=1,closed=true){
  let total=0
  for(let i=0,n=p.length-(closed?0:2);i<n;i+=2){
    const j=(i+2)%p.length
    const a=coord(p,i,lo),c=coord(p,j,lo),d=coord(q,j,hi),e=coord(q,i,hi)
    const u=total/scale
    total+=Math.hypot(c[0]-a[0],c[2]-a[2])
    const v=total/scale,k=width/scale
    if(v-u<.0001)continue
    const tip=a[0]===e[0]&&a[1]===e[1]&&a[2]===e[2]
    const end=c[0]===d[0]&&c[1]===d[1]&&c[2]===d[2]
    if(tip&&end)continue
    if(tip)b.face(id,col,a,c,d,null,[u,0,v,0,v,k],[light,light,1])
    else if(end)b.face(id,col,a,c,e,null,[u,0,v,0,u,k],[light,light,1])
    else b.face(id,col,a,c,d,e,[u,0,v,0,v,k,u,k],[light,light,1,1])
  }
}
function face(b,p,y,h,col=iron,id='paint',light=.71){
  band(b,p,p,y,h,col,id,h-y,light)
}
function plinth(b,p,y,h,col=iron,id='paint'){
  face(b,p,y,h,col,id)
  horizontal(b,triangulate(p,[],h),col,id)
}

function terraceFaces(b){
  horizontal(b,highFace(),shell,'shelf',true)
  horizontal(b,lowFace(),edge,'shelf',true)
  for(const [i,d] of [[0,stair],[1,sill]]){
    const path=i?lip:tread,near=i?stair:deckTop
    band(b,path,path,d,near,0x8a8066,'harbourPile',.165,.424,1,false)
    const edge=expand(path,-.044,false)
    const line=(x,z)=>value(near,x,z)+.007
    band(b,path,edge,line,line,0xd9a638,'paint',.044,.84,1,false)
  }
  band(b,lip,tread,stair,stair,0xb9b7a6,'shelf',.37,.91,1,false)
  band(b,lip,tread,underside,underside,dirty,'harbourPile',.37,.57,1,false)
  // Ground outside the apertures is blanked by the same surveyed edge
  // mask as the channel. Only the continuous slab casts onto the tide.
  const side=(x,z)=>{
    for(let i=0;i<terrace.length;i+=2)if(terrace[i]===x&&terrace[i+1]===z)return sill(x,z)
    return top(x,z)
  }
  band(b,plazaOutline,plazaOutline,underside,side,0x948c83,'harbourPile',.86,.41)
  band(b,plazaOutline,expand(plazaOutline,.012),(x,z)=>side(x,z)-.016,(x,z)=>side(x,z)-.057,dirty,'paint',.029,.54)
}

function bladeRail(b,points,level){
  portions(points,(x,z,u,v,dx,dz,len)=>{
    const a=level(x,z),h=level(u,v)
    const nx=-dz,nz=dx
    const timberRail=(width,height,w,col)=>{
      const k=.05
      b.line(x+nx*k-dx*.018,a+height,z+nz*k-dz*.018,
        u+nx*k+dx*.018,h+height,v+nz*k+dz*.018,width,w,col)
    }
    if(b.level){
      timberRail(.112,.996,.122,timber)
      timberRail(.082,.087,.064,iron)
      for(const [px,pz,py] of [[x,z,a],[u,v,h]])b.box(px,py+.465,pz,.064,1.331,.063,iron)
    }else{
      const count=Math.max(1,Math.round(len/.143))
      const yaw=Math.atan2(-dz,dx)
      for(let i=0;i<count;i++){
        const t=(i+.5)/count
        const cx=x+(u-x)*t,cz=z+(v-z)*t,y=a+(h-a)*t
        // The twisted fins project over the side of the slab and show
        // only their narrow edge to someone walking along the board.
        b.at(cx,y,cz,yaw,()=>{
          b.at(0,.498,-.022,.097*Math.sin(t*6.28),()=>{
            const col=i%7?0x47433e:0x55504a
            b.face('paint',col,[-.06,-.731,-.016],[.026,-.731,-.016],[.015,.685,-.044],[-.016,.685,-.044])
            b.face('paint',col,[.026,-.731,-.016],[.026,-.731,.019],[.015,.685,.057],[.015,.685,-.044])
            b.face('paint',col,[-.06,-.731,.019],[-.016,.685,.057],[.015,.685,.057],[.026,-.731,.019])
            b.face('paint',col,[-.06,-.731,-.016],[-.016,.685,-.044],[-.016,.685,.057],[-.06,-.731,.019])
            b.face('paint',0x726d67,[-.016,.685,-.044],[.015,.685,-.044],[.015,.685,.057],[-.016,.685,.057])
          })
        })
      }
      timberRail(.016,1.055,.096,0xae7f58)
      timberRail(.026,.923,.081,black)
    }
  })
}

function planters(b){
  for(const [i,p] of plazaBeds.entries()){
    const w=bedRadius(i),q=expand(p,w),seat=i===1?plazaSoil+.024:deckTop+.416
    if(b.level){
      // Suspended, stiffened steel planters. Their bases stop clear of
      // the tidal surface. The soil datum is shared with every root flare.
      plinth(b,p,1.09,plazaSoil,0x423425,'harbourPile')
      band(b,p,p,plazaSoil-.05,seat-.011,stain,'harbourPile',.149)
      const frame=expand(p,Math.min(w*.49,.176))
      face(b,frame,deckTop-.154,seat-.126,black)
      band(b,p,q,seat,seat,timber,'boards',w,.73)
      band(b,p,q,seat-.153,seat-.153,stain,'boards',w,.46)
      face(b,q,seat-.154,seat,timber,'boards')
      if(i===1)continue
      portions(p,(x,z,u,v,dx,dz,len)=>{
        if(len<.36)return
        const n=Math.ceil(len/.78)
        for(let k=0;k<n;k++){
          const t=(k+.5)/n
          b.box(x+(u-x)*t,deckTop+.105,z+(v-z)*t,.162,.315,.141,black)
        }
      },true)
    }else{
      if(i===1)continue
      const r=expand(p,w+.012)
      band(b,q,r,seat,seat-.017,0xb17b55,'boards',.019)
      face(b,r,seat-.15,seat-.13,stain)
      portions(p,(x,z,u,v,dx,dz,len)=>{
        if(len<.45)return
        const n=Math.ceil(len/.539)
        for(let k=0;k<n;k++){
          const t=(k+.5)/n
          b.box(x+(u-x)*t,1.615,z+(v-z)*t,.092,1.064,.099,0x38312b)
        }
      },true)
    }
  }
}

function perforated(b,base,bulge,rim,h){
  let u=0
  for(let i=0;i<base.length;i+=2){
    const j=(i+2)%base.length,a=coord(base,i,h-.021),c=coord(base,j,h-.021)
    const d=coord(bulge,j,h+.829),e=coord(bulge,i,h+.829)
    const v=u+Math.hypot(c[0]-a[0],c[2]-a[2])/.745
    const t=.85/1.165
    b.face('collar',bronze,a,c,d,e,[u,0,v,0,v,t,u,t],[.759,.759,1,1])
    b.face('collar',0x424349,e,d,coord(rim,j,h+1.124),coord(rim,i,h+1.124),
      [u,t,v,t,v,1,u,1])
    u=v
  }
}
function openings(b){
  for(const [i,p] of soundings.entries()){
    const h=i?deckTop:deckTop-.33
    const inner=expand(p,-.074),base=expand(p,.137),bulge=expand(p,.306),top=expand(p,.196)
    const butt=expand(p,.311)
    if(b.level){
      // Use the same perforation stencil on the depth and colour passes
      // so the small holes also project sunlight across the deck.
      face(b,p,underside,h,0x534435,'harbourPile')
      perforated(b,base,bulge,top,h)
      band(b,top,inner,h+1.124,h+1.124,0x41434a,'paint',.274)
      face(b,inner,h+1.075,h+1.124,0x2f3032)
      band(b,p,inner,h+1.036,h+1.048,iron)
      band(b,p,base,h+.052,h+.052,0x332521)
      // The steel lip folds into the opening. The aperture is open to
      // the water, with suspended shellfish habitat visible below.
      const weight=i?[[780,476],[804,410],[789,429],[793,472],[806,456],[799,440]]:
        [[568,355],[578,337],[576,371],[588,366],[595,334]]
      for(const [u,v] of weight){
        const [x,z]=point(u,v)
        if(!within(p,x,z))continue
        const k=.311+(u%5)*.041
        const cx=(u>800||u>581&&u<620?1:-1)*1.647
        b.pipe([x+cx,underside+.016,z],[x,k,z],.016,0x23211d,'paint',.019,4,false)
        b.pipe([x,-.183,z],[x,k,z],.263,0x222320,'paint',.221,7)
        b.pipe([x,k,z],[x,k+.047,z],.184,0x5e6058,'paint',.106,8)
      }
    }else{
      band(b,bulge,butt,h+.828,h+.816,0x504947,'paint',.015)
      band(b,top,expand(p,.1965),h+1.104,h+1.113,0x5d5d5b)
      portions(base,(x,z,u,v,dx,dz,len)=>{
        if(len<.245)return
        for(let j=0;j<len-.06;j+=.234){
          for(const t of [.089,.18]){
            const x1=x+dx*j,z1=z+dz*j
            b.pipe([x1-dz*.027,h+t,z1+dx*.027],[x1+dz*.072,h+t,z1-dx*.072],.019,0x615343,'paint',.014,6)
          }
        }
      },true)
    }
  }
}


function suspendedNet(b){
  const y=deckTop
  // The suspended belts alternate over and under one another. Clip their
  // ends to the rounded aperture and sag progressively into its centre.
  const rim=expand(kupenga,.208)
  const a=.944,bz=.33
  const origin=point(285,491)
  const pitch=.085
  if(b.level){
    face(b,kupenga,underside,y,0x3e322b,'harbourPile')
    band(b,kupenga,rim,y+.019,y+.006,0x775648,'shelf',.209)
    band(b,kupenga,expand(kupenga,-.058),y+.019,y-.026,0x78564a,'shelf',.07)
    const rng=jitterSeed(971)
    for(const axis of [0,1]){
      const c=axis?bz:a,s=axis?-a:bz
      const walk=(x,z)=>[(x-origin[0])*c+(z-origin[1])*s,(z-origin[1])*c-(x-origin[0])*s]
      const anchors=portions(kupenga,(x,z)=>walk(x,z),true)
      for(let n=-50;n<=50;n++){
        const v=n*pitch,hits=[]
        for(let j=0;j<anchors.length;j++){
          const [x,z]=anchors[j],[u,w]=anchors[(j+1)%anchors.length]
          if((w>v)===(z>v))continue
          hits.push(x+(u-x)*(v-z)/(w-z))
        }
        if(hits.length!==2)continue
        const from=Math.min(...hits)-.027,to=Math.max(...hits)+.027
        const shade=axis?0x5e7336:0x465633
        const height=rng(.906,1.015)
        function belt(t,r){
          const x=origin[0]+c*t-s*(v+r),z=origin[1]+c*(v+r)+s*t
          const lift=(axis?-.009:.009)*Math.cos(t*Math.PI/pitch)*(n%2?-1:1)
          return [x,netLevel(x,z)+lift,z]
        }
        let last=from
        for(let j=Math.ceil(from/pitch);j<=Math.ceil(to/pitch);j++){
          const u=Math.min(to,j*pitch)
          if(u<=last)continue
          b.face('paint',shade,belt(last,-.034),belt(last,.034),belt(u,.034),belt(u,-.034),null,
            [height*.86,height,height*.925,height*.80])
          last=u
        }
      }
    }
    const dark=(x,z)=>apronHeight(x,z)-.021
    const lip=(x,z)=>apronHeight(x,z)+.006
    band(b,grating,grating,underside,dark,iron,'harbourPile',.916)
    horizontal(b,triangulate(grating,[],dark),0x362d2b,'paint')
    band(b,grating,expand(grating,.062),lip,lip,0x755341)
  }else{
    const centre=point(584,622)
    for(let j=-22;j<=22;j++){
      const x=centre[0]+j*.087
      let start=0,end=0
      for(let i=-31;i<32;i++){
        const z=centre[1]+i*.049
        if(!within(grating,x,z))continue
        if(!start)start=z
        end=z
      }
      if(start&&end>start)b.line(x,apronHeight(x,start)-.011,start,x,apronHeight(x,end)-.011,end,.024,.042,0x60453b)
    }
  }
}

// White concrete fender piles and wrapped steel dolphins at the mouth.
// The original OSM extraction covers the eastern seven of the nine.
const fenders=[[307,164],[390,184],[470,204],[554,202],[638,224],[716,246],[792,261],[873,282],[955,303]]
const supports=[[193,412],[263,391],[368,415],[485,363],[514,489],[538,593],[517,302],
  [633,334],[684,399],[586,588],[688,551],[786,338],[899,417],[952,477],[994,553],
  [1050,482],[896,564],[848,647],[806,553]]
function piles(b){
  if(b.level){
    for(const p of supports){
      const [x,z]=point(...p)
      b.pipe([x,-1.3,z],[x,underside+.02,z],.536,0x665e50,'harbourPile',.536,9,false)
      b.pipe([x,1.988,z],[x,underside,z],.538,0x746f61,'harbourPile',.62,10,false)
    }
  }
  for(let i=0;i<fenders.length;i++){
    const [x,z]=point(...fenders[i]),steel=i>=6,y=4.622-(i>=6?.198:0)
    if(b.level){
      b.pipe([x,-1.244,z],[x,y,z],.473,steel?0x303236:0x85827f,'harbourPile',.471,15)
      b.pipe([x,y-.081,z],[x,y+.006,z],.471,steel?0x6d6551:0xb1aba0,'paint',.432,15)
      if(steel)b.pipe([x,-.831,z],[x,1.75,z],.98,0x232528,'harbourPile',.981,14)
    }else{
      if(steel){
        b.pipe([x,1.75,z],[x,1.784,z],.973,0x181a19,'paint',.941,16)
        for(let j=0;j<10;j++){
          const a=j*.2*Math.PI,u=.782*Math.cos(a),v=.782*Math.sin(a)
          b.pipe([x+u,1.776,z+v],[x+u,1.812,z+v],.038,0x756f5f,'paint',.037,6)
        }
      }
      b.pipe([x,y+.004,z],[x,y+.032,z],.333,0xabafa8,'paint',.331,15)
    }
  }
}
function mussels(b,p){
  const rnd=jitterSeed(427)
  portions(p,(x,z,u,v,dx,dz,len)=>{
    if(len<1.47)return
    for(let t=.89;t<len-.25;t+=rnd(1.092,1.55)){
      const a=x+dx*t,c=z+dz*t
      const offset=rnd(.856,1.40),r=rnd(.139,.268)
      const cx=a+dz*offset,cz=c-dx*offset,h=rnd(.216,.469)
      if(within(plazaOutline,cx,cz))continue
      b.pipe([a,underside+.032,c],[cx,underside-.187,cz],.03,0x454040,'paint',.022,5,false)
      b.pipe([cx,underside-.187,cz],[cx,h,cz],.018,0x303330,'paint',.014,5,false)
      b.pipe([cx,-.418,cz],[cx,h,cz],r,0x1b2017,'paint',r*.754,8)
      b.pipe([cx,h,cz],[cx,h+.034,cz],r*.93,0x443928,'paint',r*.606,7)
      for(let j=0;j<12;j++){
        const angle=j*1.137
        const ex=cx+Math.cos(angle)*r*.781,ez=cz+Math.sin(angle)*r*.781
        const y=h*rnd(.49,1)
        b.pipe([ex,y-.12,ez],[ex,y,ez],.051,rnd()<.6?0x31302b:0x575243,'paint',.037,4)
      }
    }
  })
}
function mast(b,x,z,h){
  const y=plazaLevel(x,z)??deckTop
  b.at(x,y,z,-.33,()=>{
    if(b.level){
      b.pipe([0,-.031,0],[0,h,0],.094,0x494941,'paint',.043,8)
      b.pipe([0,0,0],[0,1.18,0],.133,0x5a5750,'paint',.118,9)
    }else{
      b.pipe([0,.003,0],[0,.061,0],.196,0x5f584a,'paint',.182,12)
      b.box(0,.548,.1,.105,.516,.045,0x4a493e)
      b.box(0,h-.128,0,.728,.056,.07,0x514938)
    }
    for(const s of [-1,1]){
      if(b.level)b.pipe([.35*s,h-.241,0],[.35*s,h+.016,0],.139,0x383737,'paint',.109,9)
      else{
        b.pipe([.35*s,h-.266,0],[.35*s,h-.224,0],.105,0xebdfc2,'paint',.111,8)
        b.pipe([.35*s,h+.014,0],[.35*s,h+.039,0],.107,0x70614b,'paint',.061,8)
      }
    }
  })
}

export function suspendedWharf(b){
  if(b.level)terraceFaces(b)
  const berth=[...plazaOutline.slice(terrace.length+head.length+2,terrace.length+head.length+4),...basin.slice(2)]
  bladeRail(b,terrace,sill)
  bladeRail(b,head,top)
  bladeRail(b,berth,top)
  for(const p of heritage)heritageFence(b,p,top)
  eastLanding(b)
  planters(b)
  openings(b)
  suspendedNet(b)
  piles(b)
  if(!b.level){mussels(b,terrace);mussels(b,head)}
  for(const p of plazaLights)mast(b,...p)
}
