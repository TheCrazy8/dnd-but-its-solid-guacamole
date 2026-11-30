'use strict';
const el=id=>document.getElementById(id);let captured=null, generation=0;
function decodeCharacter(text){
  try{const response=JSON.parse(text),data=response?.data??response;if(response?.success===false||typeof data?.name!=='string'||!Number.isSafeInteger(Number(data.id))||!Array.isArray(data.classes)||!data.classes.length||!Array.isArray(data.stats)||data.stats.length!==6)return null;return {response,data};}catch{return null}
}
function allowed(url){try{const u=new URL(url);return u.protocol==='https:'&&(u.hostname==='dndbeyond.com'||u.hostname.endsWith('.dndbeyond.com'));}catch{return false}}
function inspect(req){
  if(!allowed(req?.request?.url)||req?.response?.status<200||req?.response?.status>=300)return;
  const mime=req.response?.content?.mimeType||'';
  if(mime&&!/json|text\/plain|octet-stream/i.test(mime))return;
  const epoch=generation;
  req.getContent((body,encoding)=>{
    if(epoch!==generation||!body)return;
    try{if(encoding==='base64')body=new TextDecoder().decode(Uint8Array.from(atob(body),c=>c.charCodeAt(0)));}catch{return}
    const result=decodeCharacter(body);if(!result)return;
    captured=result;el('status').textContent='Complete character response captured.';el('details').textContent=result.data.name+' · ID '+result.data.id+' · Level '+result.data.classes.reduce((n,c)=>n+(Number(c.level)||0),0);el('save').disabled=el('copy').disabled=false;el('manual').hidden=true;el('manual').value='';
  });
}
function scan(){chrome.devtools.network.getHAR(log=>{for(const entry of log.entries||[])inspect(entry)})}
chrome.devtools.network.onRequestFinished.addListener(inspect);
chrome.devtools.network.onNavigated.addListener(()=>clear());
function clear(){generation++;captured=null;el('status').textContent='Waiting for a character response…';el('details').textContent='';el('save').disabled=el('copy').disabled=true;el('manual').hidden=true;el('manual').value='';}
el('scan').onclick=scan;el('clear').onclick=clear;
el('save').onclick=()=>{if(!captured)return;const url=URL.createObjectURL(new Blob([JSON.stringify(captured.response)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ddb-'+captured.data.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
el('copy').onclick=async()=>{if(!captured)return;const text=JSON.stringify(captured.response);try{await navigator.clipboard.writeText(text);el('status').textContent='Copied character JSON. Paste it into Thereos.';}catch{const t=el('manual');t.hidden=false;t.value=text;t.focus();t.select();el('status').textContent='Press Ctrl+C to copy the selected JSON, or use Download.';}};
scan();
