// Draw only the exposed faces of long projecting sills and ribs. There are
// thousands of these across a group of city blocks.
export function ledge(b,l,r,y,h,d,colour){
  const a=y-h*.5,c=y+h*.5
  b.face('paint',colour,[l,a,d],[r,a,d],[r,c,d],[l,c,d],null,[.66,.66,.994,.994])
  b.face('paint',colour,[l,a,0],[r,a,0],[r,a,d],[l,a,d],null,[.55,.55,.927,.927])
  b.face('paint',colour,[l,c,d],[r,c,d],[r,c,0],[l,c,0])
}
export function rib(b,x,a,c,w,d,colour){
  const l=x-w*.5,r=x+w*.5
  b.face('paint',colour,[l,a,d],[r,a,d],[r,c,d],[l,c,d],null,[.72,.72,.963,.963])
  b.face('paint',colour,[l,a,0],[l,a,d],[l,c,d],[l,c,0],null,[.48,.816,.91,.54])
  b.face('paint',colour,[r,a,d],[r,a,0],[r,c,0],[r,c,d],null,[.816,.48,.54,.91])
}
