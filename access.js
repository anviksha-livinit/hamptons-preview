// The clock response is served by Pages, with a fresh URL on every visit.
// Never use a per-browser start time or extend the session on reload.
const curtain = document.getElementById('access');
let deadline, remaining, baseline, timer, wallStart, started=false;
function closePreview(){
  document.documentElement.style.visibility='hidden';
  location.replace('../expired.html');
}
function check(){
  const elapsed=Math.max(performance.now()-baseline, Date.now()-wallStart);
  if(elapsed>=remaining){ closePreview(); return false; }
  clearTimeout(timer);
  timer=setTimeout(check,Math.min(30000,remaining-elapsed));
  return true;
}
async function openPreview(){
  const r=await fetch('./window.json?check='+crypto.randomUUID(),{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(r.status===404||r.status===410)return closePreview();
  if(!r.ok)throw Error('Unable to confirm access');
  const server=Date.parse(r.headers.get('date'));
  const {ends}=await r.json();
  if(!Number.isFinite(server)||!Number.isFinite(ends))throw Error('Invalid access window');
  deadline=ends;
  remaining=deadline-server;
  baseline=performance.now();
  wallStart=Date.now();
  if(!check())return;
  if(!started){
    started=true;
    curtain.remove();
    await import('./rocker.js?v=17');
  }
}
function verify(){
  openPreview().catch(()=>{
    if(started)return closePreview();
    curtain.lastChild.textContent='Unable to check preview access. Please reconnect and reload.';
  });
}
window.addEventListener('pageshow',event=>{if(event.persisted)verify();});
document.addEventListener('visibilitychange',()=>{
  if(started&&!document.hidden&&check())verify();
});
verify();

