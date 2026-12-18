import {plinth} from './streetscape-seat.js'

// Pay-by-plate terminal. Keep the painted blue side panel and number
// strips visible from up the street. The keypad faces the walking strip.
export function parkingMeter(b,area,key){
  const nick=0x878986,alloy=0xb2b1ab,boot=0x313534,slot=0x202525
  const paint=[0xa5a49f,0xafaead,alloy,0xb8b8b4,0xb6b5af,0xb2b2ae][key%6]
  const g=plinth(b,0,0,.456,.361,0x837e75,.026)
  b.hit(0,0,.42,.34)
  b.at(0,g,0,0,()=>{
    // Chamfers carry the vertical area identifiers. A thin shadow gap
    // divides the upper service panel and the locked lower compartment.
    const ring=(w,d)=>[[-w+.046,d],[w-.046,d],[w,d-.046],[w,.046-d],
                      [w-.046,-d],[.046-w,-d],[-w,.046-d],[-w,d-.046]]
    function casing(y,top,w,d,col,ao=.834){
      const pts=ring(w,d)
      for(let k=0;k<pts.length;k++){
        const [x,z]=pts[k],[u,v]=pts[(k+1)%pts.length]
        b.face('metal',col,[x,y,z],[u,y,v],[u,top,v],[x,top,z],null,[ao,ao,1,1])
      }
    }
    casing(0,.071,.203,.162,boot,.336)
    casing(.071,.538,.207,.166,0x898984,.654)
    casing(.538,.544,.204,.163,slot)
    casing(.544,1.592,.207,.166,paint)
    casing(1.592,1.608,.205,.165,boot)
    b.box(0,1.621,0,.432,.038,.346,nick,'metal')
    b.box(0,1.646,0,.483,.032,.388,boot,'metal')
    b.box(0,1.664,0,.479,.009,.379,alloy,'metal')
    b.box(0,1.669,0,.439,.009,.342,0x1f2d3a,'metal')
    for(let i=-3;i<=3;i++)b.box(.0541*i,1.675,0,.002,.002,.331,0x586876,'metal')
    // Recessed display, rubber key surround and contactless reader.
    b.box(0,1.266,.174,.276,.432,.024,0x777970,'metal')
    b.box(0,1.265,.187,.258,.414,.011,0x727771,'metal')
    b.box(0,1.354,.195,.176,.157,.008,0x1b3435,'metal')
    for(const side of [-1,1]){
      for(let j=-1;j<=1;j++)
        b.box(side*.106,1.354+j*.046,.196,.024,.026,.011,j===0?nick:0x244581,'metal')
    }
    b.label('lcd',0,1.355,.2,.163,.132,0,0,'meter')
    b.label('keys',0,1.165,.194,.245,.182,0,0,'meter')
    b.label('header',0,1.534,.168,.302,.066,0,0,'meter')
    b.box(0,.929,.174,.239,.136,.024,slot,'metal')
    b.box(-.046,.935,.191,.104,.081,.022,0x444948,'metal')
    b.box(-.046,.947,.204,.091,.015,.009,0x0b1211,'metal')
    b.box(-.046,.961,.208,.082,.005,.014,nick,'metal')
    b.box(-.081,.912,.204,.012,.006,.005,0x73b79d,'paint')
    b.box(.057,.935,.195,.068,.098,.024,0x171b1b,'metal')
    b.label('tap',.057,.935,.209,.061,.071,0,0,'meter')
    b.label('plate',0,.721,.168,.211,.184,0,0,'meter')
    b.box(.121,.613,.17,.021,.032,.015,boot,'metal')
    b.box(.121,.613,.178,.004,.017,.006,alloy,'metal')
    for(const side of [-1,1]){
      for(const sign of [-1,1])
        b.box(.202*side,.829,.117*sign,.015,1.523,.008,nick,'metal')
      for(let j=-3;j<=3;j++)
        b.box(side*.21,1.518,j*.025,.007,.102,.011,0x666966,'metal')
      b.at(side*.208,0,0,Math.PI*.5*side,()=>{
        b.box(0,1.304,.003,.21,.425,.009,0x586268,'metal')
        for(let j=-3;j<=3;j++)b.box(j*.026,.998,.004,.007,.181,.008,0x666966,'metal')
        b.label('side',0,1.304,.009,.204,.419,0,0,'meter')
      })
      if(area)b.at(side*.184,0,.143,Math.PI*.25*side,()=>{
        b.label(String(area),0,1.321,.002,.063,.515,0,0,'meter')
      })
      b.box(.153*side,.815,-.168,.006,1.472,.005,boot,'metal')
    }
    b.at(0,1.297,-.169,Math.PI,()=>b.label('side',0,0,0,.216,.441,0,0,'meter'))
  })
}
