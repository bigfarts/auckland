// North Wharf. Orthophoto BA32 1000 3502 resolves the raised clerestories,
// the photovoltaic banks, the old store's separate roof and the end bays.
// https://www.wynyard-quarter.co.nz/see-and-do/wynyard-pavilion/
// https://www.wynyard-quarter.co.nz/news/north-wharf-site-on-the-market/
// https://shade7.co.nz/news/tempest-outdoor-umbrella-shares-good-vibes-at-north-wharf/
// https://goodgeorgenorthwharf.co.nz/pages/functions
import {frame,word} from './architecture-frame.js'
import {wharfSites,wharfPots,wharfPotRow} from './architecture-wharf-plans.js'
const gun=0x343736,steel=0x879091,silver=0xb5b9b4,white=0xe6e3db
const sea=0x32666b,cedar=0x92563e,wood=0xb58150,navy=0x203739,red=0xbf4638
const tau=2*Math.PI
const western=[
  [0,13.137,'The Blue Frog',19,0x234a5e,white],
  [13.137,22.272,'El Origen',18,0x9e4a35,white],
  [22.272,35.358,'Yum Char',19,0x9f2927,white],
  [35.358,50.627,'Joy Chic',18,0x23262a,0xe4c485],
  [50.627,79.741,'Auckland Night Market',17,0x282a36,0xf3ad4d]
]
const eastern=[
  [0,15.352,'The Conservatory',18,0x25382e,white],
  [15.352,26.786,'Rushworth',19,0x38322b,white],
  [26.786,35.086,'Gelatiamo',18,0xc5d4c4,0x373e33],
  [35.086,51.777,'GOOD GEORGE',19,0xdadbd6,0x242832]
]
function diagonal(f,x,z,w,d,y,h,col){
  f.face(col,[x+w,y,z],[x,y,z],[x,h,z+d],[x+w,h,z+d])
}
function solar(f,v,a,p,y,h,n){
  const w=(p-a)/n
  for(let i=0;i<n;i++){
    const x=a+w*i
    diagonal(f,x,v,w-.073,1.194,y,h,i%3?0x334854:0x3a4c57)
    if(!f.coarse)f.line([x-.028,y,v],[x-.028,h,v+1.186],.054,silver)
  }
  if(f.coarse)return
  f.box((a+p)*.5,h-.143,v+1.141,p-a,.178,.181,gun)
  for(const t of [.071,.503,.976])f.line([a,y+.025+(h-y)*t,v+1.194*t],
    [p,y+.025+(h-y)*t,v+1.194*t],.037,silver)
}
function roofPlant(f,x,v,t){
  f.box(x,t-.269,v,.861,.934,1.036,steel,silver)
  const h=t+.666
  f.face(gun,[x-.371,h,v+.443],[x+.371,h,v+.443],[x+.371,h,v-.443],[x-.371,h,v-.443])
  if(!f.coarse){
    f.box(x,t+.646,v,.113,.068,.899,steel)
    f.box(x,t+.687,v,.759,.054,.115,steel)
  }
}
function lantern(f,w,d,west){
  const y=4.065,h=5.679
  const left=west?12.144:8.282,right=west?70.937:38.817
  const x=6.273,v=d*.494
  const a=[x,h,v],p=[w-x,h,v]
  const l=[-.14,y,-.174],r=[w+.14,y,-.174]
  const q=[w+.14,y,d+.133],o=[-.14,y,d+.133]
  f.face(0x777e7d,r,l,a,p,27)
  f.face(0x737b7e,o,q,p,a,27)
  f.face(0x707977,l,o,a,null,27)
  f.face(0x737777,q,r,p,null,27)
  for(const [s,t]of [[l,a],[o,a],[q,p],[r,p],[a,p]])f.line(s,t,.179,steel)
  const bay=(right-left)*.5,u=left+bay
  f.box(u,5.071,10.844,2*bay,1.041,4.629,gun)
  f.box(u,5.532,10.716,2*bay,1.846,4.165,0x505555,0x555f61)
  f.glass(0x475a5d,1,Math.round(bay*1.481),1,[right,5.169,8.381],[left,5.169,8.381],
    [left,7.385,8.381],[right,7.385,8.381])
  f.box(u,7.363,10.632,2*bay+.226,.145,4.674,steel,0x555d60,true)
  for(const t of [left,right])f.box(t,5.235,10.71,.194,2.17,4.39,gun)
  for(const t of [8.386,12.929])f.line([left,7.482,t],[right,7.482,t],.073,steel)
  const groups=west?[[5.881,18.424,6],[20.646,25.417,2],[33.734,50.107,8],
    [52.048,56.537,2],[60.668,65.507,2]]:[[5.546,21.606,8],[38.173,46.018,4]]
  for(const [a,b,n]of groups){
    if(f.coarse)diagonal(f,a,16.521,b-a,4.922,5.194,4.591,0x364550)
    else for(let i=0;i<4;i++)solar(f,16.461+i*1.282,a,b,5.195-i*.165,5.042-i*.165,n)
  }
  if(!f.coarse){
    const m=Math.floor((right-left)/1.53)
    for(let i=0;i<=m;i++){
      const t=left+2*bay*i/m
      f.box(t,5.19,8.327,.081,2.341,.114,steel)
    }
    for(const x of west?[19.864,31.846,40.695,50.806,57.778,61.214,64.513]:[25.265,28.437,32.972]){
      roofPlant(f,x,14.628,5.332)
      if(x<44)roofPlant(f,x,16.132,5.131)
    }
    for(const x of west?[67.755]:[30.102])f.box(x,4.712,19.367,4.021,.604,.925,0x777f80)
  }
  // Spaced steel capitals face the water, high enough to read from a ferry.
  const sign=west?'WHARF':'NORTH'
  const n=west?38:26
  solar(f,-.217,.274,w-.281,4.104,5.335,n)
  for(let i=0;i<5;i++){
    const x=w*(.891-.195*i)
    f.box(x,4.084,-.216,.151,1.863,.142,gun)
    if(!f.coarse)word(f,sign[i],[x,4.236,-.291],1.964,1.28,0x802f24)
    word(f,sign[i],[x,4.277,-.387],1.97,1.28,0xbd4a38)
  }
  f.box(w*.5,3.784,0,w+.377,.294,.417,0x485054,0x636d70,true)
  f.box(w*.5,3.849,d,w+.241,.246,.357,gun)
  if(!f.coarse){
    for(let i=0;i<=n;i++)f.box(.171+(w-.342)*i/n,3.753,1.348,.082,.229,2.912,gun,gun,true)
    for(let i=0;i<=8;i++)f.box(w*.5,3.914,.184+i*.263,w,.076,.154,steel)
  }
}
function shopWall(f,a,p,y,h,kind,variation,w=1.361){
  const [x,v]=a,[u,z]=p,n=Math.max(1,Math.round(Math.hypot(u-x,z-v)/w))
  f.glass(0x303d3f,kind,n,1,[x,y,v],[u,y,z],[u,h,z],[x,h,v],variation)
}
function fronts(f,w,d,shops){
  f.box(w*.5,-.412,(d+2.729)*.5,w-.104,4.397,d-2.837,0x454841)
  for(const [a,r,,kind,frame]of shops){
    const n=Math.max(1,Math.round((r-a)/5.2))
    const x=(a+r)*.5
    const alt=kind===17?18:kind
    shopWall(f,[r-.078,2.65],[a+.078,2.65],.261,3.467,kind,Math.floor(a)+2)
    shopWall(f,[a+.112,d-.012],[r-.117,d-.012],.212,3.651,alt,Math.floor(a)+3)
    f.box(x,3.342,2.639,r-a,.571,.315,gun)
    f.box(x,.049,2.667,r-a,.251,.238,gun)
    for(let i=0;i<=n;i++){
      if(i===n&&r<w-.012)continue
      const u=a+i*(r-a)/n
      f.box(u,-.324,2.618,.168,4.396,.216,steel)
      f.box(u,-.268,d,.197,4.339,.263,gun)
      if(!f.coarse){
        f.box(u,.074,2.533,.247,.294,.209,gun)
        f.box(u,2.813,2.218,.138,.123,.763,gun)
        f.box(u,2.781,1.826,.163,.086,.17,white)
      }
    }
    f.box(x,3.077,d+.017,r-a-.334,.599,.137,frame)
  }
  shopWall(f,[.007,2.691],[.007,d-.146],.191,3.876,18,3)
  shopWall(f,[w-.006,d-.113],[w-.006,2.669],.193,3.874,19,1)
  for(const u of [0,w]){
    f.box(u,.006,1.417,.157,3.908,.171,steel)
    f.box(u,3.687,d*.5,.289,.371,d+.193,gun)
    for(let j=1;j<=4;j++)f.box(u,.033,2.655+(d-2.758)*j/5,.122,3.766,.186,steel)
  }
}

