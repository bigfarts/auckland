// Architecture along the old Newton ridge. Shared lots contain a mixture
// of timber, narrow brick shops, an office corner and apartments. Walking
// clearances follow the individual awnings on both sides of the road.
// https://leuschke.co.nz/en/multi-residential/lighthouse
// https://www.design-engineers.com/lighthouseapartments
// https://commons.wikimedia.org/wiki/File:444-472_Karangahape_Road.jpg
// https://www.oneroof.co.nz/property/auckland/newton/445-karangahape-road/pS34a
// https://commons.wikimedia.org/wiki/Category:Hellaby%27s_Corner
// https://www.rnz.co.nz/news/national/428136/hundreds-flocking-to-k-road-peer-support-cafe-service
// KartaView 356734975, 356734979, 356734985 (general street character).
import {corners,edges} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {ledge,rib} from './architecture-trims.js'
import {field,line,pane,white,ash,black,joinery} from './architecture-shop-parts.js'
import {chalk,putty,charcoal,zinc,iron,buff,blackGreen,venetian,ink,brick,steel,
  shopPlan,atWall,floor,wall,deck,wing,sash,cornice,shops,service,masonryFront} from './architecture-kroad-parts.js'

const grey=0xcdc9bf,lead=0x4b5357,bronze=0xa37d55,copper=0xc09568,carbon=0x282b2e
const timber=0x986742,stone=0xba9d7f,brickDark=0x8e4b35

