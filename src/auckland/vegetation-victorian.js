// Ornamental pool in Albert Park. Separate turnings preserve the
// rolled lip, fluted bell and beads of the dark metalwork. Heights are
// relative to the surface of the water, including the submerged plinth.
import {shade} from '../mesh.js'
import {basinLip,turn,oval,sweep,lobes} from './vegetation-turned.js'

const metal='metal',iron=0x263d35,patina=0x42604e,bright=0x64705a
const bronze=0x514937,deep=0x192723,cream=0xffefd2
const tau=Math.PI*2

function face(b,x,y,scale,colour,hair){
  const s=scale,ball=(a,c,d,e,f,g,color=colour)=>
    oval(b,metal,color,x+a*s,y+c*s,d*s,e*s,f*s,g*s)
  ball(0,0,0,.111,.137,.108)
  ball(.04,-.056,0,.072,.074,.075)
  ball(.105,-.034,0,.024,.034,.021)
  ball(.108,-.076,0,.01,.006,.039,deep)
  for(const k of [-1,1]){
    ball(.002,-.018,k*.103,.022,.038,.012)
    ball(.102,-.004,k*.043,.011,.006,.021,deep)
    ball(.096,.012,k*.046,.014,.009,.034,hair)
  }
  if(!b.level)for(let i=0;i<29;i++){
    const a=i*2.399963,f=i/28,r=.128*Math.sqrt(f)
    const size=.031+.014*Math.sin(i)
    const u=Math.cos(a)*r
    ball(u,.132-.079*f+Math.min(0,u)*1.01,Math.sin(a)*r,size,.033,.031,shade(hair,.81+.182*Math.sin(a)))
  }
}

// Small robed attendants seated on the corners. Rolled robes and
// shoulder cloaks, bent forearms and curled shells at their feet.
function attendant(b){
  const ball=(...v)=>oval(b,metal,iron,...v)
  b.at(.704,1.061,0,.054,()=>{
    ball(.008,-.061,0,.154,.168,.167)
    turn(b,metal,iron,[[-.141,.161,.611,.036],[-.096,.201,.78,.052],
      [.057,.145,.97,.042],[.169,.148,1,.044],[.279,.191,1,.036],[.327,.168,1,.042],
      [.383,.082,1,.04]],33,6)
    ball(0,.383,0,.07,.093,.071)
    face(b,.036,.493,.991,patina,iron)
    sweep(b,metal,bright,[[-.108,.289,-.118,.032],[.008,.337,-.137,.026],
      [.111,.291,-.127,.021],[.162,.224,-.06,.024],[.132,.156,.092,.02]])
    for(const sign of [-1,1]){
      const knee=.291+.027*sign
      ball(.014,.259,.166*sign,.088,.092,.089)
      sweep(b,metal,iron,[[0,.26,.184*sign,.081],[.153,.116,.214*sign,.069],
        [.302,.157,.141*sign,.046],[.339,.109,.117*sign,.042]])
      ball(.343,.106,.119*sign,.059,.043,.048)
      sweep(b,metal,iron,[[.059,-.061,.092*sign,.129],[knee,.01,.142*sign,.124],
        [.294,-.179,.151*sign,.071],[.366,-.221,.14*sign,.041]])
      ball(.351,-.211,.123*sign,.079,.039,.054)
      for(let i=0;i<5;i++){
        const t=i*.274
        sweep(b,metal,i%2?deep:patina,[[.011,-.091,.219*sign,.016],
          [.119,-.143+.195*t,.208*sign,.019],[.289,-.123+.196*t,.226*sign,.014]],5)
      }
    }
    sweep(b,metal,patina,[[.306,.138,.098,.034],[.358,.112,.052,.072],
      [.389,.139,-.012,.057],[.379,.173,-.038,.034],[.357,.169,-.04,.026]])
    ball(.343,-.297,0,.093,.067,.163)
    turn(b,metal,bright,[[.066,.151,.816],[.093,.152],[.103,.146]],20)
  })
}

function finial(b){
  b.at(-.009,3.977,.02,-1.094,()=>{
    turn(b,metal,bronze,[[0,.122,.778,.023],[.036,.142,1,.042],
      [.201,.126,.896,.059],[.317,.133,.964,.093],[.424,.114,.812,.067],
      [.519,.131,.791,.03],[.609,.109,.716,.054],[.697,.093,.842,.032],
      [.764,.133,1,.038],[.813,.145,1,.065],[.844,.128],[.887,.062]],47,9)
    for(let i=0;i<5;i++){
      const s=i*.039-.081
      sweep(b,metal,i===3?bright:patina,[[.127,.05,s,.013],[.104,.217,s+.049,.022],
        [.129,.359,s+.012,.019],[.123,.452,s-.024,.015]],5)
    }
    oval(b,metal,bronze,0,.878,0,.041,.085,.049)
    face(b,.007,.957,.714,bronze,iron)
    oval(b,metal,iron,-.068,.994,-.016,.073,.082,.063)
    sweep(b,metal,bronze,[[.003,.809,.121,.052],[.046,.673,.142,.041],
      [.142,.539,.074,.033],[.13,.512,.053,.029]])
    sweep(b,metal,bronze,[[0,.817,-.111,.046],[-.068,.937,-.161,.039],
      [.024,1.016,-.088,.027]])
  })
}