function pavilion(f){
  const w=41.496,d=13.512,t=4.491,h=7.707
  for(const v of [-.428,d+.427]){
    if(v>0)f.face(0xc6c2b6,[-.345,t,v],[w+.345,t,v],[w+.345,h,d*.5],[-.345,h,d*.5],27)
    else f.face(0xc9c5b7,[w+.345,t,v],[-.345,t,v],[-.345,h,d*.5],[w+.345,h,d*.5],27)
    f.line([-.42,t,v],[w+.425,t,v],.234,silver)
    f.line([-.33,t-.34,v],[w+.33,t-.34,v],.123,steel)
    const s=v>0?1:-1,z=v-.659*s
    const width=w/7
    for(let j=0;j<7;j++){
      const a=j*width,r=(j+1)*width,x=(a+r)*.5
      shopWall(f,s>0?[a,z]:[r,z],s>0?[r,z]:[a,z],.009,t-.468,j%3?18:19,j*7)
      for(const k of [-1,1]){
        const u=x+(width*.5-.757)*k
        f.box(u,-.118,z+.103*s,1.485,4.018,.164,(j+k)%3?red:0xcc593d)
        if(f.coarse)continue
        for(let i=0;i<6;i++)f.box(u-.571+.221*i,.026,z+s*.177,.027,3.801,.051,0xa83f37)
        f.box(u,3.741,z+.181*s,1.511,.121,.038,0x9e3d34)
      }
      f.box(a,-.278,z,.238,4.677,.351,white)
      if(!f.coarse){
        f.box(x,3.918,z+s*.124,width-.017,.428,.263,white)
        for(const side of [-1,1]){
          const u=x+side*1.416
          f.box(u,-.041,z+s*.206,.098,3.807,.122,navy)
          f.box(u,3.429,z+s*.303,.083,.561,.112,gun)
          f.box(u+.123*side,1.116,z+s*.284,.058,.634,.083,gun)
        }
        f.box(x,-.072,z+s*.129,2.822,.241,.156,navy)
        f.box(x,2.761,z+s*.18,2.842,.071,.129,navy)
        f.box(x,.021,z+s*.157,.083,2.797,.122,navy)
        f.box(x,3.641,z+s*.357,.398,.078,.238,gun)
      }
    }
    f.box(w,-.216,z,.254,4.671,.332,white)
    f.box(w*.5,3.778,z+s*.303,w,.094,.166,gun)
  }
  for(const u of [0,w]){
    const a=u===0?0:d,c=u===0?d:0
    f.face(0xe1dfd5,[u,t,a],[u,t,c],[u,h,d*.5],null,22)
    shopWall(f,[u,a],[u,c],.076,t,19,5)
    f.line([u,t,0],[u,h,d*.5],.211,white)
    f.line([u,t,d],[u,h,d*.5],.211,white)
    for(let i=0;i<4;i++)f.box(u,-.139,d*i/3,.218,4.554,.24,white)
  }
  f.box(w*.5,4.189,d*.5,w+.094,.299,d+.066,white,silver,true)
  f.box(w*.5,h-.071,d*.5,w+.371,.182,.375,silver)
  f.box(w*.5,4.117,-.506,4.459,.919,.109,0xdad7c7)
  word(f,'PAVILION',[w*.5,4.154,-.618],.844,4.314,sea)
  word(f,'WYNYARD',[w*.5,5.052,-.517],.307,2.043,navy)
  // Rear garden shelters and low lean-to over the side entrance.
  for(const [x,z,a,c]of [[17.633,16.516,32.748,5.644],[38.511,15.668,5.481,4.17]]){
    f.box(x,3.535,z,a,.153,c,steel,0xb1b1ae,true)
    f.box(x,3.439,z+c*.5,a,.223,.18,white)
    for(let i=0,n=Math.ceil(a/5.6);i<=n;i++){
      const u=x+a*(i/n-.5)
      f.box(u,-.334,z+c*.5,.144,3.823,.152,steel)
    }
  }
  for(const u of [33.354,36.687,39.779])roofPlant(f,u,10.726,5.937)
}
function patioPot(b,x,z,col){
  const y=localGround(b,x,z)
  const w=.686
  b.hit(x,z,w,w)
  if(b.level===2){
    b.box(x,y+.286,z,.625,.596,.613,col)
    return
  }
  b.pipe([x,y-.046,z],[x,y+.551,z],.329,col,'paint',.348,10)
  b.pipe([x,y+.526,z],[x,y+.599,z],.364,col,'paint',.365,10)
  b.disc(x,y+.606,z,.329,0x382f29,'paint',10)
  // The vegetation layer supplies the dragon trees and grasses at this
  // exposed soil datum (.731 m above local grade).
}
function localGround(b,x,z){
  const p=b.worldPoint(x,0,z)
  return b.ground(p.x,p.z)-p.y+.125
}
function table(b,x,z,n,col){
  const y=localGround(b,x,z),high=n%3===1
  const t=high?.996:.722,w=high?1.907:1.563
  b.hit(x,z,w+.152,1.613)
  b.at(x,y,z,0,()=>{
    b.box(0,t+.02,0,w,.068,.748,col)
    if(b.level===2){
      b.box(0,t*.5-.037,0,w*.524,t+.113,.372,gun)
      return
    }
    for(const s of [-1,1]){
      b.box(s*(w*.5-.232),t*.5-.022,0,.072,t+.073,.591,gun)
      for(const i of [-1,1]){
        const u=.392*i,v=.634*s,h=high?.699:.452
        const frame=n%3?gun:0x39686a
        b.box(u,h,v,.416,.06,.39,n%2?wood:frame)
        b.box(u,h+.31,v+s*.19,.415,.191,.064,frame)
        for(const k of [-1,1]){
          b.box(u+.182*k,(h+.322)*.5,v+.175*s,.036,h+.388,.035,frame)
          if(!b.level)b.box(u+.182*k,h*.5,v-.167*s,.036,h+.08,.035,frame)
        }
      }
    }
  })
}
function umbrella(b,f,x,z,h,col,d=1.673){
  const y=localGround(b,x,z),p=[x,y+h,z],angle=.125*tau
  f.box(x,y-.047,z,.079,h+.145,.079,0x837863)
  const v=k=>[x+d*Math.cos(k*angle),y+h-.449,z-d*Math.sin(k*angle)]
  for(let j=0;j<8;j++){
    const a=v(j),r=v(j+1)
    f.face(col,p,a,r)
    f.face(col,p,r,a)
    if(b.level!==2)f.line([x,p[1]-.041,z],[a[0],a[1]-.013,a[2]],.021,gun)
  }
}
function terraces(b,f,id){
  const pavilion=id===3955090,west=id===3955086
  const sites=pavilion?[2.969,7.156,11.378,15.519,19.707,24.561,28.729,33.018,37.219]:
    west?[3.741,8.464,15.885,26.772,31.784,39.971,44.696,56.971,62.632,69.942,75.073]:
      [3.324,7.476,12.139,18.613,23.227,30.728,37.478,41.534,45.625,49.68]
  const pots=wharfPots[id]
  const z=pavilion?-3.778:-2.737
  const colours=pavilion?[0x3e7790,white,0x446d76]:west?[0x346d75,0xc69c52,0xa74a37,0x256298,0x394343]:[0xdfdbce,0xbfb4a0,0x35525b,white]
  for(let i=0;i<sites.length;i++){
    const x=sites[i],shade=colours[pavilion?i%3:Math.floor(i*colours.length/sites.length)]
    table(b,x,z,i,i%3?wood:cedar)
    if(!pavilion&&i%5===3)continue
    umbrella(b,f,x,z,2.794+.094*Math.sin(i*.839),shade,pavilion?1.718:1.843)
  }
  for(let j=0;j<pots.length;j++){
    const x=pots[j],tint=pavilion?white:j%2?0xd3ae41:sea
    patioPot(b,x,wharfPotRow(id),tint)
  }
  // Leave the mapped access aisles and all the tram rails clear. The
  // north edge of each bar has short steel balustrades with ash caps.
  for(let i=0;i<sites.length;i++){
    const x=sites[i],t=z-1.426
    if(!pavilion&&i%3===1)continue
    const y=localGround(b,x,t)
    const d=pavilion?1.751:1.652
    b.hit(x,t,2*d,.117)
    f.box(x,y+.865,t,2*d,.099,.116,pavilion?white:wood)
    f.box(x,y+.144,t,2*d,.084,.061,pavilion?sea:gun)
    if(pavilion)f.box(x,y+.309,t,d*2,.531,.056,white)
    const n=b.level||pavilion?2:15
    for(let j=0;j<=n;j++){
      const u=x+d*(2*j/n-1)
      f.box(u,y-.104,t,.039,1.012,.048,pavilion?white:gun)
    }
  }
}

