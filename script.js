
// Keep the page stationary behind native dialogs on desktop and iOS Safari.
// A dialog itself remains scrollable when its content exceeds the viewport.
const siteDialogs=Array.from(document.querySelectorAll('dialog'));
let modalRestore=null;
// Mobile browser chrome can change the visible viewport independently of the
// layout viewport. Bound and center open dialogs within the reported visible
// area, without changing their sticky headers, scroll lock or desktop layout.
const touchModalViewport=window.matchMedia('(pointer: coarse)');
let modalViewportFrame=0;
function syncModalViewport(){
  modalViewportFrame=0;
  if(!touchModalViewport.matches)return;
  const viewport=window.visualViewport;
  const height=viewport?.height, width=viewport?.width;
  for(const d of siteDialogs){
    if(!d.open)continue;
    if(Number.isFinite(height)&&height>0&&Number.isFinite(width)&&width>0){
      d.style.setProperty('--modal-visible-height',`${Math.floor(height)}px`);
      d.style.setProperty('--modal-visible-width',`${Math.floor(width)}px`);
      d.style.setProperty('--modal-center-y',`${viewport.offsetTop+height/2}px`);
      d.style.setProperty('--modal-center-x',`${viewport.offsetLeft+width/2}px`);
    }else{
      for(const name of ['--modal-visible-height','--modal-visible-width','--modal-center-y','--modal-center-x'])d.style.removeProperty(name);
    }
  }
}
function queueModalViewport(){
  if(!siteDialogs.some(d=>d.open)||modalViewportFrame)return;
  modalViewportFrame=requestAnimationFrame(syncModalViewport);
}
window.addEventListener('resize',queueModalViewport,{passive:true});
window.visualViewport?.addEventListener('resize',queueModalViewport,{passive:true});
window.visualViewport?.addEventListener('scroll',queueModalViewport,{passive:true});
function showSiteModal(el){
  if(el.open)return;
  if(!modalRestore){
    const body=document.body;
    const props=['position','top','left','right','width','overflow'];
    const prior=Object.fromEntries(props.map(p=>[p,body.style[p]]));
    modalRestore={scrollY:window.scrollY,focus:document.activeElement,prior};
    body.style.position='fixed';
    body.style.top=`-${modalRestore.scrollY}px`;
    body.style.left='0';
    body.style.right='0';
    body.style.width='100%';
    body.style.overflow='hidden';
  }
  el.showModal();
  syncModalViewport();
  el.querySelector('.modal-top button')?.focus({preventScroll:true});
  queueModalViewport();
}
function releaseSiteModal(){
  // Close events fire asynchronously; don't unlock if another dialog has opened.
  if(!modalRestore||siteDialogs.some(d=>d.open))return;
  const {scrollY,focus,prior}=modalRestore;
  modalRestore=null;
  for(const [p,v] of Object.entries(prior))document.body.style[p]=v;
  const html=document.documentElement;
  const oldScrollBehavior=html.style.scrollBehavior;
  html.style.scrollBehavior='auto';
  window.scrollTo(0,scrollY);
  html.style.scrollBehavior=oldScrollBehavior;
  if(focus?.isConnected&&typeof focus.focus==='function'){
    try{focus.focus({preventScroll:true})}catch(e){focus.focus()}
  }
}
siteDialogs.forEach(d=>d.addEventListener('close',releaseSiteModal));
document.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const d=siteDialogs.find(d=>d.open);
  if(!d)return;
  const nodes=Array.from(d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),audio[controls],[tabindex]:not([tabindex="-1"])'))
    .filter(node=>node.getClientRects().length>0&&!node.hidden);
  if(!nodes.length){e.preventDefault();d.focus();return}
  const first=nodes[0],last=nodes[nodes.length-1],active=document.activeElement;
  if(e.shiftKey&&(active===first||!d.contains(active))){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&(active===last||!d.contains(active))){e.preventDefault();first.focus()}
});

