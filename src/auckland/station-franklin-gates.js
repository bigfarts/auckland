// Three ticket readers and a wide gate in the smaller western block.
// Five fare lanes on the active entrances. See NZ Rail Photos,
// Drury and Paerātā Stations Open, 1 August 2026.
import {fareUnits} from './station-paerata-plan.js'
import {sign} from './station-furniture.js'

const pi=Math.PI
const navy=0x16283f,slate=0x1e262f,zinc=0x969da1,rail=0xc2c5c4,white=0xe3ded6
const blue=0x018cd2,lemon=0xf5cd2e,clear=0xbfd4d6
const notice=(b,key,x,y,z,w,h,no=0)=>sign(b,'franklin',key,no,x,y,z,w,h)
const pipe=(b,a,c,r,tone=rail)=>b.pipe(a,c,r,tone,'metal',r,b.level?5:9)

function readers(b,closed){
  const positions=closed?[-3.134,-1.869,-1.009,-.149]:fareUnits
  for(const [i,x] of positions.entries()){
    const wide=closed?!i:i>=4,accent=wide?lemon:blue
    b.box(x,.52,0,.212,.894,1.693,rail,'metal',.55)
    b.box(x,.055,0,.196,.103,1.574,slate,'metal')
    b.box(x,.954,0,.213,.071,1.297,zinc,'metal')
    for(const side of [-1,1]){
      const end=side>0?0:pi
      b.at(x,0,0,end,()=>{
        b.box(0,.476,.865,.214,.878,.031,zinc,'metal')
        b.box(0,.476,.884,.198,.84,.022,accent)
        b.box(0,.71,.899,.141,.142,.013,0x10131a)
        b.box(0,.961,.74,.213,.099,.31,slate,'metal')
        if(!b.level){
          b.box(0,.935,.865,.207,.02,.091,rail,'metal')
          b.at(0,.99,.767,0,()=>{
            b.box(0,0,0,.201,.243,.046,0x1b2739)
            notice(b,'reader',0,0,.024,.179,.211)
          },-1.135,0)
          for(const j of [0,1,2]){
            const y=.175+j*.134
            b.pipe([0,y,.892],[0,y,.904],.053,white,'metal',.051,12)
            notice(b,'access',0,y,.905,.077,.077,(wide?1:-1)*(3-j))
          }
          for(const y of [.059,.913])b.box(0,y,.896,.211,.008,.011,zinc,'metal')
          for(const a of [-1,1])b.box(a*.07,.119,.902,.012,.012,.008,zinc,'metal')
        }
        b.box(0,1.425,.529,.019,.934,.453,clear,'screenGlass')
        pipe(b,[0,1.009,.771],[0,1.811,.771],.019)
        pipe(b,[0,1.811,.771],[0,1.893,.683],.019)
        pipe(b,[0,1.893,.683],[0,1.893,.294],.019)
        pipe(b,[0,1.893,.294],[0,1.854,.243],.019)
        pipe(b,[0,1.854,.243],[0,.956,.243],.019)
        if(!b.level){
          b.box(0,1.011,.779,.053,.085,.056,zinc,'metal')
          b.box(0,1.038,.235,.061,.144,.072,rail,'metal')
          if(closed)b.box(0,.712,.907,.078,.013,.006,0xbf3427,'stationLight')
          else{
            b.line(-.035,.705,.909,-.012,.677,.909,.017,.005,0x8dc736,'stationLight')
            b.line(-.017,.677,.909,.039,.741,.909,.017,.005,0x8dc736,'stationLight')
          }
        }
      })
    }
    if(i&&closed){
      // Glass leaves meet at the centre. The actual future exit has a
      // manual gate alongside this locked line of automatic barriers.
      const prev=positions[i-1],gap=(x-prev)*.5
      for(const side of [-1,1]){
        const edge=side<0?x:prev
        const cx=edge+side*gap*.5
        b.box(cx,1.104,-.068,gap-.024,1.253,.026,0xbed9e1,'screenGlass')
        b.box(edge,1.09,-.069,.047,1.409,.057,zinc,'metal')
        b.box(cx,1.139,-.084,gap-.018,.03,.007,0x7597a4,'metal')
        if(!b.level){
          b.box(cx,1.728,-.07,gap-.009,.016,.039,rail,'metal')
          b.box(edge+side*(gap-.022),1.106,-.069,.016,1.219,.039,rail,'metal')
        }
      }
    }
  }
}

