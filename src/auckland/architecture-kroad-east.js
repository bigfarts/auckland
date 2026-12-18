// The paired shop rows on the eastern bridgehead are mapped as three
// large, merged lots. Survey profiles along the building depth distinguish
// the footpath roofs, the higher two-storey shops and the hostel behind.
// https://www.bayleys.co.nz/news/k-rd-property-offers-character-and-wide-views
// https://aucklandpride.org.nz/venues/carmen-jones/
// https://www.aucklandnz.com/inspire/a-locals-guide-to-k-road
// https://www.oneroof.co.nz/property/auckland/auckland-central/unit-g-359-karangahape-road/bRoB9
import {corners,edges,roof,fascia} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {ledge,rib} from './architecture-trims.js'
import {field,line,pane,white,ash,joinery,black} from './architecture-shop-parts.js'
import {chalk,putty,charcoal,zinc,iron,buff,blackGreen,venetian,ink,
  shopPlan,atWall,floor,wall,deck,wing,sash,cornice,shops,service,masonryFront} from './architecture-kroad-parts.js'

const teal=0x1d5159,navy=0x153961,glass=0x566a71,cream=0xe8dbc2,red=0xb42820

function hostelTower(b,m,base){
  const path=m.r[10]?.at(-1)
  if(!path)return
  const top=path[0]*.1
  const walls=edges(corners(path[1],m.s))
  const from=11.41
  deck(b,walls,base+top,0x626160)
  const skins=[chalk,putty,chalk,chalk,0xc8ccc8,0xd7d9d7,zinc]
  for(const [i,e] of walls.entries())atWall(b,e,base,()=>{
    const a=e.w*.5,c=skins[i]??chalk
    const front=e.nz>.663,west=e.nx<-.766
    field(b,-a,a,from,top,0,c,i===6?'batten':'plaster')
    const h=(top-from)/5
    if(front){
      const x=-a*.239
      const s=a-.963
      field(b,s-.833,s+.833,from,top,.056,0x475356)
      for(let j=0;j<5;j++){
        const y=from+(j+.5)*h
        line(b,x,y,.052,.863,.914,ink)
        pane(b,x,y,.073,.694,.726,glass)
        line(b,s,y,.082,.533,.768,0x303c41)
        ledge(b,-a,a,y-h*.5,.046,.092,ash)
      }
      if(b.level<2){
        const label='HAKA'
        for(let j=0;j<label.length;j++)
          b.label(label[j],-a+1.24,top-2.234-j*1.115,.091,.861,.974,ink,c,'shop')
      }
    }else if(west||i===0){
      const n=Math.max(2,Math.round(e.w/3.521))
      elevation(b,-a+.181,from+.347,a-.181,top-.246,.037,6,117,c,5,n)
      for(let k=0;k<=n;k++)rib(b,-a+e.w*k/n,from,top,.229,.613,c)
      for(let j=0;j<5;j++){
        const y=from+j*h
        ledge(b,-a,a,y+.123,.226,.597,ash)
        b.face('balustrade',glass,[-a,y+.194,.598],[a,y+.194,.598],[a,y+1.111,.598],[-a,y+1.111,.598])
        ledge(b,-a,a,y+1.111,.071,.605,zinc)
      }
    }
    ledge(b,-a,a,top-.089,.165,.144,zinc)
  })
}
function deco(b,left,right){
  const w=right-left,x=(left+right)*.5
  const top=12.496
  field(b,left,right,7.726,top,.022,chalk,'plaster')
  const span=w/3
  for(let i=-1;i<=1;i++){
    const u=x+i*span
    const width=span-.693
    line(b,u,9.459,.048,width+.212,2.629,putty)
    line(b,u,9.467,.072,width+.076,2.547,zinc)
    pane(b,u,9.459,.086,width,2.413,i<0?0x4d5a64:0x617686)
    for(let j=1;j<3;j++)rib(b,u+width*(j/3-.5),8.194,10.694,.053,.121,iron)
    ledge(b,u-width*.5,u+width*.5,9.916,.061,.128,iron)
    ledge(b,u-width*.5-.148,u+width*.5+.148,8.193,.119,.164,putty)
  }
  for(const s of [-1,1]){
    rib(b,x+s*(w*.5-.141),7.41,12.581,.293,.219,white)
    const u=x+s*w*.316
    b.box(u,12.533,.032,w*.36,.422,.319,chalk)
    b.box(u,12.759,.052,w*.361,.117,.361,putty)
  }
  b.box(x,12.713,.059,w*.419,.962,.318,chalk)
  b.box(x,13.203,.082,w*.432,.136,.378,putty)
  ledge(b,left,right,11.863,.193,.172,putty)
  b.pipe([x,11.401,.043],[x,11.401,.152],.347,0x6d6649,'metal',.347,14)
  b.pipe([x,11.401,.15],[x,11.401,.166],.257,0xb8995d,'metal',.257,14)
  if(!b.level){
    for(let j=0;j<4;j++){
      const u=left+(j+.519)*w*.249
      b.line(u,7.83,3.431,u,11.835,.053,.037,.043,zinc)
    }
  }
}
function haka(b,m,plan,base){
  const high=11.814
  deck(b,plan,base+high,0x7b7671)
  for(const [i,e] of plan.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    if(i===7){
      wall(b,e.w,high,chalk)
      const mid=.221
      const shade=0x484642
      const roof=0x57554e
      shops(b,m,e,base,-a,mid,7.131,3.532,[
        [5,/Otto/i,teal,chalk,3],[5,/Anthology/i,charcoal,chalk,3]
      ],{height:.54,minGrade:3.571,board:chalk,frame:ink,cap:7.817})
      shops(b,m,e,base,mid,a,7.182,3.508,[
        [9,/Haka/i,shade,chalk,0]
      ],{height:.444,frame:shade,cap:8.021})
      wing(b,-a,mid,-.024,-19.443,high,13.566,chalk,zinc)
      deco(b,-a,mid)
      b.box((a+mid)*.5,13.723,-9.47,a-mid,3.927,18.992,shade,'plaster')
      wing(b,mid,a,.031,-18.88,15.597,17.394,shade,roof)
      masonryFront(b,mid,a,7.65,15.511,3,shade,putty,2,true)
      if(b.level<2){
        b.box((a+mid)*.5,15.062,.098,a-mid-.092,.786,.466,shade)
        b.label('HAKA HOUSE K’ ROAD',(a+mid)*.5,15.053,.34,7.137,.511,chalk,shade,'shop')
      }
      return
    }
    if(i===6){
      wall(b,e.w,high,chalk)
      for(let j=0;j<7;j++){
        const x=-a+1.523+j*(e.w-2.836)/6
        const h=floor(b,x)
        if(h<2.117)joinery(b,x,2.299,.023,1.661,1.621,ash,2)
        joinery(b,x,5.88,.028,1.74,1.985,ash,2)
      }
      line(b,0,9.445,.021,e.w-.613,2.141,ink)
      for(let j=0;j<13;j++){
        const w=(e.w-.731)/13
        const x=(j-6)*w
        pane(b,x,9.446,.045,w-.081,2.043,glass)
        if(b.level<2)line(b,x,9.923,.081,w,.078,iron)
      }
      cornice(b,0,e.w,high-.237,putty,white)
      if(b.level<2){
        b.box(a-3.059,10.612,.139,4.877,1.517,.196,0x703353)
        b.label('ANTHOLOGY',a-3.059,10.625,.254,4.526,.557,white,0x703353,'shop')
      }
      return
    }
    service(b,e,high,i===8?0x787370:chalk)
  })
  hostelTower(b,m,base)
}

