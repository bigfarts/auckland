import {clubYaw,clubLevel} from './coastal-kohi-plan.js'
import {kohiAccess} from './coastal-kohi-access.js'
import {siding,railPanel,pane,portlight,board,cladding,fade,lintel,trim} from './coastal-kohi-trim.js'

// The main hall has two parallel pitches and an asymmetrical valley.
// Separate the shallow eave over the balcony from the tiled sections.
const profiles=[[2.026,8.898],[5.696,11.284],[8.587,9.644],[11.437,11.247],[14.874,8.881]]
const lower=clubLevel,upper=6.183,eaves=8.746
const timber=0x887e73

function roof(b){
  const a=1.693,c=15.327
  for(let i=1;i<profiles.length;i++){
    const [l,h]=profiles[i-1],[r,y]=profiles[i],d=Math.hypot(y-h,r-l)
    const u=h<y?0:d,v=d-u
    b.face('panTiles',0x89857c,[l,h,a],[l,h,c],[r,y,c],[r,y,a],[a,u,c,u,c,v,a,v])
    if(i%2)b.line(r,y,a-.041,r,y,c+.041,.091,.146,0x8c8478,'aggregate')
    for(const side of [-1,1]){
      const z=side<0?2.285:14.998
      b.at((l+r)*.5,0,z,side<0?Math.PI:0,()=>{
        const p=-(r-l)*.5,q=-p,k=side===1?h:y,t=side===1?y:h
        siding(b,p,0,q,0,8.699,Math.min(k,t)-.03,timber)
        b.face('lookoutDeck',timber,[p,Math.min(k,t)-.05,0],[q,Math.min(k,t)-.05,0],
          [q,t-.039,0],[p,k-.039,0],[l,8.7,r,8.7,r,t,l,k])
        if(b.level===2)return
        const e=k<t?1:-1,w=q*.916,f=9.223,peak=Math.max(k,t)-.349
        b.face('glass',0x8e999a,[p*.916,f,.032],[q*.916,f,.032],[w*e,peak,.032])
        b.line(-.921*w*e,f,.066,w*e,peak,.066,.064,.092,trim)
        b.line(w*e,f,.067,w*e,peak,.067,.082,.097,trim)
        b.line(-w,f,.065,w,f,.065,.074,.082,trim)
      })
      const fascia=side<0?a:c
      b.line(l,h-.062,fascia,r,y-.062,fascia,.174,.15,lintel)
      if(b.level<2){
        b.line(l,h-.094,fascia+side*.076,r,y-.094,fascia+side*.076,.098,.033,trim)
        const v=side<0?2.316:15.026
        b.face('lookoutDeck',0x605852,[l,h-.081,fascia],[r,y-.081,fascia],[r,y-.081,v],[l,h-.081,v])
      }
    }
  }
  for(const x of [5.696,11.437]){
    const h=x<8?11.186:11.144
    for(const z of [2.209,15.062]){
      b.box(x,(h+8.806)*.5,z,.578,h-8.806,.091,0x6a6862,'lookoutDeck')
      for(const j of [-1,1])b.box(x+j*.307,(h+8.852)*.5,z,.076,h-8.852,.21,trim)
    }
  }
  for(const x of [2.053,14.83]){
    b.line(x,8.807,a,x,8.807,c,.159,.191,lintel)
    if(!b.level){
      b.pipe([x,8.773,7.704],[x,3.275,7.704],.052,trim)
      b.pipe([x,3.275,7.704],[x,3.275,8.247],.056,trim)
      b.pipe([x,3.275,8.247],[x,2.517,8.247],.056,trim)
      b.line(x,8.593,7.699,x,3.238,7.699,.012,.014,0xa9a89a,'lookoutRail')
    }
  }
  b.at(7.494,8.758,1.127,0,()=>b.box(0,0,0,14.693,.105,2.774,0x4c4139,'roof'),-.081)
  b.box(1.204,8.829,3.313,2.347,.122,1.657,0x564e48,'roof')
  b.box(7.49,8.584,-.197,14.767,.154,.143,lintel)
  if(!b.level){
    for(let i=0;i<14;i++){
      const x=.417+i*1.064
      b.line(x,8.547,-.212,x,8.736,2.327,.111,.082,0xab9e8b)
    }
    b.pipe([11.437,11.287,4.044],[11.437,11.836,4.044],.021,trim)
    b.line(11.442,11.779,4.476,11.442,11.779,3.598,.034,.023,trim)
    for(let i=0;i<5;i++)b.line(10.934+i*.059,11.791,3.639+.163*i,11.867-i*.045,11.791,3.639+.163*i,.012,.013,trim)
  }
}

