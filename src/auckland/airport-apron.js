import {ink,steel,zinc,white,gold} from './airport-frame.js'

const rubber=0x292c2e,panel=0xb0b7b6,cream=0xc7cac4,fabric=0x727c84
const amber=0xe48c2b,red=0xc14325,blue=0x356789,blackGlass=0x2c444b
// Small civilian ground vehicles are placed in their aircraft's own
// local frame. Supports use the paved DEM, including transverse fall.
function vehicle(f,a,x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle)
  const pos=(u,w)=>[x+u*c+w*s,z-u*s+w*c]
  const [u,v]=a.point(x,z)
  const base=f.far?a.ground(z):f.floor(u,v,.132)
  const at=(u,h,w)=>{
    const [x,z]=pos(u,w)
    return a.pt(x,base+h,z)
  }
  function box(x,h,z,w,y,d,colour){
    f.line(at(x-w*.5,h,z),at(x+w*.5,h,z),y,colour,d)
  }
  function line(x,y,z,p,q,m,w,col,d=w){f.line(at(x,y,z),at(p,q,m),w,col,d)}
  function pipe(x,y,z,p,q,m,w,col,r=w,n=8){
    f.b.pipe(f.top(...at(x,y,z)),f.top(...at(p,q,m)),w,col,'paint',r,n)
  }
  function tyres(w,d,r=.211){
    if(f.coarse)return
    for(const v of [-d,d])for(const s of [-1,1]){
      pipe(s*(w-.107),r,v,s*(w+.086),r,v,r,rubber,r,10)
      pipe(s*(w+.087),r,v,s*(w+.101),r,v,r*.51,zinc)
      if(f.b.level===0)pipe(s*(w+.095),r,v,s*(w+.128),r,v,r*.212,steel)
    }
  }
  return {at,box,line,tyres,pipe}
}

function tug(f,a,x,z){
  const {box,line,tyres}=vehicle(f,a,x,z,Math.PI)
  box(0,.501,0,1.645,.607,2.773,cream)
  box(0,1.166,.322,1.67,.795,1.118,blackGlass)
  box(0,1.587,.333,1.69,.124,1.22,white)
  if(f.coarse)return
  box(0,.462,1.402,1.527,.321,.062,rubber)
  box(0,.397,-1.407,1.505,.216,.089,steel)
  box(0,.919,-.956,1.337,.291,.686,panel)
  box(0,.521,-1.471,.539,.17,.057,gold)
  box(0,1.746,.269,.243,.21,.298,amber)
  for(const s of [-1,1]){
    for(const v of [-.226,.832])line(s*.793,.759,v,s*.793,1.561,v,.089,white)
    box(s*.842,.654,.476,.041,.123,1.467,blue)
    box(s*.522,.618,1.448,.252,.128,.062,white)
    box(s*.576,.666,-1.428,.212,.103,.083,red)
  }
  tyres(.753,.844,.292)
}

function luggage(f,a,x,z,n,index){
  const {box,line,tyres}=vehicle(f,a,x,z,0)
  box(0,.437,0,1.477,.183,2.663,steel)
  if(index===0||index%3===2){
    box(0,1.028,.014,1.456,1.098,2.486,n%2===1?fabric:panel)
    if(f.coarse)return
    box(0,1.628,.014,1.549,.134,2.538,cream)
    for(const sign of [-1,1]){
      box(sign*.736,.634,0,.068,.146,2.461,blue)
      box(sign*.764,1.062,0,.019,.779,2.238,ink)
      box(sign*.782,1.135,0,.021,.599,2.196,n%2===1?0x836356:0x778688)
      for(const u of [-1.14,0,1.14])line(sign*.783,.459,u,sign*.783,1.554,u,.048,zinc)
    }
  }else{
    box(0,.824,0,1.425,.51,2.33,0x4a5b5d)
    if(f.coarse)return
    for(let j=0;j<6;j++){
      const s=j%2===0?1:-1,z=Math.floor(j*.5)*.728-.741
      const colour=[0x696d69,0x6d412c,0x415a6a,0x753c2d,0x424545,0x323645][(j+n)%6]
      box(.336*s,1.211,z,.647,.318,.681,colour)
      box(.336*s,1.378,z,.313,.041,.083,rubber)
    }
    for(const s of [-1,1]){
      for(const z of [-1.182,1.182])line(s*.692,.437,z,s*.692,1.391,z,.072,zinc)
      for(const h of [.66,.961,1.298])line(s*.692,h,-1.19,s*.692,h,1.19,.042,zinc)
    }
  }
  line(0,.281,-1.994,0,.322,-1.149,.067,steel)
  tyres(.669,.871)
}

