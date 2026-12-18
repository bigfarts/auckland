// Highway Gothic outlines from Roadgeek 2014, see public/licenses/roadgeek.
// One design unit is 1/1000 of a nominal capital. The atlas is painted as
// soon as a block streams in, without waiting for a system or web font.
import alphabets from './highway-alphabets.json' with {type:'json'}
const cache=new Map()
const clean=s=>String(s).normalize('NFC').replace(/[’‘]/g,"'").replace(/[–—]/g,'-')
function letters(text,series,draw){
  const table=alphabets[series]
  let x=0,left=Infinity,right=0
  for(const c of clean(text)){
    const g=table[c]
    if(!g)throw Error('Missing road character '+c+' in Series '+series)
    if(g[5]){
      left=Math.min(left,x+g[1])
      right=Math.max(right,x+g[3])
      if(draw){
        let path=cache.get(g)
        if(!path)cache.set(g,path=new Path2D(g[5]))
        draw.save()
        draw.translate(x,0)
        draw.fill(path)
        draw.restore()
      }
    }
    x+=g[0]
  }
  return Number.isFinite(left)?{left,width:right-left}:{left:0,width:0}
}

export const inscriptionWidth=(s,series='EM')=>letters(s,series).width*.001

// A common baseline and the overhang of the actual ink determine alignment.
// E.g. the small EXIT capitals sit alongside the larger digits of a plate.
function line(ctx,ink,pieces,x,y,width){
  let w=0,cap=0
  const layout=pieces.map(([str,series,height,gap=0])=>{
    const {left,width}=letters(str,series),scale=height*.001
    const start=w+gap-left*scale
    w+=gap+width*scale
    cap=Math.max(cap,height)
    return {str,series,scale,start}
  })
  if(w<=0)return
  const fit=Math.min(1,width/w)
  ctx.save()
  ctx.fillStyle=ink
  ctx.translate(x-w*fit*.5,y+(cap*.5)*fit)
  ctx.scale(fit,fit)
  for(const {str,series,scale,start} of layout){
    ctx.save()
    ctx.translate(start,0)
    ctx.scale(scale,-scale)
    letters(str,series,ctx)
    ctx.restore()
  }
  ctx.restore()
  return fit
}
export function roadType(ctx,ink,s,x,y,height,maxWidth,series='EM'){
  return line(ctx,ink,[[String(s),series,height]],x,y,maxWidth)
}
export function bearingType(ctx,ink,s,x,y,height,width){
  return line(ctx,ink,[[s[0],'E',height],[s.slice(1),'E',height*.8,height*.153]],x,y,width)
}
export function exitNumber(ctx,ink,s,x,y,height,width){
  const number=s.replace(/^EXIT\s+/,'')
  return line(ctx,ink,[['EXIT','E',height*2/3],[number,'E',height,height*.54]],x,y,width)
}

// Split long names at a word or hyphen, before reducing the common letter
// height. Never condense the curves to force the longest name onto one row.
function wrap(s){
  const words=s.split(/(?<=-)|\s+/)
  let parts=null,best=Infinity
  for(let i=1;i<words.length;i++){
    const join=arr=>arr.join(' ').replace(/- /g,'-')
    const pair=[join(words.slice(0,i)),join(words.slice(i))]
    if(/^(St|Rd|Ave|Dr|Hwy|Ext)$/.test(pair[1]))continue
    const width=Math.max(...pair.map(name=>inscriptionWidth(name)))
    if(width<best){parts=pair;best=width}
  }
  return parts
}
export function destinationLines(rows,width,height,available){
  const lines=rows.slice()
  const limit=Math.min(4,Math.max(rows.length,Math.floor(available/(height*1.58))))
  while(lines.length<limit){
    const widest=lines.map(name=>inscriptionWidth(name)*height)
    const max=Math.max(...widest)
    if(max<=width*1.12)break
    const index=widest.indexOf(max)
    const pair=wrap(lines[index])
    if(!pair)break
    lines.splice(index,1,...pair)
  }
  const scale=Math.min(height,available/(1.58*lines.length),width/Math.max(...lines.map(name=>inscriptionWidth(name))))
  return {lines,cap:scale}
}