function pharmacy(b,m,plan,base){
  const high=8.451
  deck(b,plan,base+high,0x878481)
  for(const [i,e]of plan.entries())atWall(b,e,base,()=>{
    const a=e.w*.5
    if(i!==12){
      service(b,e,high,0xc4bfb4,zinc)
      return
    }
    wall(b,e.w,high,chalk)
    const rules=[
      [3.34,/convenience/i,blackGreen,white,1,blackGreen],
      [3.51,/beauty/i,charcoal,white,5],
      [6.31,/pharmacy/i,navy,white,7,navy],
      [4.49,/doctors/i,teal,white,5],
      [5.47,/liquor/i,0x843224,white,1],
      [5.09,/PieFee/i,0x20221e,white,2],
      [4.89,/Kebab/i,0x6d2626,chalk,3],
      [7.91,/medical/i,0xe7e5de,navy,5]
    ]
    const units=shops(b,m,e,base,-a,a,5.112,3.859,rules,
      {height:.503,cap:5.877,board:0xd3d5d1,frame:0x485352})
    wing(b,-a,a,-.033,-15.235,high,10.527,chalk,0x717673,2)
    let left=-a
    const sections=[
      [7.031,9.193,3,0xc2c6bf,white,false],
      [11.577,9.594,5,0x456163,putty,false],
      [11.162,9.316,5,0xd6d6d0,white,true],
      [12.239,9.834,4,0xd9cbb4,putty,false]
    ]
    for(const [w,h,n,body,trim,decor]of sections){
      const right=left+w
      b.box((left+right)*.5,(h+high)*.5,-.147,w,h-high+.04,.331,body)
      masonryFront(b,left,right,5.671,h,n,body,trim,1,decor)
      left=right
    }
    if(b.level<2){
      const ft=units[2],u=ft.t+ft.w*.5-.305
      b.box(u,3.727,.287,.433,2.181,.206,navy)
      for(let j=0;j<8;j++)b.label('PHARMACY'[j],u,4.599-.252*j,.406,.247,.231,white,navy,'shop')
      for(let k=0;k<=8;k++){
        const x=-a+.106+(e.w-.212)*k/8
        b.box(x,5.069,1.988,.111,.146,3.75,ash)
        b.line(x,6.064,.163,x,5.599,3.815,.04,.036,iron)
      }
    }
  })
}