function rail(b,l,r,y,d,h=1.084,tint=0x698595){
  b.face('balustrade',tint,[l,y,d],[r,y,d],[r,y+h,d],[l,y+h,d],null,[.451,.451,.968,.968])
  b.box((l+r)*.5,y+h,d,r-l,.053,.056,0x46484c)
  if(b.level===2)return
  for(let i=1,n=Math.ceil((r-l)/1.409);i<n;i++){
    const x=l+(r-l)*i/n
    line(b,x,y+h*.5,d+.007,.032,h,lead)
  }
}
function fins(b,l,r,low,high){
  const w=r-l,dx=w/3,d=.739
  const h=(high-low)/3
  field(b,l,r,low,high,0,carbon,'batten')
  for(let i=0;i<3;i++){
    const x=l+dx*(i+.5),left=x-dx*.5+.092,right=x+dx*.5-.092
    for(let j=0;j<3;j++){
      const y=low+h*j
      ledge(b,left,right,y+.067,.237,d,carbon)
      pane(b,x,y+h*.5,.034,dx-.284,h-.419,i===1?0x597079:0x445667)
      rib(b,x+.127,y+.159,y+h-.17,.077,.113,lead)
      if(j===1||b.level===2)rail(b,left,right,y+.165,d-.038)
      else{
        // The fins are tallest at the structural posts and low in the middle.
        const count=Math.max(8,Math.round((right-left)/.187))
        for(let k=0;k<count;k++){
          const f=(k+.5)/count-.5
          const ht=.921+1.708*Math.pow(Math.abs(f)*2,3.193)
          const u=x+(right-left)*f
          b.box(u,y+ht*.5+.129,d,.106,ht,.156,k%4===0?bronze:copper,'paint',.548)
        }
      }
    }
    rail(b,left,right,high+.118,d-.047)
    ledge(b,left,right,high,.237,d,carbon)
  }
  for(let i=0;i<=3;i++){
    const x=l+dx*i
    b.box(x,(high+low)*.5+1.155,d,.12,high-low+2.474,.171,copper)
    if(b.level<2)for(const s of [-1,1])b.box(x+s*.144,(high+low)*.5+1.211,d,.072,high-low+2.38,.119,timber)
  }
  b.box((l+r)*.5,high+2.416,d,w+.283,.137,.169,bronze)
}
function lightSide(b,l,r,low,high,count,xCount){
  const width=r-l,dx=width/xCount,h=(high-low)/count
  field(b,l,r,low,high,.029,chalk,'plaster')
  for(let i=0;i<xCount;i++){
    const x=l+(i+.5)*dx,a=x-dx*.5+.143,c=x+dx*.5-.143
    for(let j=0;j<count;j++){
      const y=low+h*j
      const span=c-a,top=y+h-.321
      line(b,x,y+h*.519,.05,span,top-y-.292,ink)
      pane(b,x,y+h*.519,.074,span-.116,top-y-.407,(i+j)%2?0x50646f:0x748387)
      line(b,x-dx*.168,y+h*.519,.095,.058,top-y-.292,charcoal)
      line(b,x+dx*.167,y+h*.519,.097,.068,top-y-.292,charcoal)
      if(!b.level)line(b,x-dx*.302,top-.444,.11,dx*.258,.054,charcoal)
      if(i===0||j===count-1&&i%2){
        ledge(b,a,c,y+.046,.177,.424,lead)
        rail(b,a,c,y+.133,.387)
      }
    }
    rib(b,x-dx*.5,low,high,i%2?.148:.306,.243,white)
  }
  for(let i=0;i<=count;i++)ledge(b,l,r,low+i*h,.247,.146,white)
}
function lighthouse(b,m,plan,base){
  const h=14
  deck(b,plan,base+h,0x62676a)
  for(const [i,e] of plan.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    wall(b,e.w,h,carbon,0,'batten')
    const foot=4.797
    if(i===1){
      shops(b,m,e,base,-a,a,4.156,3.802,[
        [2.151,null,ink,chalk,0],[4.929,null,ink,chalk,0],[2.119,null,ink,chalk,0]
      ],{height:.739,cap:4.904,board:carbon,frame:ink})
      fins(b,-a+.119,a-.119,foot,h)
      // Fold both return guardrails around the external corner of the
      // terrace. The two beam ends overlap at the full 740mm projection.
      const px=-a-.733
      b.box(px,(h+foot)*.5+1.146,.735,.142,h-foot+2.499,.145,copper)
      for(const y of [foot,foot+3.067,foot+6.134,h]){
        b.box(px+.397,y+.109,.355,.986,.226,.778,carbon)
        b.box(px+.373,y+1.213,.732,.811,.064,.079,black)
        b.box(px,y+1.213,.384,.082,.068,.853,black)
        b.face('balustrade',steel,[px,y+.201,.72],[-a+.136,y+.201,.72],
          [-a+.136,y+1.194,.72],[px,y+1.194,.72])
        b.face('balustrade',steel,[px,y+.201,-.116],[px,y+.201,.733],
          [px,y+1.194,.733],[px,y+1.194,-.116])
      }
      b.box(px+.38,h+2.414,.739,.971,.139,.166,bronze)
      b.box(px,h+2.414,.367,.163,.138,.926,bronze)
      if(b.level<2)b.label('THE LIGHTHOUSE',1.867,3.601,.211,3.323,.219,chalk,carbon,'shop')
    }else if(i===0){
      const split=a-7.688
      lightSide(b,-a,split,.591,h,4,4)
      fins(b,split,a-.117,foot,h)
      field(b,split,a,1.214,4.341,.064,ink)
      elevation(b,split+.232,1.233,a-.283,4.248,.083,16,741,lead,1,5)
      b.box(a-3.385,4.504,.319,6.978,.737,.937,carbon)
    }else lightSide(b,-a,a,1.541,h,4,i===2?6:3)
  })
  const peak=m.r[10]?.at(-1)
  if(!peak)return
  const top=peak[0]*.1,sides=edges(corners(peak[1],m.s))
  deck(b,sides,base+top,lead)
  for(const [i,e]of sides.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    if(i===0){
      field(b,-a,a,h-.069,top,0,carbon,'batten')
      for(let j=0;j<3;j++)for(const s of [-1,1]){
        const u=s*2.831,y=h+1.707+j*3.147
        joinery(b,u,y,.022,1.81,2.369,black)
      }
      b.box(0,top,.617,e.w+.488,.241,1.283,carbon)
    }else lightSide(b,-a,a,h-.044,top,3,i%2?5:3)
    b.box(0,top,.117,e.w+.071,.232,.272,lead)
  })
}
function parapet(b,l,r,y,body){
  const n=Math.ceil((r-l)/1.937),width=(r-l)/n
  ledge(b,l,r,y+.065,.136,.287,body)
  for(let i=0;i<=n;i++){
    const x=l+i*width
    b.box(x,y+.48,.084,.267,.932,.34,body)
    b.box(x,y+.936,.092,.366,.117,.401,stone)
    if(i===n||b.level===2)continue
    for(let k=1;k<=4;k++){
      const a=x+width*k/5
      b.box(a,y+.413,.07,.074,.577,.086,putty)
      if(!b.level)b.box(a,y+.461,.089,.113,.146,.131,putty)
    }
  }
  b.box((l+r)*.5,y+.779,.069,r-l,.177,.283,body)
}
function pair(b,x,width,y,h,arched,k){
  const a=width*.5
  const w=Math.min(1.132,width*.277)
  for(const s of [-1,1]){
    const u=x+s*width*.181
    const ht=arched?h*.56:h*.656
    const tone=arched?0xb29a78:0xc3aa89
    sash(b,u,y+h*.485,w,ht,tone,putty,1,arched,7*k+(s===1?101:53))
    if(!b.level){
      rib(b,u-w*.5-.121,y+h*.171,y+h*.826,.074,.228,brickDark)
      ledge(b,u-w*.5-.224,u+w*.5+.224,y+h*.155,.103,.315,stone)
    }
  }
  rib(b,x-a+.081,y-.113,y+h,.249,.216,brickDark)
  ledge(b,x-a,x+a,y+h-.197,.132,.171,brickDark)
  if(b.level<2){
    rib(b,x,y+h*.132,y+h*.863,.17,.162,brick)
    ledge(b,x-a,x+a,y+h*.654,.082,.076,0xb47756)
  }
}
function escape(b,x,y,w){
  if(b.level===2)return
  const span=2.966
  for(const h of [y,y+3.894]){
    b.box(x,h,.563,w,.149,1.112,iron)
    for(const u of [-1,1])b.line(x+u*w*.343,h-1.133,.062,x+u*w*.343,h,1.074,.079,.071,iron)
    const stop=x+w*.5-.084
    b.box(x,h+1.087,1.093,w,.048,.05,zinc)
    for(let t=x-w*.5;t<stop;t+=.16)b.box(t,h+.59,1.093,.021,.996,.028,zinc)
  }
  for(const d of [.179,1.012]){
    const l=x-span*.5,r=x+span*.5
    b.line(l,y+.118,d,r,y+3.927,d,.173,.154,ash)
    b.line(l,y+1.002,d,r,y+4.823,d,.062,.073,putty)
    for(let k=0;k<12;k++){
      const u=l+k*span/12,h=y+.179+k*3.797/12
      if(d<.2)b.box(u,h,.598,.286,.051,.911,ash)
      b.box(u,h+.39,d,.038,.898,.037,ash)
    }
  }
}

