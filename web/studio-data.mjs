export function csvRows(input){
 const rows=[];let row=[],value='',quoted=false
 input=input.replace(/^\ufeff/,'')
 for(let i=0;i<=input.length;i++){
  const c=input[i]
  if(c==='"'){
   if(quoted&&input[i+1]==='"'){value+='"';i++}else quoted=!quoted
  }else if(!quoted&&(c===','||c==='\n'||c==='\r'||c===undefined)){
   row.push(value);value=''
   if(c!==','){if(row.some(Boolean))rows.push(row);row=[];if(c==='\r'&&input[i+1]==='\n')i++}
  }else value+=c
 }
 if(quoted||rows.length<2)throw Error('Use a CSV header and at least one complete row.')
 const header=rows.shift().map(s=>s.trim())
 if(new Set(header).size!==header.length||header.some(s=>!s)||rows.some(r=>r.length!==header.length))throw Error('Check column names and the number of fields per row.')
 return rows.map(r=>Object.fromEntries(header.map((s,i)=>[s,r[i]])))
}
export function cleanWhite(pixels){
 for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>12&&Math.min(pixels[i],pixels[i+1],pixels[i+2])<246)return false
 return true
}
export function mergeNodes(nodes,row){
 let original=nodes.map(n=>n.textContent).join(''),count=0
 const starts=[];let offset=0
 for(const n of nodes){starts.push(offset);offset+=n.textContent.length}
 for(const m of [...original.matchAll(/\{\{([^{}]+)\}\}/g)].reverse()){
  const key=m[1].trim();if(!Object.hasOwn(row,key))throw Error('Missing CSV column '+key)
  const end=m.index+m[0].length,a=starts.findLastIndex(v=>v<=m.index),b=starts.findLastIndex(v=>v<end)
  const tail=nodes[b].textContent.slice(end-starts[b])
  nodes[a].textContent=nodes[a].textContent.slice(0,m.index-starts[a])+row[key]+tail
  for(let i=a+1;i<=b;i++)nodes[i].textContent=''
  count++
 }
 return count
}
