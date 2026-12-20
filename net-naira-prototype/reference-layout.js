const practiceCard=()=>`<div class="practice-card" role="img" aria-label="NET NAIJA fictional learning card, no cash value">
<div class="card-pattern"></div><div class="card-top"><span class="card-emblem"><svg viewBox="0 0 44 44" fill="none"><path d="M9 35V9l26 26V9" stroke="white" stroke-width="2.8"/><g fill="white"><circle cx="9" cy="9" r="3.8"/><circle cx="9" cy="22" r="3.8"/><circle cx="9" cy="35" r="3.8"/><circle cx="22" cy="22" r="3.8"/><circle cx="35" cy="22" r="3.8"/><circle cx="35" cy="35" r="3.8"/></g><circle cx="35" cy="9" r="3.8" fill="#f5ba00"/></svg></span><span>NET<br>NAIJA</span></div>
<div class="card-bottom"><small>LEARNING CARD</small><strong>Simulation</strong><span>NO CASH VALUE</span></div></div>`;
home=function(){return nav()+`<main class="reference-home">
<section class="reference-hero"><div class="reference-copy"><h1>Financial awareness<br>and beyond.</h1>
<p>Explore fictional financial opportunities, make decisions and learn to recognise the warning signs.</p>
<div class="reference-actions">${btn('Start simulation','register')}</div>
<div class="reference-disclosure">SIMULATION — NO CASH VALUE</div></div>
<div class="hero-card-stage"><div class="stage-glow"></div>${practiceCard()}</div></section>
<section class="reference-feature"><h2>Learn through decisions.</h2><p>Explore a scenario, consider your options and get immediate feedback on the risks.</p>
${btn('Explore scenarios','scenarios')}<div class="feature-stage"><div class="feature-screen"><span class="feature-badge">SCENARIO ROOM</span><h3>The referral promise</h3><p>A fictional group claims that inviting friends unlocks a higher point tier.</p><div class="feature-option">Ask how the points are funded <b>→</b></div><div class="feature-option">Review the warning signs <b>→</b></div></div></div></section>
<section class="reference-scenarios"><h2>Explore financial scenarios.</h2><p>Practise spotting common warning signs in a safe learning environment.</p>
<div class="reference-grid">${scenarios.map((s,i)=>`<article class="reference-tile"><div class="tile-art tile-${i}">${icon(['layers','shield','clock'][i])}</div><h3>${s.title}</h3><p>${s.desc}</p><button class="text-link" data-scenario="${i}">Open scenario →</button></article>`).join('')}</div></section></main>`+footer()};
document.addEventListener('click',e=>{let b=e.target.closest('[data-scenario]');if(b){selected=Number(b.dataset.scenario);go('room')}});
render();