function heritageBlock(b,m,lines,base){
  const id=m.id
  const frontage=id===3922437?7:3
  const e=lines[frontage]
  const h=79.715-base,bracket=80.167-base
  const rear=id===3922438?h:id===3922436?4.018:5.069
  deck(b,lines,base+rear,0x716d65)
  for(const [i,q] of lines.entries())atWall(b,q,base,()=>{
    if(i!==frontage){service(b,q,rear,brickDark,lead,'archBrick');return}
    const a=q.w*.5
    const depth=Math.min(12.897,id===3922438?13.409:14.034)
    wall(b,q.w,h,brick,0,'archBrick')
    if(h>rear+.014){
      b.box(0,(h+rear)*.5,-depth*.5-.117,q.w-.127,h-rear+.113,depth,brickDark,'archBrick')
      b.box(0,h,-depth*.5,q.w,.148,depth+.161,iron)
    }
    const head=70.709-base
    const rules=id===3922436?[[1,null,0xc4bfb6,charcoal,2],[1,null,zinc,chalk,4]]:
      id===3922437?[[1,/Fine Line/i,ink,chalk,5],[1,/Daily/i,0xe5dfd0,ink,2],[1,null,ink,white,5]]:
      [[1,null,0x46514f,white,4]]
    shops(b,m,q,base,-a,a,head,3.932,rules,{height:.476,cap:head+.586,frame:ink,struts:zinc})
    const y=71.341-base
    const dy=(h-y)/2
    const count=id===3922436?2:id===3922437?4:1,span=q.w/count
    for(let j=0;j<count;j++){
      const x=span*(j+.5)-a
      pair(b,x,span,y,dy,false,j)
      pair(b,x,span,y+dy,dy,true,j)
    }
    for(const py of [y,y+dy]){
      ledge(b,-a,a,py,.176,.279,brickDark)
      ledge(b,-a,a,py+.134,.129,.316,stone)
    }
    b.box(0,bracket-.164,.037,q.w,.641,.194,brick,'archBrick')
    cornice(b,0,q.w,bracket-.019,brickDark,stone,true)
    if(id===3922436||id===3922438)parapet(b,-a,a,bracket+.166,brick)
    else{
      parapet(b,-a,-a+4.97,bracket+.167,brick)
      parapet(b,a-4.413,a,bracket+.167,brick)
      escape(b,-1.441,y+.427,4.47)
    }
  })
}
function twins(b,m,lines,base){
  const decorated=m.id===3922439
  const high=decorated?10.449:8.278
  const face=decorated?7:5
  deck(b,lines,base+high,0x69625d)
  for(const [i,e]of lines.entries())atWall(b,e,base,()=>{
    if(i!==face){service(b,e,high,decorated?brick:putty);return}
    const a=e.w*.5,head=70.931-base
    wall(b,e.w,high,chalk)
    const rules=decorated?
      [[.68,null,0x824034,chalk,3],[.32,/Thirsty/i,venetian,white,1]]:
      [[.499,/Colleen/i,0x8d6e64,chalk,5],[.501,/Peaches/i,0x984066,white,4]]
    shops(b,m,e,base,-a,a,head,3.887,rules,{height:.541,cap:head+.741,frame:ink,struts:iron})
    if(decorated){
      masonryFront(b,-a,a,head+.681,high,6,0xb48766,0xd5bd97,1,true)
      for(const s of [-1,1]){
        const x=s*a*.5
        const d=a*.409
        b.box(x,high+.466,-.131,d*1.916,1.136,.354,brick,'archBrick')
        b.face('paint',brick,[x-d,high+.877,.1],[x+d,high+.877,.1],[x,high+1.823,.1])
        for(const t of [-1,1])b.line(x,high+1.871,.139,x+t*d,high+.913,.139,.213,.211,stone)
      }
    }else{
      const n=8
      for(let j=0;j<n;j++){
        const x=e.w*((j+.5)/n-.5)
        joinery(b,x,6.193,.051,1.209,2.789,j<4?putty:chalk,1,.171)
      }
      ledge(b,-a,a,8.159,.232,.221,putty)
      wing(b,-a,a,-.111,-12.858,high,9.961,chalk,0x79756e)
    }
  })
}
function whiteCurve(b,e,y,width){
  const l=-e.w*.5,r=e.w*.5
  const low=y+.506,top=low+2.749
  const n=Math.max(1,Math.round(e.w/1.256))
  const dx=e.w/n
  field(b,l,r,y,y+3.976,0,chalk,'plaster')
  b.face('cathedralGlass',0x506674,[l,low,.027],[r,low,.027],[r,top,.027],[l,top,.027],
    [256,0,256+e.w,0,256+e.w,top-low,256,top-low])
  if(b.level<2){
    for(let i=0;i<n;i++){
      const x=l+i*dx
      line(b,x,low+1.373,.059,.044,top-low,0x667071)
    }
    ledge(b,l,r,y+.413,.181,.11,0xc6c8bd)
    ledge(b,l,r,top+.061,.114,.12,white)
    for(let j=1;j<=3;j++)line(b,0,top+.179+.147*j,.063,e.w,.012,ash)
  }
  if(width>6.91&&e.w>6.91)line(b,l+.372,y+1.871,.077,.087,2.747,zinc)
}
function offices(b,e,top){
  const a=e.w*.5
  const rows=Math.max(1,Math.round((top-4.41)/3.8))
  field(b,-a,a,4.116,top,.001,0x979894,'plaster')
  if(e.w>2.67)elevation(b,-a+.236,4.291,a-.236,top-.261,.021,2,18,0xadb0ad,rows)
}
function merge(b,m,e,base,id){
  const a=e.w*.5
  const brown=0xaa5c44,cream=0xe5dfd3
  wall(b,e.w,8.031,chalk)
  if(id===13){
    shops(b,m,e,base,-a,a,4.195,2.914,[[1,/Lifewise/i,cream,brown,2]],
      {height:.58,frame:brown,cap:4.847})
  }
  field(b,-a,a,4.612,7.638,.017,0x76674e,'archBrick')
  line(b,0,5.823,.052,e.w-.793,1.946,ink)
  for(let k=0;k<7;k++){
    const w=(e.w-.961)/7,u=(k-3)*w
    pane(b,u,5.84,.064,w-.045,1.798,k%3?glassTint:steel)
    line(b,u,6.157,.104,w,.043,brown)
  }
  cornice(b,0,e.w,7.73,0x91846b,cream)
}
const glassTint=0x485d63
function cornerShop(b,m,e,base,i){
  const w=e.w,a=w*.5
  const greyBlue=0xb0bdba
  const high=10.095
  wall(b,w,high,greyBlue)
  const head=4.613
  if(i===9){
    shops(b,m,e,base,-a,a,head,3.858,[[1,/Casa Bella/i,blackGreen,0xf2e0ac,3]],
      {frame:chalk,cap:5.364,height:.667})
  }else if(w>2.767){
    elevation(b,-a+.218,2.496,a-.218,4.278,.056,19,14,ink,1,Math.round(w/1.408))
    ledge(b,-a,a,head+.304,.65,.309,blackGreen)
  }
  const band=5.321
  if(b.level<2)for(let h=band;h<9.531;h+=.193){
    line(b,0,h,.013,w,.029,0x636d6d)
    line(b,0,h+.036,.015,w,.032,0xadb6b3)
  }
  if(w>1.006){
    const count=Math.max(1,Math.round(w/2.348)),step=w/count
    for(let j=0;j<count;j++)sash(b,step*(j+.5)-a,7.074,Math.min(1.181,.56*step),1.915,white,chalk,2,true,j)
  }
  if(w>.826)for(const s of [-1,1])rib(b,s*(a-.111),5.19,high,.211,.126,white)
  cornice(b,0,w,9.183,greyBlue,chalk)
  ledge(b,-a,a,10.101,.167,.221,chalk)
}

