(function(){
 const menu=document.querySelector('.menu'),nav=document.querySelector('#navigation'),dialog=document.querySelector('#join-dialog'),form=document.querySelector('#preview-form');
 menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
 nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}});
 document.querySelectorAll('[data-auth],[data-plan]').forEach(a=>a.addEventListener('click',async e=>{
   e.preventDefault();
   let live=false,payments=false;try{const c=await(await fetch('/api/runtime')).json();live=c.live;payments=Boolean(c.payments)}catch{}
   if(a.dataset.plan){if(live&&payments){location.href='/pay/'+encodeURIComponent(a.dataset.plan);return}dialog.querySelector('h2').textContent=a.dataset.plan+' membership';dialog.querySelector('p').textContent='Paid activation is not available in this preview. You can explore the free Starter workspace.'}
   else if(live){location.href=a.dataset.auth==='signup'?'/onboarding':'/auth?mode=login';return}
   else{dialog.querySelector('h2').textContent=a.dataset.auth==='login'?'Open local profile':'Create your profile';dialog.querySelector('p').textContent='This preview saves activity on this device. No online account or payment is created.'}
   dialog.showModal();
 }));
 fetch('/api/runtime').then(r=>r.json()).then(c=>{if(!c.payments)return;const n=document.querySelector('.pricing + .notice');if(n)n.textContent='Standard and Premium are paid securely through Flutterwave. Your plan activates only after the payment is verified.';document.querySelectorAll('details p').forEach(p=>{if(p.textContent.includes('Paid activation is currently unavailable'))p.textContent='Starter is free. Standard is ₦2,500 and Premium is ₦5,000 for learning access, paid securely through Flutterwave. Your plan activates only after the payment is verified.'})}).catch(()=>{});
 dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
 form.addEventListener('submit',e=>{
  e.preventDefault();const name=new FormData(form).get('name').trim();if(!name)return;
  let saved={};try{saved=JSON.parse(localStorage.getItem('net-naira-workspace-v1')||'{}')}catch{}
  if(saved.name!==name||!Array.isArray(saved.responses))saved={name,created:new Date().toISOString(),responses:[],events:[],consent:true,tier:'Starter'};
  localStorage.setItem('net-naira-workspace-v1',JSON.stringify(saved));location.href='/workspace/overview';
 });
})();

fetch('/api/runtime').then(r=>r.json()).then(c=>{if(c.live)document.querySelectorAll('footer a').forEach(a=>{if(['Delete my data','Exit the pilot'].includes(a.textContent.trim()))a.setAttribute('href','/workspace/settings')})}).catch(()=>{});