export function northShops(b,id,base){
  const axes=wharfSites[id],f=frame(b,axes,base)
  const main=id===3955090,west=id===3955086
  const w=main?41.496:west?79.741:51.777,d=main?13.512:west?24.547:25.378
  const shops=west?western:eastern
  if(main)pavilion(f)
  else{
    fronts(f,w,d,shops)
    lantern(f,w,d,west)
  }
  if(f.far)return
  b.at(axes[0],base,axes[1],-axes[2],()=>{
    const local=frame(b,[0,0,0],0)
    terraces(b,local,id)
    if(main){
      for(const [x,z,a,c]of [[17.633,16.516,32.748,5.644],[38.511,15.668,5.481,4.17]]){
        const n=Math.ceil(a/5.6)
        for(let i=0;i<=n;i++)b.hit(x+a*(i/n-.5),z+c*.5,.174,.178)
      }
      b.box(17.632,3.211,19.373,6.66,.713,.124,0x305768)
      b.label('WYNYARD PAVILION',17.631,3.232,19.457,6.413,.641,white,0x305768,'shopfront')
      for(let i=0;i<5;i++)table(b,3.61+6.226*i,16.227,i,wood)
      return
    }
    for(const x of [0,w])b.hit(x,1.417,.151,.18)
    for(let i=0;i<shops.length;i++){
      const [l,r,name,k,bg,fg]=shops[i]
      const x=(l+r)*.5
      const width=Math.min((r-l)*.77,1.327+.312*name.length)
      b.at(x,3.604,2.466,Math.PI,()=>{
        b.box(0,0,0,width+.173,.611,.136,bg)
        b.label(name,0,0,.086,width,.545,fg,bg,'shopfront')
      })
      b.label(name,x,3.387,d+.108,width,.488,fg,bg,'shopfront')
      if(b.level===2)continue
      const u=l+1.82
      b.at(u,3.143,1.413,-Math.PI*.5,()=>{
        b.box(0,0,0,1.781,.373,.133,bg)
        for(const j of [-1,1])b.box(.654*j,.413,0,.031,.479,.041,gun)
        b.label(name,0,0,.079,1.696,.314,fg,bg,'shopfront')
        b.at(0,0,0,Math.PI,()=>b.label(name,0,0,.081,1.699,.314,fg,bg,'shopfront'))
      })
      if(b.level)continue
      b.at(x,1.891,2.613,Math.PI,()=>b.label(name,0,0,.042,width*.68,.331,fg,null,'shopfront'))
      for(let j=0;j<4;j++){
        const u=x-1.11+.742*j
        b.box(u,3.794,.712,.059,.213,.064,gun)
        b.box(u,3.669,.712,.066,.033,.066,white,'fluoro')
      }
    }
  })
}
