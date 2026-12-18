import {facade} from './university-library-kit.js'
import {clerestories} from './university-library-union.js'
import {shadow,seal,navy,pale,white,aluminium,wall,plinth,flashing,slate,
  rib,verticals,shop,condenser} from './university-library-shell.js'
import {shadeSail} from './university-library-sail.js'

function stores(k){
  const a=3.907,d=25.779
  const F=facade(k,18.573,a,18.573,d)
  k.block(18.819,32.974,a+.243,d-.238,41.684,54.526,slate,aluminium)
  k.block(18.588,33.213,a+.086,d-.194,54.506,54.728,flashing)
  clerestories(k,F,[48.914,51.707,54.657],5)
  const back=facade(k,33.213,25.446,33.213,4.105)
  clerestories(k,back,[42.653,45.631,48.914,51.707,54.67],5,wall)
  for(const [x,z,u,v] of [[18.591,25.579,33.216,25.579],[33.216,4.083,26.201,4.083]]){
    const f=facade(k,x,z,u,v)
    f.box(0,f.span,41.376,48.926,-.114,.215,plinth,'plaster')
    clerestories(k,f,[48.914,51.707,54.611],3)
  }
  shop(k,F,'Uni Sushi',0x2d3132,3,45.6,48.896,{right:4.177})
  shop(k,F,'Campus Store',0x124a70,4,45.6,48.896,{left:4.191,right:16.94,style:'backlit'})
  F.box(16.947,F.span,45.46,48.949,-.087,.211,shadow)
  F.glass(17.031,F.span-.086,45.737,48.334,-.021,2,5)
  verticals(k,F,17.096,F.span-.158,45.589,48.332,.071,shadow,4)
  F.label('Student Quad',19.32,48.608,.013,3.281,.384,pale,navy)
  F.box(0,F.span,44.182,45.515,.074,.349,plinth)
  F.box(.15,F.span-.15,48.918,49.767,.329,.442,navy,'metal')
  F.label('UNIVERSITY OF AUCKLAND',11.007,49.344,.352,12.114,.635,pale,navy,'shop')
  if(k.far)return
  for(let j=0;j<7;j++){
    const z=a+.153+j*3.051
    k.block(18.972,32.771,z,z+.131,54.701,55.293,0x9e9f99)
    k.face(0xbdbdb8,[18.984,54.731,z+2.91],[32.692,54.731,z+2.91],
      [32.692,55.267,z+.128],[18.984,55.267,z+.128],27)
  }
  k.block(24.204,26.479,4.305,25.074,54.81,55.979,wall,flashing)
  if(k.detail){
    for(let j=0;j<5;j++){
      const z=2.145+j*4.275
      F.box(z-.883,z+.886,48.899,49.013,.712,.736,slate,'metal')
      F.light(z,48.861,.589,1.342,45.601)
    }
  }
  if(k.detail)for(let j=0;j<6;j++){
    const z=a+.14+j*4.299
    k.block(18.426,18.893,z-.113,z+.113,45.416,54.629,wall)
  }
}