function foundation(b){
  b.box(8.417,lower-.198,8.642,12.248,.381,12.921,0x675d50,'paint',.601)
  for(const x of [2.593,5.446,8.341,11.342,14.237]){
    if(b.level<2)b.line(x,2.99,2.271,x,2.99,15.005,.27,.217,0x5f564a)
    for(const z of [2.614,7.031,11.144,14.706]){
      if(b.level===2&&z>2.7&&z<14.7&&x>2.7&&x<14.2)continue
      b.pipe([x,-.466,z],[x,3.124,z],.176,0xe8dfca,'tidalConcrete',.162,b.level?7:12)
    }
  }
  siding(b,2.314,2.216,2.314,15.056,lower-.214,eaves)
  siding(b,14.526,15.056,14.526,2.216,lower-.214,eaves)
  siding(b,14.534,2.21,2.296,2.21,lower-.214,eaves)
  siding(b,2.299,15.066,14.536,15.066,lower-.215,eaves)
  for(const x of [2.305,14.529])for(const z of [2.231,15.026]){
    b.box(x,5.978,z,.116,5.603,.117,timber)
  }
}

// The lower deck edge is circular in the 2024 returns. This differs
// from both the rectangular map outline and the proposed club extension.
function apron(b){
  const n=b.level===2?8:b.level?16:32
  const arc=i=>{
    const t=2.681*(i/n-.5)
    return [5.261+5.366*Math.sin(t),3.366-5.366*Math.cos(t)]
  }
  let run=0
  for(let i=1;i<=n;i++){
    const [x,z]=arc(i-1),[p,q]=arc(i)
    const y=lower+.006
    b.face('lookoutDeck',timber,[x,y,z],[x,y,2.223],[p,y,2.223],[p,y,q],[x,z,x,2.223,p,2.223,p,q])
    run=railPanel(b,p,q,x,z,lower-.144,4.137,run)
    b.face('paint',0x645747,[x,y-.144,z],[p,y-.144,q],[p,y-.144,2.226],[x,y-.144,2.226])
    if(b.level<2)b.hit((p+x)*.5,(q+z)*.5,Math.hypot(p-x,q-z),.126,Math.atan2(z-q,p-x))
  }
  if(b.level<2){
    for(const x of [2.141,5.266,8.391]){
      const z=x<5||x>6?-.483:-1.451
      b.pipe([x,-.381,z],[x,3.287,z],.143,0xe7ddc8,'tidalConcrete',.139,b.level?6:10)
      b.line(x,3.171,z-.186,x,3.171,2.442,.213,.211,0x746859)
    }
  }
  b.box(7.437,upper-.128,1.198,14.402,.244,2.197,0x60584e,'lookoutDeck')
  b.box(1.272,upper-.129,3.144,2.12,.236,1.895,0x675b4f,'lookoutDeck')
  railPanel(b,14.572,.124,.278,.124,upper-.174,7.077)
  railPanel(b,.269,.124,.269,4.036,upper-.177,7.071)
  railPanel(b,14.619,7.582,14.619,.119,upper-.176,7.071)
  for(const x of [.275,2.633,5.074,7.506,9.948,12.271,14.579]){
    b.box(x,7.348,.127,.103,2.534,.128,trim)
    if(!b.level)b.box(x,6.569,.075,.05,.793,.048,fade)
  }
  for(const z of [2.306,4.032]){
    b.box(.284,7.452,z,.122,2.765,.152,trim)
    b.box(.284,4.704,z,.142,2.765,.156,timber)
  }
  if(b.level===2)return
  for(const [x,z,w,d] of [[.287,1.206,.034,2.112],[.287,3.181,.034,1.584],[14.565,1.163,.036,2.018],
    [1.405,.144,2.156,.032],[13.437,.144,2.183,.032]]){
    b.box(x,7.877,z,w,1.351,d,0xadc2c9,'screenGlass')
  }
  b.box(.286,8.553,2.159,.144,.154,4.042,lintel)
}

function stairs(b){
  // External staircase goes up towards the water to the hall's west
  // landing. The public route passes to its west, clear of the stairs.
  b.hit(1.433,5.517,1.519,3.958)
  for(const u of [.756,2.162]){
    b.line(u,upper-.113,3.938,u,lower-.102,7.352,.173,.12,lintel)
    b.line(u,upper+.961,3.938,u,lower+.961,7.352,.058,.081,trim)
    for(let j=0;j<=3;j++)b.box(u,upper+.453-(upper-lower)*j/3,3.94+j*1.136,.094,.999,.085,lintel)
  }
  b.face('lookoutDeck',cladding,[.748,upper-.036,3.945],[.748,lower-.049,7.382],
    [.748,lower+.822,7.382],[.748,upper+.827,3.945],[0,0,3.437,0,3.437,1,0,1])
  const n=b.level===2?1:16
  for(let i=0;i<n;i++)b.box(1.443,upper-.053-(upper-lower)*(i+1)/n,3.96+(i+.5)*3.399/n,
    1.418,.095,3.399/n+.038,0x665b4e)
}