// Blue station booth with transparent returns, intercom grilles and
// a dark fluted skirt. The public aperture faces the passenger queue.
function booth(b,x=2.547,z=-1.34){
  b.at(x,0,z,pi,()=>{
    const w=2.146,d=1.928,a=w*.5,c=d*.5
    b.box(0,.048,0,w-.133,.093,d-.115,0x5e666a,'metal')
    b.box(0,.59,0,w,1.003,d,navy,'metal')
    b.box(0,2.245,0,w+.076,.111,d+.082,zinc,'metal')
    b.box(0,2.17,0,w+.041,.094,d+.026,0x1a2d44,'metal')
    b.box(0,2.111,0,w-.056,.031,d-.091,white)
    b.box(0,1.097,0,w+.011,.047,d+.013,0x50606f,'metal')
    b.box(-.137,1.161,c-.187,w-.371,.039,.441,0x6f7780,'metal')
    b.box(-.136,1.342,c-.397,.451,.308,.061,slate,'metal')
    b.box(.515,1.451,-c+.181,.806,.701,.216,0x627588,'metal')
    for(const k of [-1,1]){
      b.box(.55*k,1.603,0,.054,1.072,.124,navy,'metal')
      b.box(k*(a-.048),1.597,0,.026,.949,d-.075,0xa0c0c6,'screenGlass')
      b.box(0,1.598,k*(c-.043),w-.091,.933,.022,0x92b4bb,'screenGlass')
      b.box(k*(a-.025),1.604,-.297,.079,1.027,.051,navy,'metal')
      b.box(-.017,1.601,k*(c-.016),.062,1.017,.066,navy,'metal')
      for(const j of [-1,1]){
        b.box(k*(a-.031),1.587,j*(c-.036),.074,1.109,.076,navy,'metal')
        b.box(k*(a-.019),.618,j*(c-.012),.048,1.079,.044,slate,'metal')
      }
      if(!b.level){
        const x=k*.536
        b.pipe([x,1.493,c-.036],[x,1.493,c+.007],.135,rail,'metal',.137,18)
        b.pipe([x,1.493,c+.006],[x,1.493,c+.012],.119,slate,'metal',.12,18)
        for(let i=-3;i<=3;i++){
          const step=Math.sqrt(.0118-(i*.029)**2)
          b.box(x,1.493+i*.029,c+.014,step*2,.005,.006,zinc,'metal')
        }
      }
    }
    if(b.level)return
    for(let i=0;i<23;i++){
      const x=-a+.086*i+.119
      b.box(x,.597,c+.005,.011,.827,.012,0x283849,'metal')
    }
    b.box(.515,1.56,-c+.287,.593,.318,.019,0x4680a3)
    b.box(.511,1.537,-c+.299,.594,.071,.005,lemon)
    b.box(a,.889,-.641,.045,.39,.055,slate,'metal')
    b.box(a+.024,.912,-.526,.036,.034,.284,rail,'metal')
    b.box(-.638,.399,c+.02,.105,.064,.032,white,'metal')
  })
}

function manual(b){
  const z=-1.875
  for(const x of [.047,1.451]){
    b.box(x,1.063,z,.095,2.126,.103,slate,'metal')
    b.box(x,.026,z,.152,.039,.17,rail,'metal')
  }
  for(const h of [.099,1.718])b.box(.755,h,z,1.329,.042,.045,slate,'metal')
  b.line(.088,1.691,z+.004,1.416,.103,z+.004,.036,.037,slate,'metal')
  for(let j=0;j<11;j++)b.box(.153+j*.12,.912,z,.016,1.661,.017,slate,'metal')
  b.box(.055,1.169,-1.42,.096,2.338,.103,slate,'metal')
  b.box(.055,1.295,z-.076,.135,.269,.102,zinc,'metal')
  b.box(.055,1.444,z-.125,.457,.152,.028,white,'metal')
  b.box(.89,1.476,z-.014,.336,.219,.031,white,'metal')
  b.at(0,0,z,pi,()=>{
    notice(b,'emergency',-.055,1.444,.141,.452,.147)
    notice(b,'release',-.89,1.476,.031,.331,.211)
  })
}

