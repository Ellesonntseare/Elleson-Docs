// Alternate workspace shortcuts route through existing app commands.
const shortcuts=document.querySelectorAll('[data-editorial-command]');
for(const shortcut of shortcuts){
 const target=document.getElementById(shortcut.dataset.editorialCommand);
 if(!target){shortcut.hidden=true;continue;}
 const sync=()=>{if(shortcut.dataset.editorialCommand==='welcome-open')return; shortcut.hidden=target.hidden;shortcut.disabled=target.disabled;};
 shortcut.addEventListener('click',()=>{if(!target.disabled)target.click();});
 new MutationObserver(sync).observe(target,{attributes:true,attributeFilter:['hidden','disabled']});
 sync();
}


function organizeFileMenu(){
 const panel=document.querySelector('.mobile-file-sheet > .tool-menu-panel');
 if(!panel||panel.dataset.editorialMenu)return false;
 panel.dataset.editorialMenu='true';
 const group=document.createElement('div');group.className='editorial-file-groups';
 const sections=[['Start working',['new-document','library','convert-files','scan']],['Save and share',['save','save-as','share-as','print','flatten-copy']],['Document',['rename-document']]];
 for(const [label,ids] of sections){
  const section=document.createElement('section');
  const heading=document.createElement('h3');heading.textContent=label;section.append(heading);
  for(const id of ids){const control=document.getElementById(id);if(!control||!panel.contains(control))continue;section.append(control.closest('label')||control);}
  if(section.childElementCount>1)group.append(section);
 }
 if(group.childElementCount)panel.append(group);
 return true;
}
if(!organizeFileMenu()){
 const startup=new MutationObserver(()=>{if(organizeFileMenu())startup.disconnect();});
 startup.observe(document.body,{childList:true,subtree:true});
 addEventListener('pagehide',()=>startup.disconnect(),{once:true});
}

const library=document.getElementById('library-dialog'),list=document.getElementById('library-list');
if(library&&list){
 let saved=null,restoring=false;
 const query=()=>Array.from(new FormData(library.querySelector('form[role="search"]')||document.createElement('form'))).map(([k,v])=>[k,String(v)]);
 const signature=()=>JSON.stringify(query());
 library.addEventListener('close',()=>{saved={query:signature(),top:list.scrollTop};restoring=false;});
 const listChanges=new MutationObserver(()=>{
  if(!restoring||!saved||signature()!==saved.query||!library.open||!list.children.length)return;
  restoring=false;list.scrollTop=saved.top;
 });
 listChanges.observe(list,{childList:true});
 new MutationObserver(()=>{
  if(library.open&&saved&&saved.query===signature()){restoring=true;if(list.children.length)list.scrollTop=saved.top;}
 }).observe(library,{attributes:true,attributeFilter:['open']});
}

// Keep Android Back in the current workspace until the topmost surface closes.
window.ellesonHandleAndroidBack = () => {
 const modal = document.activeElement?.closest('dialog[open]') || [...document.querySelectorAll('dialog:modal')].at(-1);
 if(modal){
  if(typeof modal.requestClose==='function')modal.requestClose();
  else if(modal.dispatchEvent(new Event('cancel',{cancelable:true})))modal.close();
  return true;
 }
 const openMenus=[...document.querySelectorAll('.tool-menu[open]')];
 if(openMenus.length){for(const menu of openMenus)menu.open=false;return true;}
 if(document.body.classList.contains('focus-reading')){document.body.classList.remove('focus-reading');return true;}
 return false;
};