function plinth(b){
  b.box(0,.115,0,1.393,.46,1.393,cream,'plaster',.613)
  b.box(0,.569,0,1.17,.483,1.17,iron,metal,.619)
  b.box(0,.812,0,1.166,.036,1.166,deep,metal)
  lobes(b,4,()=>{
    b.box(.803,.117,0,.94,.449,.71,cream,'plaster',.641)
    b.box(.793,.354,0,.86,.058,.631,cream,'plaster')
    b.box(.787,.397,0,.802,.029,.588,cream,'plaster')
    b.box(.78,.638,0,.764,.47,.552,deep,metal,.517)
    b.box(.789,.868,0,.778,.026,.567,iron,metal)
    if(!b.level)b.box(1.165,.653,0,.009,.184,.291,iron,metal)
  })
  turn(b,metal,iron,[[.81,.624,.612],[.874,.643],[.916,.571,.743],
    [1.572,.542,.911],[1.626,.547],[1.643,.593],[1.681,.622,.782],
    [1.729,.611],[1.758,.52,.88],[1.83,.493],[1.864,.435],
    [1.903,.431],[1.931,.362],[1.981,.314],[2.033,.324],
    [2.079,.285],[2.124,.239],[2.225,.218],[2.321,.221],
    [2.433,.279],[2.448,.297],[2.478,.307]],62)
  if(!b.level){
    lobes(b,4,()=>attendant(b))
    lobes(b,4,()=>{
      oval(b,metal,patina,.56,1.237,0,.059,.233,.189)
      oval(b,metal,iron,.598,1.237,0,.067,.179,.139)
      oval(b,metal,deep,.644,1.216,0,.058,.068,.098)
      for(const k of [-1,1]){
        oval(b,metal,bright,.653,1.304,.056*k,.029,.019,.039)
        oval(b,metal,iron,.641,1.221,.073*k,.059,.086,.044)
      }
      b.pipe([.66,1.221,0],[.724,1.213,0],.033,patina,metal,.031,11,false)
      b.pipe([.718,1.213,0],[.728,1.213,0],.023,deep,metal,.023,9,false)
    },Math.PI*.25)
    lobes(b,12,()=>{
      sweep(b,metal,patina,[[.292,2.008,0,.011],[.303,2.12,.059,.042],
        [.226,2.263,.058,.035],[.259,2.368,-.044,.041],[.293,2.399,-.047,.014]],6)
      oval(b,metal,bright,.298,2.039,0,.019,.019,.019,6)
    })
  }
}

function bowls(b){
  turn(b,metal,iron,[[2.444,.263,.652],[2.517,.296,.719,.03],
    [2.549,.43,.692,.026],[2.574,.582,.732,.022],[2.642,.762,.787,.018],
    [2.72,.874,.831,.016],[2.806,.941,.991,.014],[2.837,.977],
    [2.867,1.039],[2.898,1.042],[2.927,1.017],[2.932,.956],[2.862,.919,.882]],132,32)
  b.disc(0,2.896,0,.973,0x405e50,'paint',78)
  turn(b,metal,patina,[[2.896,.336,.773],[2.933,.309],[2.967,.278,.648,.049],
    [3.088,.193,.797,.081],[3.285,.132,1,.094],[3.412,.101,1,.073],
    [3.476,.128],[3.519,.196]],52,7)
  turn(b,metal,iron,[[3.498,.101,.792],[3.536,.214,.843,.044],
    [3.615,.311,.814,.043],[3.674,.365,.937,.046],[3.742,.426,.951,.031],
    [3.771,.459],[3.803,.468],[3.82,.441],[3.819,.397],[3.772,.386]],72,14)
  b.disc(0,3.789,0,.419,0x3a594a,'paint',52)
  turn(b,metal,bright,[[3.777,.06],[3.838,.121],[3.882,.146],
    [3.946,.128],[3.972,.163],[3.985,.154]],32)
  b.disc(0,3.985,0,.154,bronze,metal,32)
  if(!b.level){
    lobes(b,52,()=>oval(b,metal,patina,.971,2.828,0,.034,.047,.043,6))
    lobes(b,27,()=>oval(b,metal,patina,.432,3.742,0,.022,.027,.024,6))
    lobes(b,4,()=>{
      sweep(b,metal,iron,[[.281,2.963,0,.036],[.263,3.049,.117,.071],
        [.122,3.244,.1,.053],[.124,3.34,.021,.052],[.184,3.38,.014,.028]])
      oval(b,metal,bright,.271,3.067,.143,.018,.019,.019,7)
      oval(b,metal,bright,.956,2.773,0,.061,.074,.054,8)
    })
    finial(b)
  }else{
    turn(b,metal,bronze,[[3.982,.133],[4.33,.11],[4.478,.124],[4.638,.082],
      [4.793,.144],[4.887,.04]],11)
    oval(b,metal,bronze,0,4.94,0,.08,.105,.077,6)
  }
}

// Four low jets enter the pool between figures, with narrower arcs at
// the shell mouths. Falling drops trace the edges of the two cast bowls.
export function albertFountain(b,jet){
  basinLip(b)
  plinth(b)
  bowls(b)
  if(b.level>1)return
  for(let j=0;j<4;j++){
    const a=j*tau/4
    const radial=(angle,x,y)=>[x*Math.cos(angle),y,x*Math.sin(angle)]
    jet(radial(a+tau/8,.718,1.213),radial(a+tau/8,2.722,.026),.973,.0132)
    jet(radial(a,1.061,1.211),radial(a,2.971,.016),1.17,.0095)
    jet(radial(a,1.013,2.808),radial(a,1.432,.016),.782,.0073)
    for(let k=0;k<5;k++){
      const t=a+.169+k*.314
      jet(radial(t,.467,3.801),radial(t,.631,2.931),.447,.0037)
    }
  }
}
