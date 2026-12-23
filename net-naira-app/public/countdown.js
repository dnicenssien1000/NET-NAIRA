(function(){
 var el=document.getElementById('program-countdown');if(!el)return;
 fetch('/api/countdown',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
 var event=d&&d.event;if(!event)return;
 var end=Date.parse(event.ends_at);if(!Number.isFinite(end)||end<=Date.now())return;
 el.querySelector('.countdown-label').textContent=event.name;
 el.querySelector('[data-status]').textContent=new Date(end).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+' UTC · '+event.action;
 function tick(){var s=Math.max(0,Math.ceil((end-Date.now())/1000));if(!s){el.hidden=true;clearInterval(timer);return}
 var values=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60];
 el.querySelectorAll('[data-unit]').forEach(function(n,i){n.textContent=String(values[i]).padStart(2,'0')});}
 el.hidden=false;var timer=setInterval(tick,1000);tick();
 }).catch(function(){el.hidden=true});
})();
