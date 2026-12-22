(function(){
 var el=document.getElementById('program-countdown');if(!el)return;
 fetch('/api/countdown',{cache:'no-store'}).then(function(r){if(!r.ok)throw Error();return r.json()}).then(function(data){
 var end=data.ends_at?Date.parse(data.ends_at):null;
 function tick(){
 var s=end===null?data.duration_days*86400:Math.max(0,Math.ceil((end-Date.now())/1000));
 var values=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
 el.querySelectorAll('[data-unit]').forEach(function(n,i){n.textContent=String(values[i]).padStart(2,'0')});
 el.querySelector('[data-status]').textContent=end===null?'Awaiting launch':s===0?'Program ended':'Time remaining';
 }
 el.hidden=false;tick();if(end!==null)setInterval(tick,1000);
 }).catch(function(){el.hidden=true});
})();