const ALBUM_ORDER=['VID! YO! GAMES!','JOYSTICK JUKEBOX','BUTTON MASHER'];let configuredAlbumOrder=ALBUM_ORDER;const $=s=>document.querySelector(s);
// Explicit scroll handling fixes mobile Safari jumping to the page top when
// following the dynamically generated SONG SELECT links.
$('#album-nav').addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#album-"]');
  if(!link)return;
  const target=document.getElementById(link.getAttribute('href').slice(1));
  if(!target)return;
  e.preventDefault();
  const behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  target.scrollIntoView({behavior,block:'start'});
});
// Preserve the first publication year; update the end year on each page load.
const firstPublicationYear=2026;
const copyrightYear=Math.max(firstPublicationYear,new Date().getFullYear());
$('#year').textContent=copyrightYear===firstPublicationYear?String(firstPublicationYear):`${firstPublicationYear}–${copyrightYear}`;let RELEASE={mode:'weekly',day:'Friday',date:'2027-01-22'};const releaseStatus=$('#release-status');
function applyRelease(){releaseStatus.hidden=false;const mode=RELEASE.mode;if(mode==='weekly')releaseStatus.textContent=`NEW SONG EVERY ${RELEASE.day.toUpperCase()}`;else if(mode==='daily')releaseStatus.textContent='BONUS ROUND! NEW SONG DAILY';else if(mode==='alternate')releaseStatus.textContent='BONUS ROUND! NEW SONG EVERY OTHER DAY';else if(mode==='prelaunch')releaseStatus.textContent='COMING SOON';else releaseStatus.hidden=true}
function launchDate(){const d=new Date(RELEASE.date+'T12:00:00');return Number.isNaN(d.valueOf())?'January 22, 2027':d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}
const siteConfigReady=fetch('site-config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Site configuration unavailable');return r.json()}).then(config=>{RELEASE=config.release||RELEASE;applyRelease();configureRewards(config);const list=$('#stream-list');for(const p of config.platforms||[]){if(!p.enabled||!p.name||!/^https:\/\//i.test(p.url))continue;const a=document.createElement('a');a.textContent=p.name+' ↗';a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';list.append(a)}list.hidden=!list.childElementCount;$('#stream-message').textContent=list.childElementCount?'Find Bit Bop Boss Pop on your favorite streaming services.':'Streaming links coming soon!';}).catch(e=>{console.error(e);applyRelease()});
const streamDialog=$('#stream-dialog');$('#open-stream').addEventListener('click',()=>showSiteModal(streamDialog));$('#close-stream').addEventListener('click',()=>streamDialog.close());streamDialog.addEventListener('click',e=>{if(e.target===streamDialog)streamDialog.close()});const dialog=$('#info-dialog');$('#close-dialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});function openInfo(item){$('#info-kind').textContent='BEHIND THE SONG';$('#dialog-title').textContent=item.title;$('#dialog-art').classList.remove('album-art');$('#dialog-art').style.display='';$('#dialog-art').src=item.preview;$('#dialog-art').alt=item.title+' artwork';const copy=$('#dialog-copy');copy.replaceChildren();if(item.hook){const hook=document.createElement('p');hook.className='song-hook';hook.textContent=item.hook;copy.append(hook)}for(const paragraph of item.info||[]){const p=document.createElement('p');p.textContent=paragraph;copy.append(p)}if(!item.info?.length){const p=document.createElement('p');p.textContent='CLASSIFIED INFORMATION will be added when the final YouTube description is ready.';copy.append(p)}showSiteModal(dialog)}siteConfigReady.then(()=>fetch('albums.json',{cache:'no-store'})).then(r=>r.ok?r.json():ALBUM_ORDER).catch(()=>ALBUM_ORDER).then(order=>{configuredAlbumOrder=order;return fetch('wallpapers.json',{cache:'no-store'})}).then(r=>{if(!r.ok)throw Error('Could not load catalog');return r.json()}).then(items=>{const albums=$('#albums');$('#total').textContent=`${items.length} SONG${items.length===1?'':'S'} UNLOCKED`;const count=items.length;const msg=$('#quest-message');if(!count){$('#prelaunch-message').hidden=false;$('#prelaunch-date').textContent=RELEASE.mode==='prelaunch'?'The adventure begins '+launchDate()+'.':'New songs are on the way.';$('.quest').hidden=true;return}$('#prelaunch-message').hidden=true;$('.quest').hidden=false;$('#quest-title').textContent='QUEST COMPLETE!';if(['weekly','daily','alternate'].includes(RELEASE.mode)){msg.textContent=`You’ve discovered all ${count} currently unlocked songs.`}else{msg.textContent=`All ${count} songs unlocked. You’ve discovered the complete BBBP collection!`}const albumDetails=Array.isArray(configuredAlbumOrder)?configuredAlbumOrder:[];const names=[...new Set([...albumDetails.map(a=>typeof a==='string'?a:a.name),...items.map(x=>x.album)])];let n=0;for(const name of names){const list=items.filter(x=>x.album===name);if(!list.length)continue;n++;const section=document.createElement('section');section.className='album';section.id='album-'+n;section.innerHTML='<div class="album-head"><span class="album-index"></span><h3></h3><span class="album-tag"></span></div><div class="grid"></div>';section.querySelector('.album-index').textContent=String(n).padStart(2,'0')+' /';section.querySelector('h3').textContent=name;section.querySelector('.album-tag').textContent=`${list.length} UNLOCKED`;const detail=albumDetails.find(a=>typeof a==='object'&&a.name===name);if(detail?.description?.trim()||detail?.artwork){const head=section.querySelector('.album-head');const trigger=document.createElement('button');trigger.type='button';trigger.className='album-info-trigger';trigger.setAttribute('aria-label','Read about album '+name);while(head.firstChild)trigger.append(head.firstChild);const icon=document.createElement('span');icon.className='album-info-icon';icon.textContent='ⓘ';trigger.insertBefore(icon,trigger.querySelector('.album-tag'));trigger.addEventListener('click',()=>openAlbumInfo(detail));head.append(trigger)}for(const item of list){const card=document.createElement('article');card.className='card';const art=document.createElement('a');art.className='art';art.href=item.video;art.target='_blank';art.rel='noopener noreferrer';art.title='Watch '+item.title+' on YouTube';art.setAttribute('aria-label','Watch '+item.title+' on YouTube');const img=document.createElement('img');img.src=item.preview;img.alt=item.title+' wallpaper preview';img.loading='lazy';art.append(img);const play=document.createElement('span');play.className='art-play';play.textContent='▶';play.setAttribute('aria-hidden','true');art.append(play);card.append(art);const body=document.createElement('div');body.className='card-body';body.innerHTML='<div class="card-top">✦ SONG UNLOCKED</div><h4></h4><div class="card-actions"></div>';const title=body.querySelector('h4');const titleBtn=document.createElement('button');titleBtn.type='button';titleBtn.className='song-title-trigger';titleBtn.textContent=item.title;titleBtn.addEventListener('click',()=>openInfo(item));title.append(titleBtn);const actions=body.querySelector('.card-actions');const watch=document.createElement('a');watch.className='watch watch-primary';watch.href=item.video;watch.target='_blank';watch.rel='noopener noreferrer';watch.textContent='▶ WATCH VIDEO ↗';actions.append(watch);const download=document.createElement('a');download.className='download download-secondary';if(item.download){download.href=item.download;download.download=item.filename||'';download.textContent='↓ 4K WALLPAPER';actions.append(download)}else{download.className='download download-secondary unavailable';download.textContent='ARTWORK LOCKED';download.setAttribute('aria-disabled','true');actions.append(download)}const more=document.createElement('button');more.type='button';more.className='info-btn';more.textContent='✦ CLASSIFIED INFO';more.addEventListener('click',()=>openInfo(item));body.append(more);card.append(body);section.querySelector('.grid').append(card)}const back=document.createElement('a');back.className='album-back';back.href='#collection';back.textContent='↑ BACK TO SONG SELECT';section.append(back);albums.append(section);const nav=$('#album-nav');const a=document.createElement('a');a.href='#'+section.id;a.textContent=name;nav.append(a)}if(n>1)$('#album-nav').hidden=false}).catch(e=>{$('#total').textContent='CATALOG ERROR';$('#albums').textContent='Could not load the song catalog. Run this site through a local web server or publish it on GitHub Pages.';console.error(e)});
// Album information shares the existing classified-information modal.
function openAlbumInfo(album){$('#info-kind').textContent='BEHIND THE ALBUM';$('#dialog-title').textContent=album.name;const heading=$('.modal-heading');const img=$('#dialog-art');img.classList.add('album-art');img.alt=album.name+' artwork';img.style.display=album.artwork?'':'none';if(album.artwork)img.src=album.artwork;const copy=$('#dialog-copy');copy.replaceChildren();for(const paragraph of (album.description||'').split(/\n\s*\n/)){if(!paragraph.trim())continue;const p=document.createElement('p');p.textContent=paragraph.trim();copy.append(p)}showSiteModal(dialog)}
// Independent audio signatures. Clicking the logo never interrupts a playing song.
const logoJingle=$('#logo-jingle');$('#logo-jingle-button').addEventListener('click',()=>{logoJingle.pause();logoJingle.currentTime=0;logoJingle.play().catch(()=>{})});
const secretDialog=$('#secret-dialog'),secretPlayer=$('#secret-player'),discovery=$('#discovery-jingle'),sprite=$('#alien-sprite');const spritePaths=[1,2,3,4].map(n=>'assets/alien/alien_0'+n+'.png');let danceTimer=null,danceFrame=0;const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');function stopDance(reset=false){if(danceTimer!==null){clearInterval(danceTimer);danceTimer=null}if(reset){danceFrame=0;if(secretPlayer.hasAttribute('src'))sprite.src=spritePaths[0]}}function startDance(){if(reducedMotion.matches||danceTimer!==null)return;danceTimer=setInterval(()=>{danceFrame=(danceFrame+1)%4;sprite.src=spritePaths[danceFrame]},300)}secretPlayer.addEventListener('play',()=>{stopDiscoveryAudio();startDance()});secretPlayer.addEventListener('pause',()=>stopDance());secretPlayer.addEventListener('ended',()=>stopDance(true));reducedMotion.addEventListener?.('change',()=>{if(reducedMotion.matches)stopDance(true);else if(!secretPlayer.paused)startDance()});function closeSecret(){secretPlayer.pause();secretPlayer.currentTime=0;stopDance(true);stopDiscoveryAudio()}// Stop playback synchronously on every intentional dismissal path. Do not rely
// solely on the dialog's asynchronous 'close' event to stop the audio.
function dismissSecret(){closeSecret();if(secretDialog.open)secretDialog.close()}
$('#close-secret').addEventListener('click',dismissSecret);
// Escape generates a 'cancel' event on native dialogs; stop audio before closing.
secretDialog.addEventListener('cancel',()=>closeSecret());
// Also handle any other native/programmatic dialog closure.
secretDialog.addEventListener('close',closeSecret);
// Backdrop clicks are intentionally ignored for the secret music player.

// Shared CRT input system: each completed directional gesture produces one
// visible arrow. The display never reveals secret-code correctness/progress.
// Keyboard arrows work from the page on desktop; pointer swipes are accepted
// ONLY within the no-scroll CRT area, so iPhone scrolling cannot steal inputs.
const codeTerminal=$('#code-terminal'),codeDirection=$('#code-direction'),crtPower=$('#crt-power');
const codeScreenReaderStatus=$('#code-screen-reader-status');
const displayedArrows={up:'↑',down:'↓',left:'←',right:'→'};
// The CRT acknowledges every input immediately. Two identical directions in
// quick succession receive a 50 ms blackout between flashes, without delaying
// either input's recognition by the secret-code engine.
let codeFlashTimer=null,codeBlinkTimer=null;
let lastShownDirection=null;
function flashCodeDirection(direction){
  clearTimeout(codeFlashTimer);
  clearTimeout(codeBlinkTimer);
  const repeatVisible=lastShownDirection===direction&&codeDirection.classList.contains('active');
  lastShownDirection=direction;
  codeScreenReaderStatus.textContent='Input '+direction;
  if(repeatVisible){
    codeDirection.classList.add('blink-off');
    codeBlinkTimer=setTimeout(()=>{
      codeDirection.classList.remove('blink-off');
      codeFlashTimer=setTimeout(()=>codeDirection.classList.remove('active'),750);
    },50);
    return;
  }
  codeDirection.classList.remove('active','blink-off');
  codeDirection.textContent=displayedArrows[direction]||'';
  // Re-establish the start of the transition for different and faded arrows.
  void codeDirection.offsetWidth;
  codeDirection.classList.add('active');
  codeFlashTimer=setTimeout(()=>codeDirection.classList.remove('active'),750);
}

// Powered-off screens cannot accept codes; switching OFF discards any partial
// sequence and pending arrow feedback without closing an already-open modal.
let crtPoweredOn=false,crtBootTimer=null;
function clearCRTFeedback(){
  clearTimeout(codeFlashTimer);
  clearTimeout(codeBlinkTimer);
  codeDirection.classList.remove('active','blink-off');
  codeDirection.textContent='';
  lastShownDirection=null;
}

// Discovery audio: preload/decode independently of user activation, then start
// audio *synchronously* during the gesture that completes the secret code.
// Never queue sound behind AudioContext.resume() or decodeAudioData(): on iOS
// that can produce a jingle seconds late, on top of the secret song itself.
const DISCOVERY_VOLUME=1; // Replacement WAV is already attenuated.
const DiscoveryAudioContext=window.AudioContext||window.webkitAudioContext;
const discoveryFile=discovery.getAttribute('src');
const debugAudioEnabled=new URLSearchParams(window.location.search).has('bbbpAudioDebug');
let debugAudioPanel=null;
function discoveryLog(message){
  const time=(performance.now()/1000).toFixed(1)+'s';
  if(debugAudioEnabled){
    console.info('[BBBP discovery '+time+'] '+message);
    if(!debugAudioPanel){
      debugAudioPanel=document.createElement('div');
      debugAudioPanel.className='bbbp-audio-debug';
      debugAudioPanel.setAttribute('role','log');
      debugAudioPanel.setAttribute('aria-label','Discovery audio test details');
      document.body.append(debugAudioPanel);
    }
    const line=document.createElement('div');
    line.textContent=time+' '+message;
    debugAudioPanel.append(line);
    while(debugAudioPanel.childElementCount>9)debugAudioPanel.firstChild.remove();
  }
}
let discoveryContext=null,discoveryDecodePromise=null,discoveryBuffer=null;
let activeDiscoverySource=null,htmlAudioTimeout=null;
let discoveryFetchPromise=null;
discovery.volume=DISCOVERY_VOLUME;
if(DiscoveryAudioContext){
  discoveryFetchPromise=fetch(discoveryFile,{cache:'force-cache'})
    .then(response=>{if(!response.ok)throw Error('Audio HTTP '+response.status);return response.arrayBuffer()})
    .catch(error=>{discoveryLog('WAV fetch failed: '+error.message);return null});
}
function ensureDiscoveryContext(){
  if(!DiscoveryAudioContext)return null;
  if(!discoveryContext){
    try{
      discoveryContext=new DiscoveryAudioContext();
      discoveryContext.addEventListener('statechange',()=>discoveryLog('Context: '+discoveryContext.state));
      discoveryLog('Created context: '+discoveryContext.state);
    }catch(error){discoveryLog('Context creation failed: '+error.message);return null}
  }
  if(!discoveryDecodePromise){
    discoveryDecodePromise=discoveryFetchPromise.then(bytes=>{
      if(!bytes)throw Error('No discovery WAV bytes');
      // Some WebKit versions detach the provided buffer during decoding.
      return discoveryContext.decodeAudioData(bytes);
    }).then(buffer=>{
      discoveryBuffer=buffer;
      discoveryLog('WAV decoded and ready');
      return buffer;
    }).catch(error=>{
      discoveryLog('WAV decode failed: '+error.message);
      return null;
    });
  }
  return discoveryContext;
}
// Creating and decoding a suspended context is permitted; its playback is
// enabled later by repeated genuine touch/key interactions with the CRT.
ensureDiscoveryContext();
function activateDiscoveryAudio(){
  const ctx=ensureDiscoveryContext();
  if(!ctx||ctx.state==='running')return;
  try{
    const attempt=ctx.resume();
    if(attempt?.catch)attempt.catch(error=>discoveryLog('Resume failed: '+error.message));
  }catch(error){discoveryLog('Resume threw: '+error.message)}
}
// iOS Safari can require the end of a touch, not just pointerdown, to activate
// sound. Repeating these lightweight attempts during code entry is intentional.
document.addEventListener('pointerdown',activateDiscoveryAudio,{capture:true,passive:true});
document.addEventListener('pointerup',activateDiscoveryAudio,{capture:true,passive:true});
document.addEventListener('touchend',activateDiscoveryAudio,{capture:true,passive:true});
document.addEventListener('click',activateDiscoveryAudio,{capture:true,passive:true});
function stopDiscoveryAudio(){
  if(htmlAudioTimeout!==null){clearTimeout(htmlAudioTimeout);htmlAudioTimeout=null}
  if(activeDiscoverySource){
    try{activeDiscoverySource.stop()}catch(error){}
    activeDiscoverySource=null;
  }
  discovery.pause();
  try{discovery.currentTime=0}catch(error){}
}
function playDiscoveryAudio(){
  stopDiscoveryAudio();
  if(!secretPlayer.paused){discoveryLog('Skipped: song is already playing');return}
  // Browsers without Web Audio use HTML audio, but a timed cancellation keeps
  // that fallback from surprising the listener with very late playback.
  if(!DiscoveryAudioContext){
    discoveryLog('HTML fallback requested');
    const attempt=discovery.play();
    htmlAudioTimeout=setTimeout(()=>{
      htmlAudioTimeout=null;
      if(discovery.paused){discovery.pause();discoveryLog('Cancelled delayed HTML fallback')}
    },350);
    if(attempt?.catch)attempt.catch(error=>discoveryLog('HTML playback rejected: '+error.message));
    return;
  }
  const ctx=ensureDiscoveryContext();
  // This resume call is made in the unlock gesture; importantly, we do not
  // await it. If it isn't immediately running, skip instead of playing late.
  if(ctx&&ctx.state!=='running')activateDiscoveryAudio();
  if(!ctx||ctx.state!=='running'||!discoveryBuffer){
    discoveryLog('Skipped (no late playback): context='+ (ctx?.state||'unavailable')+
      ', WAV='+(discoveryBuffer?'ready':'not ready'));
    return;
  }
  try{
    const source=ctx.createBufferSource();
    const gain=ctx.createGain();
    gain.gain.value=DISCOVERY_VOLUME;
    source.buffer=discoveryBuffer;
    source.connect(gain);
    gain.connect(ctx.destination);
    activeDiscoverySource=source;
    source.addEventListener('ended',()=>{
      if(activeDiscoverySource===source)activeDiscoverySource=null;
      source.disconnect();gain.disconnect();
    });
    source.start(0);
    discoveryLog('Started immediately at native quiet-file volume');
  }catch(error){
    discoveryLog('Web Audio start failed: '+error.message);
  }
}

// A genuine tap/click on the single power button primes Web Audio. Starting a
// one-sample SILENT buffer in the same trusted event is an iOS unlock attempt;
// it cannot make an audible sound or produce a delayed discovery jingle.
function primeDiscoveryAudioFromPowerTap(){
  const ctx=ensureDiscoveryContext();
  if(!ctx){discoveryLog('CRT power tap: Web Audio unavailable');return}
  activateDiscoveryAudio();
  try{
    const buffer=ctx.createBuffer(1,1,ctx.sampleRate);
    const source=ctx.createBufferSource();
    const gain=ctx.createGain();
    gain.gain.value=0;
    source.buffer=buffer;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.addEventListener('ended',()=>{source.disconnect();gain.disconnect()},{once:true});
    source.start(0);
    discoveryLog('CRT power tap: silent audio prime, context='+ctx.state);
  }catch(error){discoveryLog('CRT silent prime failed: '+error.message)}
}
function setCRTPower(on){
  crtPoweredOn=on;
  codeTerminal.classList.toggle('is-on',on);
  codeTerminal.classList.toggle('is-off',!on);
  crtPower.setAttribute('aria-pressed',String(on));
  crtPower.setAttribute('aria-label',on?'Turn off mysterious screen':'Turn on mysterious screen');
  crtPower.title=on?'Turn off CRT':'Turn on CRT';
  codeTerminal.setAttribute('aria-label',on?
    'Mysterious CRT screen, on. Press arrow keys or swipe to enter directions':
    'Mysterious CRT screen, switched off');
  clearCRTFeedback();
  recentDirections=[];
  clearTimeout(crtBootTimer);
  codeTerminal.classList.remove('power-boot');
  if(on){
    void codeTerminal.offsetWidth;
    codeTerminal.classList.add('power-boot');
    crtBootTimer=setTimeout(()=>codeTerminal.classList.remove('power-boot'),260);
  }
  codeScreenReaderStatus.textContent=on?'CRT on, awaiting input':'CRT off';
  discoveryLog(on?'CRT powered on':'CRT powered off');
}
// A power-button click is valid only if its pointer began on the button and
// stayed within the 10px tap tolerance; keyboard activation is always valid.
// This allows a swipe to begin ON the icon without accidentally toggling it.
let powerClickEligible=false;
crtPower.addEventListener('click',event=>{
  const keyboardClick=event.detail===0;
  if(!keyboardClick&&!powerClickEligible){event.preventDefault();return}
  powerClickEligible=false;
  event.stopPropagation();
  if(!crtPoweredOn)primeDiscoveryAudioFromPowerTap();
  setCRTPower(!crtPoweredOn);
});


// 5.4.8 — Bonus-art gallery is a second CRT reward, independent of music playback.
// Images and captions are intentionally stored here, so the gallery can be
// revised without changing song/catalog data or the private CMS.
const galleryDialog=$('#gallery-dialog');
let galleryItems=[];
let galleryIndex=0;
const galleryImage=$('#gallery-image'),galleryCaption=$('#gallery-caption'),galleryCounter=$('#gallery-counter');
function displayGalleryImage(index){
  galleryIndex=(index+galleryItems.length)%galleryItems.length;
  const item=galleryItems[galleryIndex];
  galleryImage.src=item.src;
  galleryImage.alt=item.alt;
  galleryCaption.replaceChildren();
  const title=document.createElement('strong');title.textContent=item.title?item.title+(item.caption?' — ':''):'';
  galleryCaption.append(title,document.createTextNode(item.caption));
  galleryCounter.textContent=String(galleryIndex+1).padStart(2,'0')+' / '+String(galleryItems.length).padStart(2,'0');
}
function browseGallery(step){if(galleryDialog.open)displayGalleryImage(galleryIndex+step)}
function openGallery(gallery){
  if(galleryDialog.open||!gallery.images?.length)return;
  galleryItems=gallery.images;$('#gallery-title').textContent=gallery.title;
  displayGalleryImage(0);
  // Load other cards only once the visitor has unlocked the gallery.
  galleryItems.slice(1).forEach(item=>{const preload=new Image();preload.src=item.src});
  showSiteModal(galleryDialog);
}
$('#close-gallery').addEventListener('click',()=>galleryDialog.close());
$('#gallery-prev').addEventListener('click',event=>{event.stopPropagation();browseGallery(-1)});
$('#gallery-next').addEventListener('click',event=>{event.stopPropagation();browseGallery(1)});
$('#gallery-stage').addEventListener('click',event=>{
  if(event.target.closest('button'))return;
  const r=galleryImage.getBoundingClientRect();
  browseGallery(event.clientX<r.left+r.width/2?-1:1);
});
// The gallery owns left/right keys while open; they never enter CRT codes.
document.addEventListener('keydown',event=>{
  if(!galleryDialog.open||event.altKey||event.metaKey||event.ctrlKey)return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();event.stopImmediatePropagation();
    browseGallery(event.key==='ArrowLeft'?-1:1);
  }
},true);
// On iOS, horizontal gestures are ours, while vertical motions can scroll the dialog.
let gallerySwipe=null;
const galleryStage=$('#gallery-stage');
galleryStage.addEventListener('pointerdown',event=>{
  // A new physical gesture must not inherit click-suppression from an old swipe.
  galleryIgnoreNextClick=false;
  if(!event.isPrimary||event.target.closest?.('button'))return;
  gallerySwipe={id:event.pointerId,x:event.clientX,y:event.clientY};
});
galleryStage.addEventListener('pointerup',event=>{
  if(!gallerySwipe||event.pointerId!==gallerySwipe.id)return;
  const dx=event.clientX-gallerySwipe.x,dy=event.clientY-gallerySwipe.y;
  gallerySwipe=null;
  if(Math.abs(dx)>=35&&Math.abs(dx)>Math.abs(dy)*1.15){
    browseGallery(dx<0?1:-1);
    galleryIgnoreNextClick=true;
  }
});
galleryStage.addEventListener('pointercancel',()=>gallerySwipe=null);
let galleryIgnoreNextClick=false;
galleryStage.addEventListener('click',event=>{
  if(galleryIgnoreNextClick){event.preventDefault();event.stopImmediatePropagation();galleryIgnoreNextClick=false}
},true);

// One shared direction recognizer, now supporting song and gallery rewards.
let secretSequences=[],maxCodeLength=0;
function configureRewards(config){
  secretSequences=[];
  if(config.secret?.code?.length){
    secretPlayer.src=config.secret.audio;
    $('#secret-song-name').textContent=config.secret.title;
    sprite.src=spritePaths[0];spritePaths.forEach(src=>{const i=new Image();i.src=src});
    const hint=$('.secret-hint');hint.hidden=false;hint.textContent=config.secret.code.map(d=>({up:'↑',down:'↓',left:'←',right:'→'}[d])).join(' ');hint.setAttribute('aria-label',config.secret.code.join(' '));
    secretSequences.push({pattern:config.secret.code,unlock:unlockSecret});
  }
  for(const gallery of config.galleries||[])if(gallery.code?.length&&gallery.images?.length)secretSequences.push({pattern:gallery.code,unlock:()=>openGallery(gallery)});
  maxCodeLength=Math.max(0,...secretSequences.map(c=>c.pattern.length));recentDirections=[];
}
let recentDirections=[];
function unlockSecret(){
  if(secretDialog.open)return;
  showSiteModal(secretDialog);
}
function inputDirection(direction){
  if(!crtPoweredOn||siteDialogs.some(d=>d.open))return;
  flashCodeDirection(direction);
  if(!maxCodeLength)return;
  recentDirections.push(direction);
  if(recentDirections.length>maxCodeLength)recentDirections.shift();
  for(const code of secretSequences){
    if(recentDirections.length>=code.pattern.length&&
       code.pattern.every((part,index)=>recentDirections[recentDirections.length-code.pattern.length+index]===part)){
      recentDirections=[];
      // One shared celebration sound for every successful CRT code, whether
      // it reveals a song, a gallery, or another future reward. Call during
      // the final trusted key/swipe gesture, BEFORE opening any popup.
      // playDiscoveryAudio() never queues a delayed jingle on iOS.
      playDiscoveryAudio();
      code.unlock();
      break;
    }
  }
}
const arrowMap={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
document.addEventListener('keydown',event=>{
  const direction=arrowMap[event.key];
  if(!direction||!crtPoweredOn||event.altKey||event.ctrlKey||event.metaKey||event.repeat)return;
  const target=event.target;
  if(target?.closest?.('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]'))return;
  activateDiscoveryAudio();
  // Avoid inadvertently scrolling the page while operating the visible CRT.
  const rect=codeTerminal.getBoundingClientRect();
  if(rect.top<window.innerHeight&&rect.bottom>0)event.preventDefault();
  inputDirection(direction);
});

// Pointer events: the CRT is the full swipe surface, INCLUDING the power icon.
// Browser scrolling is disabled only inside the CRT. A power-button tap has
// max travel <= 10px, while a swipe must travel >= 28px; 11–27px is neutral.
// Track max travel, not only the endpoint, to reject drag-out-and-back taps.
const CRT_SWIPE_MIN_PX=28;
const CRT_TAP_MAX_PX=10;
let crtPointer=null;
function getSwipeDirection(dx,dy){
  return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'right':'left'):(dy>=0?'down':'up');
}
codeTerminal.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0)||secretDialog.open)return;
  // A fresh gesture invalidates eligibility carried from a previous tap.
  powerClickEligible=false;
  const fromPower=Boolean(event.target.closest?.('#crt-power'));
  crtPointer={id:event.pointerId,x:event.clientX,y:event.clientY,maxTravel:0,fromPower};
  // Capture non-button swipes so crossing the icon never causes a click there.
  // If the gesture starts on the button, keep its native click target intact.
  if(!fromPower){try{codeTerminal.setPointerCapture(event.pointerId)}catch(e){}}
  if(crtPoweredOn)activateDiscoveryAudio();
});
codeTerminal.addEventListener('pointermove',event=>{
  if(!crtPointer||event.pointerId!==crtPointer.id)return;
  const travel=Math.hypot(event.clientX-crtPointer.x,event.clientY-crtPointer.y);
  crtPointer.maxTravel=Math.max(crtPointer.maxTravel,travel);
});
codeTerminal.addEventListener('pointerup',event=>{
  if(!crtPointer||event.pointerId!==crtPointer.id)return;
  const dx=event.clientX-crtPointer.x,dy=event.clientY-crtPointer.y;
  const travel=Math.hypot(dx,dy);
  const maxTravel=Math.max(crtPointer.maxTravel,travel);
  powerClickEligible=crtPointer.fromPower&&maxTravel<=CRT_TAP_MAX_PX;
  crtPointer=null;
  if(travel<CRT_SWIPE_MIN_PX||!crtPoweredOn)return;
  inputDirection(getSwipeDirection(dx,dy));
});
codeTerminal.addEventListener('pointercancel',()=>{crtPointer=null;powerClickEligible=false});
codeTerminal.addEventListener('lostpointercapture',()=>{crtPointer=null});
// Fallback for old touch browsers without Pointer Events.
if(!window.PointerEvent){
  let oldTouch=null;
  codeTerminal.addEventListener('touchstart',event=>{
    if(event.touches.length!==1){oldTouch=null;return}
    const touch=event.touches[0];
    powerClickEligible=false;
    oldTouch={id:touch.identifier,x:touch.clientX,y:touch.clientY,maxTravel:0,
      fromPower:Boolean(event.target.closest?.('#crt-power'))};
    if(crtPoweredOn)activateDiscoveryAudio();
  },{passive:true});
  codeTerminal.addEventListener('touchmove',event=>{
    event.preventDefault();
    if(!oldTouch)return;
    const touch=Array.from(event.changedTouches).find(t=>t.identifier===oldTouch.id);
    if(touch)oldTouch.maxTravel=Math.max(oldTouch.maxTravel,
      Math.hypot(touch.clientX-oldTouch.x,touch.clientY-oldTouch.y));
  },{passive:false});
  codeTerminal.addEventListener('touchend',event=>{
    if(!oldTouch)return;
    const touch=Array.from(event.changedTouches).find(t=>t.identifier===oldTouch.id);
    if(!touch)return;
    const dx=touch.clientX-oldTouch.x,dy=touch.clientY-oldTouch.y;
    const travel=Math.hypot(dx,dy);
    powerClickEligible=oldTouch.fromPower&&Math.max(oldTouch.maxTravel,travel)<=CRT_TAP_MAX_PX;
    oldTouch=null;
    if(crtPoweredOn&&travel>=CRT_SWIPE_MIN_PX)inputDirection(getSwipeDirection(dx,dy));
  });
  codeTerminal.addEventListener('touchcancel',()=>{oldTouch=null;powerClickEligible=false});
}
