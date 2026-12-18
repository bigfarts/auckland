import {sign} from './station-furniture.js'
const navy=0x152239,bright=0xf7f5e9,silver=0xb8b8b9,black=0x232833
export function entranceSign(b,title,x,y,z,yaw,width){
  b.at(x,y,z,yaw,()=>{
    const h=Math.min(.804,width*.118)
    b.box(0,0,0,width+.076,h+.071,.164,navy,'metal')
    sign(b,'entry',title,0,0,0,.085,width,h)
    if(!b.level)b.box(0,h*.5+.057,.013,width+.136,.046,.204,silver,'metal')
  })
}

export function stationLetters(b,title,x,y,z,yaw,width,height=.781){
  b.at(x,y,z,yaw,()=>{
    b.box(0,-.096,0,width*.981,.063,.065,0x282b2d,'metal')
    b.box(0,.097,0,width*.981,.051,.065,0x282b2d,'metal')
    if(!b.level){
      sign(b,'letters',title,0,0,-.009,.044,width,height)
      sign(b,'letters',title,2,0,-.005,.079,width,height)
    }
    sign(b,'letters',title,1,0,0,.115,width,height)
  })
}
export function exitSign(b,label,x,y,z,yaw,dir,width=2.83){
  b.at(x,y,z,yaw,()=>{
    b.box(0,0,0,width,.554,.107,0x272927)
    sign(b,'exit',label,dir,0,0,.057,width-.052,.497)
  })
}
export function ticketGates(b,x,y,z,yaw,lanes=5){
  b.at(x,y,z,yaw,()=>{
    for(let j=0;j<=lanes;j++){
      const u=(j-lanes*.5)*1.036
      b.box(u,.491,0,.233,.893,1.578,silver,'metal',.384)
      b.box(u,.956,0,.243,.066,1.604,black)
      b.box(u,.112,0,.21,.201,1.567,navy)
      for(let d of [-1,1]){
        b.box(u,.96,d*.571,.237,.097,.372,black)
        b.box(u,1.013,d*.57,.205,.011,.257,0x2170a7)
        b.box(u,.744,d*.798,.216,.206,.048,black)
        b.box(u,.754,d*.825,.127,.058,.017,d<0?0xb52e21:0x208864,'stationLight')
        if(!b.level){
          b.box(u,.79,d*.794,.231,.282,.02,navy)
          b.box(u,.723,d*.409,.293,.466,.562,0x205670,'screenGlass')
          b.box(u,.79,d*.422,.316,.063,.567,0xf6c832)
          b.box(u,.878,d*.792,.221,.027,.051,bright)
        }
      }
    }
  })
}
export function beacon(b,x,y,z,yaw){
  b.at(x,y,z,yaw,()=>{
    b.box(0,.109,0,.678,.211,.517,silver,'pierFace')
    b.box(0,2.89,0,.529,5.588,.322,0x143253,'metal')
    b.box(0,4.83,0,.538,.063,.334,0xf1ce42)
    b.box(0,3.149,.179,.355,1.506,.04,0x27578a)
    for(let side of [-1,1]){
      b.at(0,0,0,side>0?0:Math.PI,()=>{
        sign(b,'entry','',0,0,5.262,.166,.501,.501)
        b.box(0,4.216,.167,.383,.319,.027,0xf6cc2f,'paint')
      })
    }
  })
}
