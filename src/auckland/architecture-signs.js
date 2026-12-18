// Signwriting on fixed fascia boards, hanging blades and vinyl on shop glass.
// The words are the local POI name. No additional addresses, numbers, trading
// claims or opening times are filled in.
const hex=rgb=>'#'+(rgb&0xffffff).toString(16).padStart(6,'0')
const pharmacy=/pharmac(y|ies)|chemist|unichem|life pharmacy/i
const barber=/barber/i
const cafe=/\bcaf[eé]\b|\bcoffee\b|roasters/i
const foods=/sushi|eatery|\bdeli\b|thai|kebab|donburi|noodle|tandoor|pizza|dumpling|bbq|restaurant|kitchen|grill|burger|roast|pizzeria|\bbar\b|bakery|bakehouse|tavern/i
const modern=/\bASB\b|ANZ\b|BNZ\b|westpac|KiwiBank|^NZ |^AA |Subway|Westfield|post shop|Woolworths|Countdown|PAK.nSAVE|Shoe Clinic|JB Hi-Fi|Vodafone|warehouse|clinic|dental|health|automotive|tyres|services|repairs/i
const retail=/studio|vintage|boutique|florist|flowers|fashion|beauty|nail|gallery|interiors|wine|fine|hair|massage|books|jewell/i
const retailDaily=/superette|takeaway|dairy|convenience|liquor|mart|market|grocer|fruit/i
const printed=[
  ['700','"Helvetica Neue",Arial,sans-serif',.008],
  ['600','Georgia,"Times New Roman",serif',.044],
  ['700','"Avenir Next",Trebuchet MS,sans-serif',.088],
  ['italic 600','Georgia,"Times New Roman",serif',.024],
  ['500','"Avenir Next",Arial,sans-serif',.121],
  ['800','Arial,"Helvetica Neue",sans-serif',.036],
  ['400','Georgia,"Times New Roman",serif',.122],
  ['italic 800','"Trebuchet MS",Arial,sans-serif',.008]
]
function style(s,n){
  if(modern.test(s)||pharmacy.test(s))return 0
  if(retailDaily.test(s))return n&1?5:7
  if(barber.test(s))return 1
  if(retail.test(s))return [1,3,4,6][n%4]
  if(cafe.test(s)||foods.test(s))return [1,2,3,4,5,6][n%6]
  return n%8
}
function symbol(c,x,y,d,colour,mark){
  c.save()
  c.translate(x,y)
  c.scale(d,d)
  c.fillStyle=colour
  c.strokeStyle=colour
  if(mark===1){
    c.fillRect(-.141,-.438,.282,.876)
    c.fillRect(-.438,-.141,.876,.282)
  }else if(mark===2){
    c.fillRect(-.201,-.421,.402,.842)
    c.beginPath()
    c.rect(-.182,-.39,.364,.78)
    c.clip()
    c.rotate(-.576)
    for(let i=-3;i<=3;i++){
      c.fillStyle=i%2?'#164a82':'#b63228'
      c.fillRect(-.576,.175*i-.044,1.15,.088)
    }
  }else if(mark===3){
    c.lineWidth=.061
    c.lineJoin='round'
    c.beginPath()
    c.moveTo(-.351,-.09)
    c.bezierCurveTo(-.325,.429,.199,.429,.228,-.09)
    c.closePath()
    c.stroke()
    c.beginPath()
    c.arc(.25,.018,.111,-1.6,1.94)
    c.stroke()
    c.fillRect(-.431,.331,.786,.052)
    for(let i=0;i<2;i++){
      const u=-.144+i*.149
      c.beginPath()
      c.moveTo(u,-.177)
      c.bezierCurveTo(u+.068,-.285,u-.092,-.33,u,-.452)
      c.stroke()
    }
  }
  c.restore()
}