export function westernEquipment(b){
  readers(b,true)
  booth(b)
  manual(b)
  if(b.level>1)return
  b.box(-4.116,.931,-1.711,.085,1.862,.081,slate,'metal')
  b.box(-4.116,1.194,-1.72,.352,1.315,.054,navy,'metal')
  b.at(-4.116,1.194,-1.753,pi,()=>sign(b,'route','Paerātā',1,0,0,.002,.342,1.298))
  // The departure display is blank except for a station closure notice.
  b.box(.461,2.455,-.658,.949,.563,.142,slate,'metal')
  b.box(.949,2.433,-.658,.087,.31,.18,zinc,'metal')
  b.box(.427,2.953,-.654,.087,.611,.092,slate,'metal')
  b.at(.461,2.455,-.733,pi,()=>notice(b,'closed',0,0,0,.89,.501))
  b.box(-1.844,2.449,-.705,2.933,.485,.092,slate,'metal')
  b.at(-1.844,2.449,-.753,pi,()=>notice(b,'rise',0,0,0,2.908,.466))
  for(const x of [-2.837,-.844])pipe(b,[x,2.683,-.71],[x,3.413,-.71],.031)
}

// The park and ride entrance has a pair of round copper post sleeves
// with short reflective bands following a scroll in the middle.
export function entryColumn(b,x,z){
  const copper=0x542e23,skin=0xc3c5bd
  b.pipe([x,0,z],[x,3.384,z],.104,copper,'metal',.104,b.level?8:16)
  if(b.level>1)return
  const edge=(a,h)=>[x+.108*Math.sin(a),h,z+.108*Math.cos(a)]
  for(const dir of [-1,1]){
    for(let j=0;j<10;j++){
      const y=1.677+dir*(.131+.093*j)
      const arc=1.443-(j%2)*.278
      for(let i=0;i<6;i++){
        const a=arc*(i/3-1),c=a+arc/3
        const h=y-dir*.044*(1-a*a/2)*Math.exp(-j*.32)
        const k=y-dir*.044*(1-c*c/2)*Math.exp(-j*.32)
        b.face('metal',skin,edge(a,h-.014),edge(c,k-.014),edge(c,k+.014),edge(a,h+.014))
      }
    }
    const point=a=>edge(dir*Math.cos(a)*(1.32-a*.263),1.677+dir*Math.sin(a)*(.11-.023*a))
    for(let j=0;j<13;j++){
      b.line(...point(j*.269),...point((j+1)*.269),.022,.009,skin,'metal')
    }
  }
  b.pipe([x,.001,z],[x,.025,z],.114,zinc,'metal',.114,12)
}

export function canopyDetails(b,half){
  if(b.level>1)return
  const length=2*half-.217
  b.box(0,2.716,.421,length,.375,.297,slate,'metal')
  for(let j=0;j<5;j++){
    b.box(0,2.571+j*.073,.259,length,.031,.029,0x39404a,'metal')
  }
  for(const side of [-1,1]){
    const x=side*(half-.249)
    b.box(x,3.093,.389,.157,.556,.146,zinc,'metal')
    b.box(x,2.626,.417,.173,.451,.417,slate,'metal')
    b.box(x,2.999,.285,.297,.312,.176,white,'metal')
    if(!b.level){
      b.box(x-.069,3.072,.189,.069,.069,.031,0xa33323)
      b.box(x+.043,3.069,.189,.054,.054,.031,slate)
      const v=side*2.918
      b.box(.426,3.324,v,.454,.261,.101,zinc,'metal')
      b.at(.426,3.321,v,side<0?pi:0,()=>notice(b,'escape',0,0,.052,.416,.221))
      pipe(b,[-1.163,3.433,v],[-1.163,3.319,v],.078,white)
      pipe(b,[-1.163,3.316,v],[-1.163,3.242,v],.067,slate)
      const u=side*(half-.434)
      pipe(b,[u,3.406,2.876],[u,3.307,2.876],.088,white)
      pipe(b,[u,3.31,2.876],[u,3.244,2.876],.069,slate)
    }
  }
  if(!b.level){
    const n=Math.floor(length/.34)
    for(let i=0;i<=n;i++)b.box((i/n-.5)*length,3.722,0,.024,.052,6.746,rail,'metal')
  }
}

