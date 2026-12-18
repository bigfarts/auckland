// Decimetre paths in shipped AKL2 pages predate the distinction between
// tenant outlines and outdoor barriers. Match only unchanged, unheighted,
// closed records. A new survey or an edited wall passes through verbatim.
import {formerWalls} from './architecture-retail-walls.js'

function key(name,path){
  let h=2166136261
  for(const n of path)h=Math.imul(h^n,16777619)
  for(const c of name)h=Math.imul(h^c.codePointAt(0),16777619)
  return h>>>0
}

export function outdoorWalls(i,j,lines){
  const page=formerWalls[i+'_'+j]
  if(!page)return lines
  const indoor=new Set(page)
  return lines.filter(([kind,h,name,p])=>kind!==5||h!==0||p.length<8||
    p[0]!==p.at(-2)||p[1]!==p.at(-1)||!indoor.has(key(name,p)))
}
