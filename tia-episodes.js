/* Episode guide. Only locations live here; headings come from the unlocked reader. */
(() => {
  "use strict";
  // [page, Chinese line, English line, episode, optional 'extra' (return)
  // or 'check' (review)]. Lines count blank rows and start at zero.
  const index={
    d5:[
      [157,0,0,1],[159,0,0,2],[161,0,0,3],[162,0,0,4],
      [164,10,25,3,"extra"],[165,0,0,5],[168,0,0,6],
      [170,0,0,7],[170,18,53,8],
      [171,0,0,2,"extra"],[173,0,0,5,"extra"],
      [173,4,8,4,"extra"],[173,10,20,2,"extra"],
      [174,0,0,1,"check"],[174,8,14,2,"check"],[174,16,26,3,"check"],
      [174,18,29,4,"check"],[174,26,40,3,"check"],
      [175,0,0,5,"check"],[175,10,19,6,"check"],[175,19,35,7,"check"],[175,24,44,8,"check"],
      [176,0,0,2,"check"],[176,6,15,4,"check"],[176,11,21,2,"check"]
    ],
    d6:[
      [177,0,0,1],[177,21,43,2],[178,13,46,3],[181,5,15,4],
      [182,10,25,5],[184,0,0,6],[189,0,0,7],[190,17,36,8],
      [194,8,19,9],[197,12,29,10],
      [200,0,0,2,"check"],[200,10,16,3,"check"],[200,20,30,4,"check"],
      [200,25,38,5,"check"],[201,0,0,6,"check"],[201,15,23,7,"check"],
      [202,0,0,8,"check"],[202,16,29,9,"check"],[203,0,0,10,"check"]
    ]
  };
  const pad=i=>String(i).padStart(2,"0");
  function parts(id,page,source){
    if(!Object.hasOwn(index,id)||source?.length!==1||!source[0])return [];
    const lines=["zh","en"].map(l=>source[0][l].split("\n"));
    return index[id].filter(a=>a[0]===page&&a[1]&&lines.every((ls,i)=>ls[a[i+1]]?.trim()));
  }
  const el=(root,tag,cls,label)=>{
    const elem=root.ownerDocument.createElement(tag);
    if(cls)elem.className=cls;
    if(label)elem.textContent=label;
    if(tag==="button")elem.type="button";
    root.append(elem);return elem;
  };
  const css=`
    .ep-pin+div.pair{scroll-margin-top:var(--bar)}.ep-tools,.ep-player{display:flex;align-items:center;gap:5px;min-width:0}
    .ep-tools{flex:1 1 390px}.ep-tools select{font:inherit;flex:1 1 auto;min-width:0;width:8em;max-width:100%;text-overflow:ellipsis}
    .ep-tools select,.ep-tools button,.ep-player button,.ep-chip{font-family:inherit;font-size:14px;font-weight:500;line-height:1.35;color:#16496e;background:#fff;border:1px solid #cdd9e3;border-radius:7px;padding:6px 8px;min-height:35px}
    .ep-tools button,.ep-player button,.ep-chip{cursor:pointer;flex:none;white-space:nowrap}
    .ep-tools button:disabled{opacity:.35;cursor:default}.ep-tools .ep-play,.ep-player .ep-toggle{background:#15548b;color:white;border-color:#15548b;min-height:38px}
    .ep-tools .ep-play{min-width:4.6em}.ep-player .ep-toggle{min-width:3.6em}
    .ep-tools button:hover:not(:disabled),.ep-chip:hover{filter:brightness(.94)}
    .ep-player{flex:1 0 100%;width:100%;margin:0}.ep-player[hidden],.ep-player [hidden]{display:none}
    .ep-player audio{flex:1;min-width:0;width:20px;height:36px}.ep-player span{font-size:.85rem;flex:1}
    .ep-pin{scroll-margin-top:var(--bar);display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin:.5rem 0 .35rem;color:#15548b;line-height:1.45}
    .ep-pin>strong{font-size:.94rem;flex:1 1 8em}.ep-pin.ep-more{color:#526375}
    .ep-chip{font-size:.82rem;font-weight:650;color:#134d76;background:#e6f1fa;border:0;min-height:30px;padding:5px 10px}
    .ep-more .ep-chip{color:#496275;background:#e9eff4}.ep-pin.ep-here .ep-chip{color:#fff;background:#15548b}
    .ep-pin .ep-link{font:inherit;font-size:.82rem;cursor:pointer;background:none;border:0;color:#15548b;padding:5px 4px;text-decoration:underline;text-underline-offset:3px}
    .ep-pin .ep-chip.ep-current{background:#15548b;color:#fff;min-height:36px}
    .ep-pin+div.pair{margin-top:4px}.ep-page{font-size:.78rem;color:#4b6479;font-weight:500;white-space:nowrap}
    @media(max-width:700px){header .bar{padding:7px 12px;gap:6px}.ep-tools{flex-basis:100%}.ep-tools select{font-size:16px}.ep-tools button{padding:6px 8px}.ep-pin>strong{font-size:.9rem}}
  `;
  let reader,bridge,pending,legacy;
  const started=new WeakSet();
  function verb(a){
    if(a.ended)return "重播";
    if(!a.paused){started.add(a);return "暂停"}
    return a.currentTime>0||started.has(a)?"继续":"播放";
  }
  const mediaEvents=["play","playing","pause","ended","loadedmetadata","seeked","error","emptied"];
  async function toggle(a,refresh){
    if(!a.paused&&!a.ended){a.pause();refresh();return}
    if(a.ended)a.currentTime=0;
    try{const p=a.play();refresh();await p}catch{/* The native controls remain available. */}
    refresh();
  }
  // The original playlist lives in the unlocked document. Keep its own
  // controls, with a second, fixed button usable after scrolling away.
  function watch(d){
    legacy?.dispose();
    const bar=document.getElementById("bar");
    if(!bar)return;
    let audio,button;
    function clear(){button?.remove();button=null;audio=null}
    function refresh(){
      if(!audio||!button)return;
      button.textContent=verb(audio);
      button.title=button.textContent+"当前音频";
      button.setAttribute("aria-label",button.title);
    }
    function changed(e){
      const a=e.target;
      if(a.tagName!=="AUDIO")return;
      const own=a.closest(".ep-player");
      if(e.type==="play"&&!a.paused){
        if(audio&&audio!==a&&!audio.paused)audio.pause();
        if(own){clear();return}
        const reading=d.querySelector(".ep-player audio");
        if(reading&&!reading.paused)reading.pause();
        audio=a;
        if(!button){
          button=el(bar,"button","ep-audio-toggle");
          button.onclick=()=>{if(audio)toggle(audio,refresh)};
        }
      }
      if(e.type==="emptied")started.delete(a);
      if(a!==audio)return;
      if(e.type==="error"||(!a.getAttribute("src")&&!a.currentSrc&&e.type==="emptied"))clear();
      else refresh();
    }
    for(const event of mediaEvents)d.addEventListener(event,changed,true);
    legacy={dispose(){
      for(const event of mediaEvents)d.removeEventListener(event,changed,true);
      if(audio&&!audio.paused)audio.pause();
      clear();
    }};
  }
  function reset(){
    legacy?.dispose();legacy=null;
    reader?.dispose();reader=null;
    bridge?.remove();bridge=null;
    pending=null;
  }
  function offer(slug,bytes,frameDoc,navigate){
    const match=/^tia-(d[56])-v2-ep(\d\d)$/.exec(slug);
    if(!match||!frameDoc)return;
    const [,id,num]=match,ep=Number(num);
    if(!index[id].some(a=>a[3]===ep&&!a[4]))return;
    const bar=document.getElementById("bar");
    if(!bar)return;
    if(!bridge)bridge=el(bar,"button","ep-open");
    bridge.textContent="读第 "+ep+" 集";
    bridge.title=id.toUpperCase()+" · 打开对应正文";
    bridge.onclick=()=>{
      if(document.getElementById("frame").contentDocument!==frameDoc)return;
      const list=[...frameDoc.querySelectorAll("audio")];
      const audio=list.find(a=>!a.paused)||list.find(a=>a.currentTime>0);
      const transfer={id,ep,bytes,time:audio?.currentTime||0,play:!!audio&&!audio.paused};
      audio?.pause();
      navigate("tia/index.html","chapter="+id,"episode-"+ep);
      pending=transfer;
    };
  }
  function mount(d,data,fetchAudio){
    const id=data?.id;
    if(!Object.hasOwn(index,id)||!d.querySelector("header .bar"))return;
    const win=d.defaultView,header=d.querySelector("header"),bar=header.querySelector(".bar");
    const pages=new Map(data.pages.map(p=>[p.n,p.sections[0]]));
    const main=index[id].filter(a=>!a[4]);
    const titles=main.map(([page,z,,ep])=>{
      const lines=pages.get(page)?.zh?.split("\n")||[];
      if(id==="d5"&&ep===8)return (lines[z]?.match(/ASOP\s*\d+/)?.[0]||"")+" · 实务总结";
      if(ep===1)return id==="d5"?pages.get(158)?.zh?.split("\n")[0]||"导论":"导论与案例";
      return (lines[z]||"").trim().slice(0,28);
    });
    const name=i=>"第 "+i+" 集";
    el(d.head,"style",null,css);
    const row=el(bar,"div","ep-tools"),prev=el(row,"button","","‹"),menu=el(row,"select"),next=el(row,"button","","›"),play=el(row,"button","ep-play","听本集");
    prev.setAttribute("aria-label","上一集正文");next.setAttribute("aria-label","下一集正文");
    menu.setAttribute("aria-label","按播客集数跳到正文");
    for(const [n,,,i] of main)el(menu,"option",null,name(i)+" · "+titles[i-1]+" · p."+n).value=String(i);
    const player=el(bar,"div","ep-player"),back=el(player,"button"),transport=el(player,"button","ep-toggle"),sound=el(player,"audio"),msg=el(player,"span"),close=el(player,"button","","×");
    close.setAttribute("aria-label","关闭播放器");sound.controls=true;sound.preload="metadata";
    player.hidden=true;msg.setAttribute("role","status");
    const anchors=[],starts=new Map(),other=new Map(),chips=[];
    let selected=1,playing=0,serial=0,objectURL=null,queued=0;
    function refresh(){
      const action=playing?(objectURL?verb(sound):"取消"):"";
      const here=playing===selected;
      play.textContent=here?action:"听本集";
      play.setAttribute("aria-label",(here?action:"播放")+name(selected));
      // When the reader has scrolled on, keep control of the previous
      // episode next to its return link. Never change the reading position.
      transport.hidden=!playing||here;
      transport.textContent=action;
      if(playing)transport.setAttribute("aria-label",action+name(playing));
      for(const {i,chip,suffix} of chips){
        const current=i===playing;
        chip.classList.toggle("ep-current",current);
        const label=(current?action+" ":"▷ ")+name(i)+suffix;
        if(chip.textContent!==label)chip.textContent=label;
        chip.title=(current?action:"播放")+name(i)+suffix;
        chip.setAttribute("aria-label",chip.title);
      }
    }
    for(const event of mediaEvents)sound.addEventListener(event,refresh);
    function stop(){
      ++serial;playing=0;player.hidden=true;sound.onloadedmetadata=null;sound.onerror=null;started.delete(sound);
      if(objectURL){sound.pause();sound.removeAttribute("src");sound.load();URL.revokeObjectURL(objectURL);objectURL=null;}
      refresh();
    }
    function highlight(i){
      selected=i;menu.value=String(i);prev.disabled=i<=1;next.disabled=i>=main.length;
      refresh();
    }
    function go(t){
      if(!t)return;
      highlight(+t.dataset.episode);
      t.scrollIntoView({block:"start",behavior:"auto"});
    }
    function start(i){go(starts.get(i))}
    prev.onclick=()=>start(selected-1);next.onclick=()=>start(selected+1);
    menu.onchange=()=>start(+menu.value);
    back.onclick=()=>start(playing);close.onclick=stop;
    transport.onclick=()=>{if(playing)listen(playing)};
    async function listen(i,transfer){
      if(i===playing){
        if(!objectURL){stop();return}
        return toggle(sound,refresh);
      }
      stop();playing=i;const token=serial;
      back.textContent="回第 "+i+" 集";back.title=titles[i-1];sound.hidden=true;msg.hidden=false;msg.textContent="加载中…";player.hidden=false;
      highlight(selected);
      const fail=()=>{if(token!==serial)return;playing=0;sound.hidden=true;msg.hidden=false;msg.textContent="加载失败，请重试";back.hidden=true;highlight(selected)};
      back.hidden=false;
      try{
        const bytes=transfer?.bytes||await fetchAudio("tia-"+id+"-v2-ep"+pad(i));
        if(token!==serial)return;
        objectURL=URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"}));
        sound.onerror=()=>{if(sound.error)fail()};
        if(transfer?.time)sound.onloadedmetadata=()=>{
          sound.onloadedmetadata=null;
          if(token===serial){sound.currentTime=transfer.time;refresh()}
        };
        sound.src=objectURL;sound.setAttribute("aria-label",name(i)+" "+titles[i-1]);sound.hidden=false;msg.hidden=true;
        refresh();
        if(!transfer||transfer.play)await toggle(sound,refresh);
      }catch{fail();}
    }
    play.onclick=()=>listen(selected);
    function addPin(pair,entry){
      const [n,z,e,i,type]=entry;
      const pin=el(pair.parentNode,"div","ep-pin"+(type?" ep-more":""));pair.before(pin);
      pin.dataset.episode=String(i);pin.dataset.part=type||"main";
      pin.id=type?"guide-"+n+"-"+z:"episode-"+i;
      const suffix=type==="extra"?" · 补读":type==="check"?" · 清单":"";
      const chip=el(pin,"button","ep-chip","▷ "+name(i)+suffix);
      chips.push({i,chip,suffix});
      chip.title="播放"+name(i);chip.onclick=()=>listen(i);
      if(!type){
        starts.set(i,pin);el(pin,"strong",null,titles[i-1]);
        if(id==="d5"&&i===8)el(pin,"small","ep-page","延伸讲解");
      }else{
        if(!other.has(i))other.set(i,[]);
        other.get(i).push(pin);el(pin,"button","ep-link","回正文").onclick=()=>start(i);
      }
      anchors.push(pin);
    }
    for(const section of d.querySelectorAll("section.page")){
      const n=Number(section.id.slice(5));
      let pair=section.querySelector(".pair");if(!pair)continue;
      const top=index[id].find(a=>a[0]===n&&!a[1]);
      if(top)addPin(pair,top);
      else if(anchors.length)el(section.querySelector("h2"),"span","ep-page"," · "+name(anchors.at(-1).dataset.episode)+" 续");
      for(const entry of parts(id,n,[pages.get(n)])){
        const cuts=["zh","en"].map(l=>pair.querySelector("."+l+" > .ep-split"));
        if(!cuts.every(Boolean))break;
        const newPair=pair.cloneNode(false);newPair.id=pair.id.split("-ep-")[0]+"-ep-"+entry[1];
        for(const cut of cuts){
          const col=cut.parentNode.cloneNode(false);
          while(cut.nextSibling)col.append(cut.nextSibling);
          cut.remove();newPair.append(col);
        }
        pair.after(newPair);pair=newPair;addPin(pair,entry);
      }
    }
    for(const [i,pins] of other){
      const first=starts.get(i);if(!first)continue;
      for(const pin of pins){
        const p=pin.closest('section').id.slice(5);
        const siblings=pins.filter(other=>other.closest("section")===pin.closest("section")&&other.dataset.part===pin.dataset.part);
        const suffix=siblings.length>1?"·"+(siblings.indexOf(pin)+1):"";
        const button=el(first,"button","ep-link",(pin.dataset.part==="extra"?"补读":"清单")+" "+p+suffix);
        button.onclick=()=>go(pin);
      }
    }
    let active;
    function update(){
      queued=0;
      const y=header.getBoundingClientRect().bottom+28;
      let now=anchors[0];
      for(const pin of anchors){if(pin.getBoundingClientRect().top<=y)now=pin;else break;}
      if(!now)return;
      if(active!==now){active?.classList.remove("ep-here");active=now;active.classList.add("ep-here")}
      if(selected!==+now.dataset.episode)highlight(+now.dataset.episode);
    }
    function schedule(){if(!queued)queued=win.requestAnimationFrame(update)}
    win.addEventListener("scroll",schedule,{passive:true});win.addEventListener("resize",schedule);
    highlight(1);schedule();
    reader={id,start,dispose(){win.removeEventListener("scroll",schedule);win.removeEventListener("resize",schedule);if(queued)win.cancelAnimationFrame(queued);stop()}};
    if(pending?.id===id){const t=pending;pending=null;start(t.ep);listen(t.ep,t);}
  }
  window.tiaEpisodes={parts,mount,offer,watch,reset};
})();
