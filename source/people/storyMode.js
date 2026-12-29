export function notify(active){
 if(parent!==window&&(document.querySelector('meta[name="dayu-host"]')?.content==='launcher'||document.documentElement.hasAttribute('data-light-campus')))
  parent.postMessage({type:'dy:story',active},'*')
}
