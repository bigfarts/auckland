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
    centered(832,y-12,335,26,prefix[j]+'  '+String(376091+j*34159), 'bold')
    centered(806,y+12,283,20,'MAX. GROSS   30 480 KG','bold')
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}
