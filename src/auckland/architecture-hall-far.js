// Correct precomputed apartment walls only when every packed vertex
// belongs to the known old building. Fresh pages require no substitution.
import {hallPages} from './architecture-hall-pages.js'
import {shapeHash} from './architecture-clearance.js'

export function oldHalls(i,j,p,n,size,prior){
  const page=hallPages[i+'_'+j]
  if(!page||n!==page[0]||size!==page[1])return prior
  let rows
  for(let k=2;k<page.length;k++){
    const [first,count,hash,r]=page[k],end=first+count
    if(!count||end>n||shapeHash(p,n,first,count)!==hash)continue
    if(prior?.some(q=>first<q.end&&end>q.first))continue
    rows??=prior?.slice()||[]
    rows.push({first,end,r})
  }
  return rows?rows.sort((a,b)=>a.first-b.first):prior
}