function citySales(b,m,plan,base){
  // The tiled curved corner is taller than either of the adjacent shops.
  // Reuse the five surveyed facets of the return at the foot of the block.
  const route=[[486.059,190.321],...plan.slice(16,22).map(e=>[e.x,e.z]),[479.016,154.219]]
  const aloft=edges(route)
  const high=17.043
  deck(b,aloft,base+high,zinc)
  for(const [i,e] of aloft.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    wall(b,e.w,high,white)
    if(i===0){
      shops(b,m,e,base,-a,a,3.439,3.811,[
        [2,null,white,black,0],[5,/You Name/i,white,charcoal,4],[2,null,white,charcoal,0]
      ],{height:.721,frame:ash,board:chalk,cap:4.333})
    }else if(i<6){
      whiteCurve(b,e,.329,e.w)
    }else if(i===6){
      for(let j=0;j<5;j++)b.box(-a+e.w*j/5+.183,2.078,.121,.377,3.894,.321,putty)
      whiteCurve(b,e,.34,e.w)
    }
    if(i<=6){
      for(let j=0;j<3;j++)whiteCurve(b,e,4.392+j*3.965,e.w)
      ledge(b,-a,a,high-.062,.164,.173,white)
      b.box(0,high+.158,.025,e.w,.312,.127,chalk)
      if(b.level<2){
        b.box(0,high+.311,.031,e.w,.04,.147,zinc)
        ledge(b,-a,a,4.293,.073,.134,zinc)
      }
    }else offices(b,e,high)
  })
  const cap=[[485.186,186.752],[496.682,182.407],[498.846,180.751],[499.346,178.603],
    [495.184,166.972],[487.015,170.154],[491.021,154.794],[480.783,158.515]]
  const body=edges(cap)
  deck(b,body,base+20.16,0x979993)
  for(const [i,e] of body.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    field(b,-a,a,high-.101,20.191,.026,white,'plaster')
    if(i===0||i===1||i===6)whiteCurve(b,e,16.255,e.w)
    ledge(b,-a,a,20.116,.176,.233,putty)
    if(i===3&&b.level<2)b.label('CITY SALES',0,18.785,.119,8.827,1.014,0x434343,white,'shop')
  })
  b.at(489.635,base+20.071,170.472,.354,()=>{
    b.box(0,1.201,0,6.73,2.457,7.74,putty,'plaster',.764)
    b.box(0,2.448,0,6.831,.138,7.93,zinc)
  })
}
function hellabys(b,m,plan,base){
  deck(b,plan,base+4.705,zinc)
  for(const [i,e]of plan.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    if(i>=5&&i<=10){
      cornerShop(b,m,e,base,i)
      return
    }
    if(i===11){
      const h=7.448
      wall(b,e.w,h,0xcac4ba)
      shops(b,m,e,base,-a,a,4.748,2.882,[
        [7.167,/Caluzzi/i,0x343136,chalk,3],[4.054,null,putty,ink,3],[5.818,/Barber/i,0x2b3b37,chalk,5]
      ],{height:.722,frame:ink,cap:5.751})
      for(let j=0;j<5;j++){
        const x=e.w*((j+.5)/5-.5)
        line(b,x,6.425,.077,3.011,1.294,i%2===1?0x41444a:lead)
        for(let k=1;k<5;k++)line(b,x-.587*2.5+.587*k,6.431,.085,.043,1.285,ash)
      }
      cornice(b,0,e.w,7.278,putty,chalk)
      if(b.level<2)b.box(-a+3.4,6.423,.101,6.555,1.16,.073,0x383438)
      return
    }
    if(i===13){merge(b,m,e,base,i);return}
    if(i===15){
      const length=Math.min(5.011,e.w)
      const x=length*.5-a
      field(b,-a,-a+length,-.676,11.421,.022,0x9b876b,'plaster')
      for(let j=0;j<2;j++)joinery(b,x,6.272+j*3.331,.042,length-.893,2.348,0x685b4c,3)
      cornice(b,x,length,11.123,0xa89679,white)
      field(b,-a+.321,-a+length-.321,.263,4.427,.126,ink)
      pane(b,x,2.267,.131,length-.847,3.442,steel)
      b.box(x,4.441,1.892,length,.314,3.817,0xb4ab95)
      return
    }
    if(i>=16&&i<=20)return
    const high=i<=4||i>21?9.706:6.267
    service(b,e,high,0xb4ac9b)
  })
  const shop=edges([...plan.slice(5,11).map(e=>[e.x,e.z]),[464.936,197.621],[461.524,180.484]])
  deck(b,shop,base+9.83,0x737776)
  const centre=edges([...plan.slice(11,15).map(e=>[e.x,e.z]),[480.924,180.413],[456.796,182.003]])
  deck(b,centre,base+7.427,0x737475)
  for(const [i,e]of centre.entries())if(i>2)atWall(b,e,base,()=>{
    field(b,-e.w*.5,e.w*.5,4.584,7.456,.029,0xb1ab9d,'plaster')
  })
  for(const [h,p] of m.r[10]||[])if(h===97){
    const ring=corners(p,m.s)
    const back=edges(ring)
    if(ring.length<10)deck(b,back,base+9.699,0x726e6d)
    else for(const e of back){
      if(e.cz>181||e.cx>485||e.w<2.779)continue
      atWall(b,e,base,()=>offices(b,e,9.692))
    }
  }
  citySales(b,m,plan,base)
}
function terrace(b,m,plan,base){
  const north=m.id===3922434
  const face=north?0:27
  const high=north?8.217:7.348
  const muted=0x9c9b92
  deck(b,plan,base+high,muted)
  for(const [i,e]of plan.entries())atWall(b,e,base,()=>{
    if(i!==face){
      service(b,e,high,i===face-1?0x41423d:putty)
      return
    }
    const a=e.w*.5
    const units=north?[
      [11.49,null,0x793732,0xb1765b,chalk,3],
      [10.44,null,0x3f413f,0xb5aea1,chalk,4],
      [13.03,null,blackGreen,0xd2c2a6,chalk,5],
      [9.433,/Bowl/i,0x3a2f23,0x64483c,putty,3],
      [14.007,null,0x353b47,0x8a9397,white,5],
      [9.075,null,0x28383e,0xc4c6bf,white,3],
      [26.303,null,0x20332e,0xc8d2ce,white,3]
    ]:[
      [10.15,null,0x733b31,0x323431,putty,3],
      [12.31,/led astray/i,0x1e2021,0x626765,putty,4],
      [11.27,null,0x823725,0xb9977a,putty,1],
      [9.53,null,0x292625,0xd2c7bd,white,3],
      [8.34,/Hera/i,zinc,0xa5a5a4,chalk,4],
      [9.77,/Hailwood/i,ink,0xaaa792,chalk,4]
    ]
    wall(b,e.w,high,putty)
    const sum=units.reduce((n,q)=>n+q[0],0)
    let x=-a
    for(const [j,unit]of units.entries()){
      const [weight,pattern,sign,body,trim,stock]=unit
      const w=e.w*weight/sum,right=x+w
      const y=Math.max(-.644,Math.min(.916,floor(b,x+w*.5)))
      const h=Math.max(high+.067,high+1.277+y*.552+.667*Math.sin(j*57))
      b.box(x+w*.5,(high+h)*.5,-.212,w,h-high+.091,.439,body)
      const n=Math.max(3,Math.round(w/(j===6?2.017:2.77)))
      const head=3.427+y
      shops(b,m,e,base,x,right,head,north?3.348:4.031,
        [[1,pattern,sign,white,stock]],{height:.521,cap:head+.707,frame:sign,struts:iron})
      masonryFront(b,x,right,head+.649,h,n,body,trim,1,north&&j>=4)
      wing(b,x,right,-.079,-18.71,high+.016,h+1.334,body,north?iron:j<2?0x894b3d:lead,1)
      if(north&&j===6){
        for(let k=0;k<=n;k++){
          const u=x+w*k/n
          b.box(u,h+.441,.037,.592,.974,.373,trim)
          b.box(u,h+.984,.027,.756,.151,.453,white)
        }
      }
      x=right
    }
  })
}
export function westernShops(b,m,lines,base){
  const id=m.id
  // This independent canopy record crosses several stepped shop awnings.
  // Each of the frontages below supplies its own matching covered walk.
  if(id===-1097140888)return true
  if(id===3922441)lighthouse(b,m,lines,base)
  else if(id===3922436||id===3922437||id===3922438)heritageBlock(b,m,lines,base)
  else if(id===3922439||id===3922440)twins(b,m,lines,base)
  else if(id===3922380)hellabys(b,m,shopPlan(m,b,lines),base)
  else if(id===3922434||id===3922463)terrace(b,m,shopPlan(m,b,lines),base)
  else return false
  return true
}
