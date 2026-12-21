(function(){
 var root=document.documentElement;
 try{root.dataset.theme=localStorage.getItem('nn-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}
 function mount(){
  var header=document.querySelector('.header-actions');if(!header)return;
  var button=document.createElement('button');button.type='button';button.className='landing-theme-toggle';
  function render(){var dark=root.dataset.theme==='dark';button.textContent=dark?'☀ Light':'☾ Dark';button.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme')}
  button.addEventListener('click',function(){root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('nn-theme',root.dataset.theme)}catch(e){}render()});
  header.appendChild(button);render();
  window.addEventListener('storage',function(e){if(e.key==='nn-theme'&&e.newValue){root.dataset.theme=e.newValue;render()}});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