function port(b){
  b.at(0,0,2.207,Math.PI,()=>{
    pane(b,-5.379,4.891,5.361,1.611,4,.489)
    for(const x of [11.272,12.666])portlight(b,-x,5.482)
    for(const x of [4.357,8.438,12.524])pane(b,-x,7.471,3.633,1.889,3)
  })
  b.at(14.538,0,0,Math.PI*.5,()=>{
    pane(b,-4.935,7.774,4.624,1.384,5)
    pane(b,-13.9,7.454,1.409,1.931,1)
    board(b,-10.401,7.461,5.447,2.052,true)
    portlight(b,-10.418,5.528)
    portlight(b,-11.823,5.528)
    if(!b.level){
      b.box(-7.882,4.071,.219,.141,1.199,.093,trim)
      b.pipe([-7.927,4.692,.186],[-8.411,4.692,.186],.041,trim)
      b.pipe([-8.476,4.669,.186],[-8.476,3.547,.186],.041,trim)
    }
  })
}

function rigging(b){
  b.at(2.306,0,0,-Math.PI*.5,()=>{
    pane(b,4.808,7.66,4.531,1.597,4)
    board(b,11.266,7.281,6.29,2.204)
    b.box(11.148,4.586,.027,6.379,2.402,.133,lintel)
    b.box(11.148,4.573,.099,6.164,2.291,.068,0x99938a,'metal',.683)
    b.box(11.148,4.563,.162,.107,2.334,.071,trim)
    if(!b.level){
      for(let i=0;i<33;i++)b.box(11.148,3.432+i*.069,.139,6.091,.011,.016,0x675c51)
      for(const x of [8.025,14.24])b.box(x,4.597,.171,.077,2.397,.114,0xbcb7a9,'lookoutRail')
      b.box(11.129,5.851,.221,6.483,.194,.376,trim,'paint',.732)
      b.box(11.16,4.192,.198,.277,.044,.116,0x3d3936,'lookoutRail')
      b.pipe([7.991,4.545,.177],[7.991,4.545,.291],.105,0xbf3530)
    }
  })
}

function street(b){
  b.at(0,0,15.084,0,()=>{
    for(const x of [5.628,11.332])pane(b,x,7.776,4.849,1.404,4,.378)
    pane(b,10.373,5.042,4.911,.908,4)
    b.box(4.28,4.59,.022,1.843,2.463,.117,lintel)
    b.box(4.28,4.529,.111,1.661,2.233,.092,0x374854)
    b.at(0,0,.143,0,()=>pane(b,4.28,4.893,1.471,1.281,2))
    b.box(4.28,5.948,.068,3.628,.389,.098,0x315478)
    if(b.level===2)return
    b.label('KOHIMARAMA YACHT CLUB',4.28,5.948,.127,3.403,.201,0xece8dc,null,'shopfront')
    b.box(4.279,4.538,.177,.069,2.289,.061,trim)
    b.box(4.628,4.67,.189,.049,.46,.101,trim,'lookoutRail')
    b.box(3.928,4.67,.189,.049,.46,.101,trim,'lookoutRail')
    b.box(4.279,3.449,.161,1.748,.057,.178,trim,'lookoutRail')
    if(!b.level){
      b.box(5.567,4.544,.064,.278,.509,.077,0x54698a)
      b.box(5.57,4.601,.107,.243,.288,.014,0xe0dfd3)
      b.box(14.037,4.761,.107,.516,.894,.187,0xb0ada6,'paint',.714)
      b.box(14.033,4.701,.205,.409,.687,.032,trim)
      b.pipe([13.962,3.07,.109],[13.962,4.33,.109],.037,trim)
    }
  })
}

function mast(b){
  b.at(-2.219,0,3.541,.011,()=>{
    b.hit(0,0,.267,.261)
    b.pipe([0,lower,0],[0,11.914,0],.098,trim,'paint',.048,b.level?7:13)
    b.pipe([-1.638,9.27,0],[1.593,9.27,0],.036,trim,'paint',.037,7)
    b.line(0,9.224,0,0,10.171,1.136,.069,.071,trim)
    if(b.level)return
    b.box(0,lower+.102,0,.312,.204,.312,0x63676a,'lookoutRail')
    for(const s of [-1,1]){
      b.pipe([s*.072,4.673,0],[s*1.579,9.27,0],.009,trim,'paint',.009,4,false)
      b.pipe([0,10.636,0],[s*1.579,9.27,0],.008,trim,'paint',.008,4,false)
      b.box(.105*s,4.676,0,.084,.034,.189,0x787a79,'lookoutRail')
    }
    b.pipe([0,10.179,1.125],[0,11.849,0],.009,lintel,'paint',.009,5,false)
    b.pipe([0,4.633,.047],[0,10.179,1.125],.007,trim,'paint',.007,5,false)
    b.pipe([0,11.914,0],[0,12.007,0],.077,0xc7a162,'metal',.063,7)
  })
}

export function kohimaramaClub(b){
  b.at(8765,0,-525.1,clubYaw,()=>{
    foundation(b)
    apron(b)
    roof(b)
    port(b)
    rigging(b)
    street(b)
    stairs(b)
    kohiAccess(b)
    mast(b)
  })
}