function foodCourt(k){
  const low=45.6,y=48.759
  k.block(-22.342,7.269,29.611,51.126,44.721,55.371,plinth,flashing)
  k.block(-22.56,7.489,29.281,51.323,55.257,55.551,slate,0x848681)
  const face=facade(k,7.492,29.361,-22.579,29.361)
  clerestories(k,face,[45.619,48.828,52.157,55.456],7)
  for(const [x,z,u,v,n] of [[-22.595,29.284,-22.595,51.342,5],[-22.594,51.342,7.437,51.342,7]]){
    clerestories(k,facade(k,x,z,u,v),[45.588,48.828,52.173,55.468],n)
  }
  k.block(-7.712,1.893,51.237,55.436,44.723,49.132,wall)
  const office=facade(k,1.872,55.451,-7.694,55.451)
  office.glass(0,office.span,46.396,48.784,-.131,2,3)
  k.block(18.302,33.112,29.667,51.042,41.226,55.351,slate,flashing)
  k.block(18.097,33.346,29.523,51.219,55.32,55.661,slate,0xa09d97)
  for(const [x,z,u,v,n] of [[33.351,29.572,18.108,29.572,4],[18.122,51.263,33.323,51.263,4],
    [33.343,51.263,33.343,29.572,5],[18.092,29.532,18.092,51.251,5]]){
    const F=facade(k,x,z,u,v)
    F.box(0,F.span,41.571,45.723,-.041,.318,plinth,'plaster')
    if(x===18.092)clerestories(k,F,[48.797,52.29,55.526],n)
    else clerestories(k,F,[45.633,48.797,52.29,55.526],n)
  }
  k.block(24.569,29.543,51.173,53.907,44.816,54.532,wall)
  k.block(7.327,10.52,29.469,51.361,44.606,48.92,plinth)
  const f=facade(k,10.729,51.352,10.729,29.44)
  const g=facade(k,18.087,29.442,18.087,51.393)
  shop(k,f,'Food Court',0x43554e,3,low,y,{right:9.715})
  shop(k,f,'Hello Chinese',0x962e23,3,low,y,{left:9.744})
  shop(k,g,'Boongs',0x8b4d36,3,low,y,{right:8.56})
  shop(k,g,'Nick’s Kitchen',0x2c3642,3,low,y,{left:8.594})
  k.block(10.628,18.245,29.457,51.444,45.273,45.6,plinth,0x978f82)
  k.block(18.323,26.555,25.721,29.38,42.444,45.6,plinth,0xa89c91)
  k.block(-1.083,26.553,26.048,29.532,48.746,49.042,wall,flashing)
  k.block(18.353,26.551,25.719,29.472,48.937,54.54,wall,flashing)
  const fascia=facade(k,18.502,26.071,-1.038,26.071)
  fascia.box(0,fascia.span,48.472,49.093,.073,.34,slate)
  fascia.label('FOOD COURT',4.176,48.777,.09,5.461,.417,pale,slate)
  const roof=facade(k,7.281,29.414,7.281,51.368)
  roof.box(0,roof.span,48.729,55.303,-.082,.439,wall)
  for(const [x,u,h,l] of [[7.332,13.483,54.588,58.052],[13.483,18.217,58.052,54.588]]){
    k.skin('balustrade',0x8eadb4,[x,h,51.348],[u,l,51.348],[u,l,29.402],[x,h,29.402])
    if(!k.far)for(let i=0;i<13;i++){
      const v=29.449+i*1.822
      k.line([x,h,v],[u,l,v],.129,slate)
    }
  }
  if(k.far)return
  for(let x of [7.349,13.483,18.189])k.line([x,x===13.483?58.033:54.604,29.45],[x,x===13.483?58.033:54.604,51.241],.172,slate)
  for(let x of [-.867,3.882,8.789,18.313])k.block(x-.132,x+.132,26.105,26.369,45.522,48.822,wall)
  condenser(k,-7.23,.676,37.142,39.481,55.524,57.957)
  condenser(k,21.762,29.176,44.114,46.631,55.658,57.046)
  if(!k.detail)return
  for(let x=1.113;x<25.614;x+=3.226)fascia.light(18.52-x,48.68,-1.94,1.452,low)
  const room=k.interior()
  for(let i=0;i<6;i++){
    const z=31.271+i*3.644
    for(const x of [13.348,15.516]){
      k.line([x,49.697,z],[x,x<14?57.831:56.378,z],.029,aluminium)
    }
    k.block(12.867,15.891,z-.119,z+.124,49.581,49.717,slate)
    facade(room,12.919,z,15.838,z).light(1.448,49.548,0,2.872,45.6)
  }
  // Cross cables carry lamps below the field of fabric, clear of the
  // low corner anchors and the first gallery.
  for(const z of [8.491,14.773,21.991]){
    const x=z===14.773?-.741:3.97
    k.line([x,48.967,z],[18.616,48.967,z],.029,slate)
    for(const u of [7.403,13.372]){
      k.block(u-.787,u+.787,z-.052,z+.051,48.888,48.988,slate)
      facade(k,u-1,z,u+1,z).light(1,48.867,0,1.483,45.6)
    }
  }
}
export function studentQuad(k){
  stores(k)
  foodCourt(k)
  shadeSail(k)
}