export function shopFace(ctx,s,w,h,colour,bg){
  if(s==='Cornwall Park Cafe'&&bg==null&&w<h*1.85){
    ctx.fillStyle=hex(colour)
    ctx.font='600 '+h*.302+'px Georgia, serif'
    ctx.textBaseline='middle'
    ctx.textAlign='left'
    for(const [i,word] of ['CORNWALL','PARK','CAFE'].entries())
      ctx.fillText(word,w*.044,h*(.192+i*.308),w*.913)
    return
  }
  // Painted steel panel on the lower terrace at Silverdale. The header
  // and footer occupy opposite corners of the same weathering steel.
  if(s==='The Container Cafe'&&bg==null&&w/h<4){
    ctx.fillStyle=hex(colour)
    ctx.textBaseline='middle'
    ctx.textAlign='left'
    ctx.font='700 '+h*.177+'px Georgia, serif'
    ctx.fillText('THE',w*.018,h*.179,w*.159)
    ctx.font='bold '+h*.576+'px Georgia, serif'
    ctx.fillText('Container',w*.016,h*.517,w*.956)
    ctx.textAlign='right'
    ctx.font='bold '+h*.152+'px Arial, sans-serif'
    ctx.letterSpacing=h*.034+'px'
    ctx.fillText('CAFE',w*.973,h*.889,w*.335)
    return
  }
  // The former post office retains its narrow gable board. Its side
  // panels carry the same words arranged in a shorter lock-up.
  if(s==='Wise Fox Food Co'&&bg==null){
    ctx.fillStyle=hex(colour)
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    const narrow=w<h*3
    ctx.font='600 '+Math.min(h*.617,w*.162)+'px Arial, sans-serif'
    ctx.letterSpacing=Math.min(h*.042,w*.014)+'px'
    ctx.fillText('WISE FOX',w*(narrow?.5:.459),h*(narrow?.421:.531),w*(narrow?.924:.747))
    ctx.font='600 '+Math.min(h*.176,w*.108)+'px Arial, sans-serif'
    ctx.letterSpacing=.007*w+'px'
    if(narrow)ctx.fillText('FOOD CO',w*.5,h*.73,w*.646)
    else{
      ctx.fillText('FOOD',w*.883,h*.397,w*.104)
      ctx.fillText('CO',w*.883,h*.619,w*.104)
    }
    return
  }
  let n=3817
  for(let i=0;i<s.length;i++)n=(Math.imul(n,16777619)^s.charCodeAt(i))>>>0
  const glass=bg==null
  const kind=style(s,n)
  const [weight,family,tracking]=printed[kind]
  const mark=pharmacy.test(s)?1:barber.test(s)?2:cafe.test(s)?3:0
  const symbolW=mark&&w>h*3.73?h*.792:0
  const caps=kind>3&&kind<7||kind===2||barber.test(s)
  const text=caps?s.toUpperCase():s
  const ink=hex(colour)
  if(!glass){
    ctx.fillStyle=hex(bg)
    ctx.fillRect(0,0,w,h)
  }
  const ruled=!glass&&w>h*3.5&&kind===1&&n%3===2
  if(ruled){
    ctx.fillStyle=ink
    ctx.globalAlpha=.63
    ctx.fillRect(0,.043*h,w,.017*h)
    ctx.fillRect(0,.94*h,w,.017*h)
    ctx.globalAlpha=1
  }
  const size=(ruled?.693:caps?.786:.799)*h
  ctx.font=weight+' '+size+'px '+family
  ctx.letterSpacing=tracking*size+'px'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const width=Math.min(w*.942-symbolW,ctx.measureText(text).width)
  const x=.5*(w+symbolW),y=h*(caps?.541:.527)
  const extra=kind===2||kind===6
  if(extra&&w>width+symbolW+1.276*h&&!glass){
    ctx.fillStyle=ink
    ctx.fillRect(h*.09,h*.497,(w-width-symbolW)*.5-h*.275,h*.02)
    ctx.fillRect((w+width+symbolW)*.5+h*.185,h*.497,(w-width-symbolW)*.5-h*.275,h*.02)
  }
  if(!glass&&(kind===5||kind===7)){
    ctx.fillStyle='#0e111440'
    ctx.fillText(text,x+.029*h,y+.042*h,width)
  }
  ctx.fillStyle=ink
  ctx.fillText(text,x,y,width)
  if(symbolW)symbol(ctx,x-width*.5-symbolW*.588,h*.5,symbolW,ink,mark)
}
