'use strict';
const fs=require('node:fs'),path=require('node:path');
const from=path.resolve(process.argv[2]||'node_modules/@awesome.me/webawesome/dist-cdn');
const to=path.join(__dirname,'..','web','editorial-kit');
const dependencies=new Set();
function add(file){
 const absolute=path.resolve(from,file),relative=path.relative(from,absolute);
 if(relative.startsWith('..'+path.sep)||path.isAbsolute(relative)||dependencies.has(relative))return;
 if(!fs.existsSync(absolute)||!fs.statSync(absolute).isFile())throw Error('Missing component asset: '+relative);
 dependencies.add(relative);
 const destination=path.join(to,relative);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(absolute,destination);
 if(!/\.(?:js|css)$/.test(absolute))return;
 const text=fs.readFileSync(absolute,'utf8');
 for(const match of text.matchAll(/['"]((?:\.\.\/|\.\/)[^'"\r\n\s]+\.(?:js|css))['"]/g)){
  add(path.join(path.dirname(relative),match[1]));
 }
 if(absolute.endsWith('.css'))for(const match of text.matchAll(/@import\s+(?:url\(\s*)?['"']?([^ '";)]+\.css)['"']?/g)){
  if(!/^(?:[a-z]+:|\/)/i.test(match[1]))add(path.join(path.dirname(relative),match[1]));
 }
}
add('components/button/button.js');
add('styles/themes/default.css');
const packageRoot=path.dirname(from);
for(const name of fs.readdirSync(packageRoot).filter(n=>/^(LICENSE|NOTICE|COPYING)(\.|$)/i.test(n))){
 const fromFile=path.join(packageRoot,name);if(fs.statSync(fromFile).isFile())fs.copyFileSync(fromFile,path.join(to,name));
}
console.log('Copied '+dependencies.size+' pinned Web Awesome assets');
