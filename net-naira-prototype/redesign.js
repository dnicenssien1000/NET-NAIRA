const originalHome=home;
const sculpture=()=>`<svg class="sculpture" viewBox="0 0 1000 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<linearGradient id="bg" x2="1" y2="1"><stop stop-color="#d8cdff"/><stop offset=".48" stop-color="#a68af6"/><stop offset="1" stop-color="#6846d8"/></linearGradient>
<linearGradient id="ribbon" x1=".12" y1="0" x2=".8" y2="1"><stop stop-color="#f7f2ff"/><stop offset=".17" stop-color="#c7b3ff"/><stop offset=".36" stop-color="#8262ee"/><stop offset=".53" stop-color="#5230cb"/><stop offset=".68" stop-color="#ad91ff"/><stop offset=".83" stop-color="#e2d5ff"/><stop offset="1" stop-color="#6940df"/></linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fbf7ff"/><stop offset=".45" stop-color="#a58bff"/><stop offset="1" stop-color="#4a2ab7"/></linearGradient>
<filter id="shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="18"/></filter>
</defs><rect width="1000" height="430" fill="url(#bg)"/>
<ellipse cx="510" cy="381" rx="288" ry="28" fill="#39219e" opacity=".28" filter="url(#shadow)"/>
<g transform="translate(500 207) rotate(-20)">
<path d="M-292 34 C-293 -113 -169 -177 -31 -148 C96 -122 178 -21 273 -69 C247 32 139 71 18 12 C-100 -47 -196 -53 -260 93 Z" fill="url(#ribbon)" stroke="url(#edge)" stroke-width="2"/>
<path d="M-260 93 C-192 -39 -95 -47 18 12 C135 73 247 32 273 -69 C285 42 204 140 79 137 C-40 133 -112 39 -205 75 C-231 85 -248 100 -260 116 Z" fill="url(#ribbon)" stroke="url(#edge)" stroke-width="2"/>
<path d="M-260 116 C-249 99 -231 84 -205 75 C-112 39 -40 133 79 137 C204 140 285 42 273 -69 C314 75 208 199 57 190 C-67 183 -135 89 -220 112 C-237 117 -249 123 -260 135 Z" fill="url(#ribbon)" stroke="url(#edge)" stroke-width="2"/>
<path d="M-292 34 C-293 -113 -169 -177 -31 -148 C96 -122 178 -21 273 -69" fill="none" stroke="#f2eaff" stroke-opacity=".8" stroke-width="3"/>
</g></svg>`;
home=function(){return nav()+`<main class="new-home">
<section class="new-hero"><div class="hero-copy"><span class="new-kicker"><i></i> FINANCIAL AWARENESS LAB</span>
<h1>See the opportunity.<br><span>Spot the risk.</span></h1>
<p>Build your financial awareness through interactive, fictional scenarios inspired by the way online money schemes work.</p>
<div class="hero-buttons">${btn('Start simulation <span>↗</span>','register')}${btn('How it works','how','secondary')}</div>
<div class="hero-disclosure">${icon('shield')} Educational simulation · No cash value</div></div>
<div class="art-panel">${sculpture()}<div class="float-card float-one"><div class="float-icon">${icon('shield')}</div><div><small>RISK SIGNAL</small><strong>Referral pressure</strong></div></div>
<div class="float-card float-two"><div class="float-icon">${icon('book')}</div><div><small>LEARNING PATH</small><strong>Scenario practice</strong></div></div>
<div class="art-caption">NET NAIRA / INTERACTIVE LEARNING</div></div></section>
<section class="new-section"><div class="new-section-head"><div><span class="new-kicker"><i></i> EXPLORE THE LAB</span><h2>Learn by making decisions.</h2></div><p>Practice with situations you might encounter online.</p></div>
<div class="new-cards">${scenarios.map((s,i)=>`<article class="new-card"><div class="new-card-art art-${i}"><div class="art-symbol">${icon(['layers','shield','clock'][i])}</div><span>0${i+1}</span></div><div class="new-card-copy"><small>${s.type}</small><h3>${s.title}</h3><p>${s.desc}</p><button class="text-link" data-go="scenarios">Explore scenarios →</button></div></article>`).join('')}</div></section>
<section class="new-bottom"><h2>Explore. Evaluate. Understand.</h2><p>All points and events are fictional. No real money is collected or paid.</p>${btn('Start simulation ↗','register')}</section></main>`+footer()};
render();