function mainEquipment(b){
  readers(b,false)
  b.box(-.902,2.45,-.667,6.771,.497,.089,slate,'metal')
  b.at(-.902,2.45,-.714,pi,()=>notice(b,'carpark',0,0,0,6.752,.469))
  for(const x of [-3.711,-1.274,.947,2.248])pipe(b,[x,2.694,-.67],[x,3.415,-.67],.032)
  if(b.level)return
  for(const z of [-1.496,1.467]){
    b.face('tactile',0xf2bf3f,[-2.87,.011,z-.3],[-2.87,.011,z+.3],[3.13,.011,z+.3],[3.13,.011,z-.3],
      [0,.30001,0,.89999,6,.89999,6,.30001])
  }
}
function slatRun(b,x,z,width,yaw=0){
  b.at(x,0,z,yaw,()=>{
    const half=width*.5
    for(const end of [-half,half]){
      b.box(end,.958,0,.077,1.904,.077,slate,'metal')
      b.box(end,.024,0,.128,.048,.126,zinc,'metal')
    }
    for(const h of [.133,.884,1.704])b.box(0,h,0,width,.044,.06,slate,'metal')
    if(!b.level){
      const n=Math.max(2,Math.round(width/.098))
      for(let i=0;i<n;i++){
        const u=(i+.5)*width/n-half
        b.box(u,.961,.036,width/n-.009,1.828,.037,0x30333b,'metal')
      }
    }else b.box(0,.959,.031,width,1.821,.039,0x30333b,'metal')
  })
}

function payment(b,x){
  b.box(x,.886,.307,.924,1.754,.807,0x165589,'metal')
  b.box(x,.095,.308,.93,.159,.823,0x233a50,'metal')
  b.box(x,1.834,.312,.926,.123,.808,0xe3ad2a,'metal')
  b.box(x,1.915,.34,.929,.051,.894,navy,'metal')
  b.box(x,1.936,.38,.939,.056,.922,slate,'metal')
  if(b.level>1)return
  b.box(x,1.11,.732,.852,1.522,.058,0x0f5886,'metal')
  sign(b,'machine','',0,x,1.083,.765,.846,1.673)
  if(!b.level){
    b.box(x-.129,1.624,.782,.557,.022,.071,zinc,'metal')
    b.box(x-.108,.654,.775,.536,.063,.024,slate,'metal')
    b.box(x+.28,.811,.775,.128,.025,.028,zinc,'metal')
  }
}

export function openFoyer(b){
  mainEquipment(b)
  booth(b,6.023,-.659)
  for(const x of [-4.376,-3.436])payment(b,x)
  slatRun(b,-3.721,-1.111,2.133)
  slatRun(b,3.746,-.217,1.841)
  slatRun(b,3.986,-2.173,3.864,pi*.5)
  slatRun(b,-3.297,-2.604,3.043,pi*.5)
  b.box(-5.157,1.059,.668,.624,2.106,1.973,slate,'metal')
  b.box(-5.157,.033,.668,.647,.067,1.997,zinc,'metal')
  b.box(-5.041,.894,1.848,.218,1.787,.215,0xee501a,'metal')
  if(b.level<2){
    sign(b,'help','',0,-5.041,.732,1.957,.197,1.263)
    sign(b,'helpHead','',0,-5.041,1.526,1.957,.196,.159)
  }
  // Stainless crossing markers beyond the fare equipment.
  for(let i=-3;i<=3;i++){
    const u=.509+i*1.598
    pipe(b,[u,-.01,4.581],[u,.881,4.581],.084,zinc)
    pipe(b,[u,.788,4.581],[u,.826,4.581],.088,lemon)
    if(!b.level)pipe(b,[u,.012,4.581],[u,.047,4.581],.107,rail)
  }
  // The public face sits below and ahead of the shutter, clear of the
  // service posts. From the bridge the exit and buses face the other way.
  b.box(-1.197,2.328,.928,6.81,.436,.088,navy,'metal')
  notice(b,'entry',-1.197,2.327,.974,6.777,.427)
  for(const u of [-4.188,-1.442,1.974])pipe(b,[u,2.526,.941],[u,3.392,.941],.029)
  b.box(3.158,2.467,.843,1.102,.635,.128,slate,'metal')
  b.box(3.139,2.469,.916,.994,.562,.02,0x111b25)
  b.box(3.158,2.966,.85,.069,.523,.097,slate,'metal')
}
