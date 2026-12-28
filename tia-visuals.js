(() => {
  "use strict";
  const root = new URL(".", document.currentScript.src);
  const moduleUrl = new URL("vendor/pdfjs/pdf.min.mjs", root).href;
  const workerUrl = new URL("vendor/pdfjs/pdf.worker.min.mjs", root).href;
  const crops = {"20":[54,172,298,212],"21":[54,471,298,183],"33":[45,97,306,534],"37":[167,521,315,210],"51":[54,269,297,212],"52":[54,37,297,212],"53":[55,181,297,212],"54":[60,198,292,209],"55":[46,122,305,217],"58":[52,230,514,430],"59":[48,140,355,599],"63":[117,335,310,220],"67":[54,463,297,212],"68":[49,130,477,275],"72":[40,507,487,195],"78":[163,331,303,138],"128":[132,515,365,209],"130":[237,190,229,166],"131":[36,274,491,186],"136":[160,197,312,162],"138":[166,225,304,517],"139":[181,200,301,193],"141":[39,368,542,340],"142":[55,397,521,346],"144":[155,405,259,323],"145":[158,297,269,440],"146":[162,566,238,187],"147":[155,540,245,208],"160":[51,212,510,362],"161":[39,479,535,293],"163":[30,457,553,315],"166":[87,202,438,255],"169":[124,231,365,266],"172":[17,29,595,631],"179":[152,145,302,189],"180":[177,555,259,194]};
  let active, reader, observer;
  const release = () => {
    if (observer) observer.disconnect();
    observer = null;
    if (active) active.then(doc => doc.destroy()).catch(() => {});
    active = null;
  };
  const get = decode => {
    if (!active) active = (async () => {
      reader ||= import(moduleUrl);
      const pdfjs = await reader;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      return pdfjs.getDocument({ data: new Uint8Array(await decode()), isEvalSupported: false }).promise;
    })().catch(err => { active = null; throw err; });
    return active;
  };
  function mount(d, decode, openPage) {
    if (observer) observer.disconnect();
    const st = d.createElement("style");
    st.textContent = ".tia-source{border:1px solid #8885;border-radius:8px;margin:1rem 0;padding:.65rem}.tia-source summary{cursor:pointer;font-weight:600}.tia-source p{margin:.5rem 0}.tia-source canvas{display:block;max-width:100%;height:auto;background:#fff;margin:.6rem auto}.tia-source button{margin:.25rem .6rem .1rem 0}";
    d.head.append(st);
    observer = new IntersectionObserver(items => items.forEach(i => {
      if (i.isIntersecting) { observer?.unobserve(i.target); i.target.dispatchEvent(new Event("tia-near")); }
    }), { rootMargin:"240px" });
    const add = (parent, tag, txt) => { const el=d.createElement(tag); if(txt)el.textContent=txt; parent.append(el); return el; };
    for(const section of d.querySelectorAll("section.page[id^='page-']")){
      const n = Number(section.id.slice(5));
      if(!Number.isInteger(n) || n<2 || n>203)continue;
      const box=add(section,"details");box.className="tia-source";
      if(n===179) section.querySelector("h2")?.after(box);
      add(box,"summary",crops[n]?"原版图示 / Source figures":"原版图表与页面 / Source page");
      const controls=add(box,"p"), whole=add(controls,"button","完整原页"), external=add(controls,"button","打开 PDF");
      whole.type=external.type="button";
      const status=add(box,"p");status.setAttribute("role","status");
      const area=add(box,"div");let done=false, revision=0;
      async function draw(full) {
        const rev=++revision;
        done=true; status.textContent="加载原版第 "+n+" 页…";
        try{
          const doc=await get(decode), page=await doc.getPage(n);
          if(rev!==revision||!box.isConnected)return;
          const base=page.getViewport({scale:1});
          const [x,y,w,h]=!full&&crops[n]?crops[n]:[0,0,base.width,base.height];
          const ratio=Math.min(devicePixelRatio||1,2);
          const scale=Math.min(2.4,Math.max(0.55,(box.clientWidth-20)/w)*ratio);
          const viewport=page.getViewport({scale});
          const canvas=d.createElement("canvas");
          canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
          canvas.style.width=Math.floor(canvas.width/ratio)+"px";
          canvas.setAttribute("role","img");
          canvas.setAttribute("aria-label","TIA 原版第 "+n+" 页"+(full||!crops[n]?"":"图示"));
          await page.render({canvas,viewport,transform:[1,0,0,1,-x*scale,-y*scale],background:"white"}).promise;
          if(rev!==revision||!box.isConnected)return;
          area.replaceChildren(canvas);status.textContent="";
        }catch(err){if(rev===revision){done=false;status.textContent="原页未能显示，可重试或点「打开 PDF」。";}}
      }
      whole.onclick=()=>draw(true);
      external.onclick=()=>openPage(n);
      box.addEventListener("toggle",()=>{if(box.open&&!done)draw(false);});
      if(crops[n]){box.addEventListener("tia-near",()=>{box.open=true;},{once:true});observer.observe(box);}
    }
  }
  window.tiaVisuals={mount,release};
})();