function seats(b,x,grade){
  const wood=0x9e744d
  b.at(x,grade,1.073,0,()=>{
    b.box(0,.783,0,.794,.081,.644,0xa74f43)
    for(const sign of [-1,1]){
      b.box(sign*.346,.417,0,.051,.824,.544,black)
      b.box(sign*.706,.473,0,.423,.064,.413,wood)
      for(const k of [-1,1]){
        const u=sign*(.706+.153*k)
        b.line(u,.042,-.141,u,.497,.143,.04,.04,zinc)
        b.line(u,.042,.143,u,.538,-.142,.04,.04,zinc)
      }
      b.box(sign*.918,.736,0,.048,.357,.428,wood)
    }
    b.box(.186,.874,-.152,.237,.104,.094,chalk)
    b.pipe([-.086,.812,.037],[-.086,.984,.037],.051,0x978a5d,'metal',.038,5)
    b.hit(0,0,1.946,.688)
  })
}
function carmenSign(b,x,y,z){
  const w=3.032,col=0x452d32
  const left=x-w*.5
  b.box(x,y,z,w,.653,.186,col)
  for(let i=0;i<12;i++){
    const u=left+w*i/12,c=u+w/12
    const h=q=>y+.322+.493*Math.sin(Math.PI*(q-left)/w)
    b.face('paint',col,[u,y+.302,z+.095],[c,y+.302,z+.095],[c,h(c),z+.095],[u,h(u),z+.095])
    b.line(u,h(u),z+.088,c,h(c),z+.088,.067,.127,ash)
  }
  if(b.level===2)return
  b.label('CARMEN',x,y+.312,z+.112,1.571,.346,0xf68a62,col,'shop')
  b.label('JONES',x+.206,y-.017,z+.111,1.264,.29,0xffd597,col,'shop')
}
function cantina(b,m,plan,base){
  const high=3.024,ochre=0xd9bd91,frame=0x44342d
  const clay=0x79533f,dark=0x292827,green=0x1f4b38
  deck(b,plan,base+high,0x767472)
  for(const [i,e]of plan.entries())atWall(b,e,base,()=>{
    if(i!==17&&i!==0){
      service(b,e,high,putty,zinc)
      return
    }
    const w=e.w,a=w*.5
    wall(b,w,high,cream)
    if(i===0){
      field(b,-a,a,high-.026,7.425,.018,ochre,'plaster')
      ledge(b,-a,a,3.346,.163,.218,frame)
      for(let j=0;j<11;j++){
        const x=w*(j+.5)/11-a
        if(j<2)joinery(b,x,1.802,.063,1.878,2.331,frame,2)
        else if(j%3!==2)sash(b,x,1.854,1.12,1.786,frame,dark,1,false,j)
        sash(b,x,5.644,1.136,1.997,frame,dark,1,false,j+9)
      }
      cornice(b,0,w,7.297,ochre,cream,true)
      if(b.level<2){
        b.box(-a+3.781,3.643,.739,7.592,.209,1.587,dark)
        b.box(-a+3.765,3.841,1.455,7.583,.456,.174,dark)
        carmenSign(b,-a+1.734,3.814,1.57)
      }
      return
    }
    const start=-7.687,side=6.046
    shops(b,m,e,base,-a,start,2.592,3.456,[
      [5,null,red,chalk,4],[5,null,teal,white,5]
    ],{height:.424,cap:3.134,frame:ink,struts:iron})
    shops(b,m,e,base,start,1.677,3.371,3.446,[
      [1,/Coco/i,green,cream,3,green]
    ],{height:.644,cap:4.142,frame:green,struts:charcoal})
    shops(b,m,e,base,1.677,a,3.526,3.483,[
      [6.091,/Carmen/i,dark,0xfed090,3],[5.671,null,dark,cream,3],[4.977,null,dark,cream,3]
    ],{height:.476,cap:4.164,frame:dark,struts:charcoal})
    b.box((start-a)*.5,4.58,-6.786,a+start,3.215,13.637,putty,'plaster')
    wing(b,-a,start,-.074,-13.781,6.163,7.84,putty,zinc)
    masonryFront(b,-a,start,3.016,7.013,4,0xe8dfcf,0xe0dfd4,1,true)
    b.box((side+start)*.5,5.156,-6.193,side-start,4.357,12.497,ochre,'plaster')
    wing(b,start,side,-.046,-12.636,7.283,9.041,ochre,0x555359)
    const depth=Math.min(30.501,plan[0].w)
    const u=side,v=a
    // The western wall diverges slightly from the front normal. Use the
    // surveyed wall for the windows, with no second box face cutting it.
    field(b,u,v,3.021,7.331,0,ochre,'plaster')
    b.face('plaster',ochre,[u,3.021,-depth],[u,3.021,0],[u,7.331,0],[u,7.331,-depth])
    b.face('plaster',ochre,[v,3.021,-depth],[u,3.021,-depth],[u,7.331,-depth],[v,7.331,-depth])
    wing(b,side,a,-.117,-depth,7.294,8.881,ochre,0x545153)
    const num=11
    for(let k=0;k<num;k++){
      const x=start+(a-start)*(k+.5)/num
      b.at(x,0,.058,0,()=>sash(b,0,5.648,1.004,1.974,frame,dark,1,false,k*3+1))
      if(b.level<2)b.box(x,7.107,.146,.196,.231,.368,putty)
    }
    cornice(b,(start+a)*.5,a-start,7.257,ochre,cream,true)
    for(const x of [a-1.159,a-3.941]){
      b.box(x,8.342,-5.001,.741,2.189,.782,clay,'archBrick')
      b.box(x,9.322,-5.001,.844,.228,.889,frame)
    }
    carmenSign(b,a-1.812,3.862,3.57)
    if(b.level!==0)return
    for(let j=0;j<16;j++){
      const x=start+(a-start)*(j+.5)/16
      b.box(x,3.313,1.849,.071,.089,3.133,iron)
      if(j>5)continue
      b.pipe([x,3.305,2.837],[x,3.094,2.837],.017,ink,'paint',.017,4)
      b.pipe([x,3.091,2.837],[x,2.961,2.837],.057,white,'fluoro',.056,6)
    }
    for(const u of [-6.234,-.451,4.438,9.807,15.362])seats(b,u,floor(b,u,1.073)+.134)
  })
}
function streetRow(b,m,plan,base){
  const e=plan[7],h=7.426
  deck(b,plan,base+5.021,0x8b8982)
  for(const [i,q] of plan.entries())atWall(b,q,base,()=>{
    if(i!==7){service(b,q,5.023,putty);return}
    const w=e.w,a=w*.5
    wall(b,w,4.623,cream)
    b.box(0,5.568,-9.396,w,3.717,18.773,chalk,'plaster')
    wing(b,-a,a,-.024,-18.989,7.311,8.464,cream,zinc,2)
    shops(b,m,e,base,-a,a,2.903,3.667,[
      [3.655,/Tempero/i,black,chalk,3],[5.724,/Sly/i,0x232021,chalk,3],
      [6.353,null,0x74352b,white,4],[7.911,/Walia/i,0xa0241d,white,1]
    ],{height:.499,board:chalk,cap:3.719,frame:blackGreen,struts:ash})
    masonryFront(b,-a,-1.07,3.609,h+.733,5,0xc4bdb5,0xf3ede0,1,true)
    masonryFront(b,-1.07,a,3.619,h+.548,5,0xe5ddcb,chalk,1,true)
    for(let j=0;j<10;j++){
      const u=-a+w*(j+.494)/10
      if(b.level===2)continue
      b.box(u,8.264,.036,.662,.673,.319,putty)
      b.box(u,8.603,.033,.789,.114,.422,chalk)
    }
  })
}
// The Nalla factory at 2 Galatos, originally assigned retail frontage all
// along the narrow shared lane. Keep the blind gable on West Terrace and
// the five steel sash groups stepping up to the delivery door on Galatos.
// https://www.nzfashionmuseum.org.nz/nalla-fashions-limited/
function formerNalla(b,m,plan,base){
  const ring=plan.map(e=>[e.x,e.z])
  const h=roof(b,ring,[],plan,base+5.6,base+8.2,1,0xa6a6a1,b.level<2,'roof',m.r[12])
  const body=0xe1e1dc,frame=0x353b3b
  function casement(x,y,w,h,n,top){
    const l=x-w*.5,r=x+w*.5
    line(b,x,y,.053,w+.29,h+.344,body)
    line(b,x,y,.069,w+.057,h+.092,frame)
    for(let i=0;i<n;i++){
      const u=l+(i+.5)*w/n
      pane(b,u,y,.088,w/n-.045,h-.039,top?0x455563:0x394448)
      if(!b.level&&i)line(b,u-w*.5/n,y,.11,.058,h,frame)
    }
    line(b,x,y+.116,.105,w,.049,frame)
    if(b.level<2){
      ledge(b,l-.087,r+.087,y-h*.5-.076,.113,.176,body)
      if(!top)for(let j=0;j<Math.floor(w/.131);j++){
        const u=l+.082+j*.131
        line(b,u,y,.122,.018,h,frame)
      }
    }
  }
  function pipe(x,top){
    const y=floor(b,x)-.123
    b.pipe([x,y,.145],[x,top,.145],.067,0xbebdb9,'paint',.067,7)
    if(!b.level)for(let t=y+.419;t<top;t+=1.728)b.box(x,t,.124,.178,.061,.215,iron)
  }
  for(let [i,e] of plan.entries()){
    fascia(b,e,base+5.6,h,body,chalk,b.level<2,false,'plaster',i>=19?.088:.154)
    atWall(b,e,base,()=>{
      const w=e.w,a=w*.5
      if(i===19||i===21){
        const bottom=wall(b,w,5.603,body)
        if(b.level<2){
          pipe(a-.226,6.158)
          for(let y=-.402;y<5.466;y+=.209){
            line(b,0,y,.014,w,.014,0xbcbeba)
          }
          field(b,-a,a,bottom,-.68,.024,0xadafad,'plaster')
        }
        if(i===19)return
        casement(-1.683,4.685,5.914,1.784,6,true)
        casement(-2.129,1.745,5.026,1.048,6,false)
        const x=.996,y=floor(b,x)
        line(b,x,y+1.133,.037,1.177,2.368,frame)
        line(b,x,y+1.118,.057,1.064,2.204,0x95272b)
        b.box(x-.425,y+1.003,.112,.121,.033,.116,ash)
        return
      }
      if(i!==20){
        if(e.w>3.223)service(b,e,5.603,i===0?body:putty)
        else wall(b,w,5.603,putty)
        return
      }
      const low=wall(b,w,5.612,body)
      field(b,-a,a,5.589,6.832,.012,body,'plaster',.957)
      field(b,-a,a,low,-.73,.02,0xbebeba,'plaster')
      b.box(0,6.477,-.041,w,.715,.204,body)
      ledge(b,-a,a,6.822,.099,.167,0xcccac9)
      const bay=w/6
      for(let j=1;j<=5;j++){
        const x=bay*(j+.5)-a
        casement(x,4.663,bay-.499,2.021,4,true)
        if(j!==5)casement(x,1.476,bay-.477,1.738,5,false)
        if(j===1||j===3||j===5)pipe(x-bay*.5,6.73)
      }
      const x=a-bay*.5,y=floor(b,x)
      field(b,x-1.672,x+1.672,y-.114,2.471,.057,0x343b3a)
      field(b,x-1.579,x+1.579,y+.051,2.384,.063,0xafb4b3)
      if(b.level<2){
        for(let i=0;i<33;i++){
          const h=y+.069+(2.313-y)*i/33
          line(b,x,h,.078,3.15,.029,0x828785)
        }
        b.box(x+1.509,3.049,.093,.65,.693,.128,ink)
        b.label('2',x+1.509,3.101,.167,.361,.288,0xecebe6,ink,'shop')
        for(const u of [x-1.882,x+1.882]){
          b.box(u,2.729,.162,.213,.125,.294,0x999b91)
          b.box(u,2.677,.243,.201,.078,.182,0xe6e1d4)
        }
      }
    })
  }
}
export function easternShops(b,m,lines,base){
  const id=m.id
  if(id===3922261){formerNalla(b,m,lines,base);return true}
  if(id!==3922699&&id!==3922246&&id!==3922259&&id!==3922258)return false
  const plan=shopPlan(m,b,lines)
  if(id===3922699)haka(b,m,plan,base)
  else if(id===3922246)pharmacy(b,m,plan,base)
  else if(id===3922259)cantina(b,m,plan,base)
  else streetRow(b,m,plan,base)
  return true
}