function belt(f,a,x,z,side){
  const {line,box,tyres}=vehicle(f,a,x,z,side*Math.PI*.5)
  const end=Math.min(2.69,a.axis*.648)
  box(0,.479,-.143,1.46,.426,3.543,gold)
  line(0,end,-3.587,0,.706,3.017,.203,steel,1.263)
  if(f.coarse)return
  line(0,end+.119,-3.587,0,.821,3.017,.048,rubber,1.023)
  for(const s of [-1,1]){
    const p=s*.574
    line(p,.432,-1.322,p,end*.636+.338,.404,.117,steel)
    line(p,.432,.673,p,end*.831+.197,-2.117,.124,zinc)
    line(p,end+.911,-3.587,p,end*.444+1.271,.171,.045,amber)
    line(p,end-.068,-3.587,p,.628,3.017,.082,gold)
    for(let j=0;j<4;j++){
      const z=-3.527+j*1.181,h=end+j*(.709-end)*.179
      line(p,h,z,p,h+.89,z,.041,amber)
    }
  }
  tyres(.638,1.149,.236)
}
function stairs(f,a,x,z,side){
  const {box,line,tyres}=vehicle(f,a,x,z,-side*Math.PI*.5)
  const h=a.axis-.719
  box(0,.412,0,1.548,.297,3.132,cream)
  box(0,h-.117,1.387,1.538,.211,1.041,steel)
  line(0,.227,-1.815,0,h-.106,.948,.219,panel,1.372)
  for(const s of [-1,1]){
    const v=s*.699
    line(v,1.024,-1.884,v,h+.942,.939,.058,amber)
    if(f.coarse)continue
    for(let j=0;j<4;j++)line(v,.126+j*h*.322,-1.884+j*.953,v,1.043+j*h*.322,-1.884+j*.953,.061,zinc)
    line(v,h+.94,.939,v,h+.94,1.839,.069,steel)
    line(v,h,1.839,v,h+.94,1.839,.066,steel)
  }
  if(!f.coarse){
    for(let j=0;j<9;j++)box(0,.217+(h-.217)*j/8,-1.815+.335*j,1.354,.066,.329,white)
    tyres(.703,.824,.179)
  }
}

export function standObjects(f,a,n){
  const small=a.type===2
  const side=n===4?-1:1
  const rear=a.length*.856
  const x=side*(a.radius+(small?3.634:6.3))
  if(n%3!==1){
    tug(f,a,x,small?-.653:-1.017)
    for(let j=0;j<(small?1:2);j++)luggage(f,a,x,1.864+j*3.214,n,j)
  }
  if(small)stairs(f,a,-side*(a.radius+2.068),rear,-side)
  else if(n%4!==0)belt(f,a,(a.radius+3.595)*side,rear,side)
  if(f.coarse)return
  const corner=a.span*.473
  for(const [u,v] of [[-1.939,-1.841],[1.939,-1.841],[corner,a.length*.712],[-corner,a.length*.712]]){
    const {pipe,box}=vehicle(f,a,u,v,0)
    box(0,.021,0,.282,.043,.289,0x413837)
    pipe(0,.041,0,0,.229,0,.102,0xe65d20,.068)
    pipe(0,.228,0,0,.334,0,.069,white,.049)
    pipe(0,.333,0,0,.439,0,.051,0xce4e21,.027)
  }
}

