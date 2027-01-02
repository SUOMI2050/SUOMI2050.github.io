/* Animation is confined to the shared opening panel, never the whole page. */
(() => {
  const panel=document.getElementById('hanke-aloitus'),backdrop=document.getElementById('homeIntro');
  if(!panel||!backdrop)return;
  const stage=panel.querySelector('.intro-stage'),map=panel.querySelector('.hi-map');
  // The map is part of the finished panel too, so it is drawn even when the animation is skipped.
  const layer=panel.querySelector('.hi-mk'),lit={MK08:'#c47a52',MK10:'#4f9a78',MK17:'#9a7fc2'};
  if(layer?.appendChild)document.querySelectorAll?.('#fin path.mk').forEach((src,i)=>{
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',src.getAttribute('d'));path.setAttribute('pathLength','1');path.style.setProperty('--i',i);
    if(lit[src.dataset.k]){path.classList.add('lit');path.style.setProperty('--c',lit[src.dataset.k])}layer.appendChild(path);
  });
  if(layer?.childElementCount)map?.classList?.add('is-built');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches||location.hash&&location.hash!=='#alueet'||new URLSearchParams(location.search).has('no-intro'))return;
  let observer,timer,ended=false,started=false,frame=0;
  function finish(){
    if(ended)return;ended=true;observer?.disconnect();clearTimeout(timer);cancelAnimationFrame(frame);
    backdrop.hidden=true;backdrop.classList.remove('is-playing');stage?.classList?.remove('is-playing');
    document.removeEventListener('projectchange',finish);window.removeEventListener('pagehide',finish);motion.removeEventListener?.('change',finish);
  }
  function play(){
    if(ended||started||panel.hidden)return;
    started=true;
    observer?.disconnect();backdrop.hidden=false;backdrop.classList.add('is-playing');stage?.classList?.add('is-playing');
    const year=document.getElementById('homeIntroYear'),start=performance.now();
    const ease=t=>1-Math.pow(1-Math.min(Math.max(t,0),1),3);
    function tick(now){if(ended)return;const t=(now-start)/1000;if(year){year.textContent=Math.round(t<2.2?1850+175*ease((t-.3)/1.8):2025+25*ease((t-2.2)/.8));year.classList.toggle('is-future',t>=2.2)}if(t<3.1)frame=requestAnimationFrame(tick)}
    frame=requestAnimationFrame(tick);timer=setTimeout(finish,5600);
  }
  backdrop.querySelector('button').addEventListener('click',finish);
  // The year layer's animation is the last to end; the logo has settled by then.
  backdrop.addEventListener('animationend',e=>{if(e.target===backdrop||e.animationName==='hi-copy')finish()});
  document.addEventListener('projectchange',finish);
  window.addEventListener('pagehide',finish);motion.addEventListener?.('change',finish);
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))play()},{threshold:.2});observer.observe(panel.querySelector('.intro-stage'))}
  else play();
})();
