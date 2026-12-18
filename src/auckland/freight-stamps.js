// Lettering only, using the family of colours visible at the terminal.
// Prefixes and numbers are illustrative. No live cargo inventory is used.
// https://poal.co.nz/sites/default/files/2024-09/2024%20Annual%20Report.pdf
const owners=['MAERSK','COSCO','CMA CGM','ONE','MSC','Hapag-Lloyd','EVERGREEN','OOCL',
  'TRITON','tex','CAI','seaco','','','','']
const prefix=['MSKU','CSLU','CMAU','ONEU','MSCU','HLXU','EGHU','OOLU',
  'TCNU','TEXU','CAIU','SEGU','TGHU','FSCU','FCIU','CAXU']

export function stamp(col,key,cold){
  const v=key&15
  if(v>11)return v
  if(cold)return [0,0,1,7,0,4,12,13,14,15,15,0][v]
  const r=col>>16&255,g=col>>8&255,b=col&255
  if(b>r*1.16)return [1,2,2,8,11,12][v%6]
  if(g>r*1.064&&g>b*1.035)return v%3===1?6:13
  if(r>171&&b>105&&g<123)return 3
  if(r>b*1.57&&g>r*.477)return v%2?5:4
  if(r>g*1.201)return [8,9,10,11,12,14][v%6]
  if(r+g+b>398)return v%3===2?7:0
  return v%3+13
}
// ISO 6346 Annex A. The alphabet starts at ten and skips multiples of
// eleven. This keeps the painted check digit consistent with its number.
export function checkDigit(label){
  let sum=0
  for(let i=0;i<10;i++){
    const c=label.charCodeAt(i)-65
    const n=i<4?c+10+Math.floor((c+9)/10):+label[i]
    sum+=n*(1<<i)
  }
  return sum%11%10
}
export function freightStamps(T){
  const canvas=document.createElement('canvas')
  const w=canvas.width=1024,h=canvas.height=1024
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='black'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='white'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const centered=(x,y,width,size,label,face)=>{
    ctx.save()
    ctx.font=face+' '+size+'px Arial,sans-serif'
    ctx.translate(x,y)
    ctx.scale(width/Math.max(1,ctx.measureText(label).width),1)
    ctx.fillText(label,0,0)
    ctx.restore()
  }
  for(let j=0;j<16;j++){
    const y=j*64+34
    if(owners[j])centered(320,y,612,62,owners[j],j===2||j===9?'italic 900':'900')
    for(let k=0;k<4;k++){
      const number=String(100000+(276091+j*34159+k*290479)%900000)
      const digit=checkDigit(prefix[j]+number)
      const x=736+(k%2)*192,v=y+(k<2?-16:16)
      centered(x,v-7,169,15,prefix[j]+'  '+number+'  '+digit,'bold')
      centered(x,v+5,144,11,'MAX. GROSS   30 480 KG','bold')
    }
  }
  // Vacant left cells on unbranded rows carry the fleet-number plates.
  for(let i=0;i<=70;i++){
    const x=32+(i%10)*64,y=786+Math.floor(i/10)*32
    centered(x,y,i===70?59:43,i===70?17:28,i===70?'NOELL':String(i),'bold')
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}
