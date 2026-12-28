(() => {
  "use strict";
  const root=new URL(".",document.currentScript.src);
  const manifest={"20":[[63,193,487,172,0,14,0,6]],"21":[[63,474,487,172,0,36,0,18]],"33":[[63,122,487,180,0,8,0,4],[63,435,487,179,0,38,0,10]],"35":[[63,97,487,210,0,5,0,1]],"37":[[63,515,487,199,0,37,0,9]],"51":[[63,294,487,167,0,21,0,10]],"52":[[63,65,487,163,0,1,0,1]],"54":[[63,206,487,188,0,18,0,5]],"55":[[63,138,487,180,0,9,0,3]],"58":[[63,239,487,235,0,16,0,3],[63,511,487,142,0,68,0,9]],"59":[[63,106,487,215,0,6,0,1],[63,498,487,223,0,108,0,9]],"63":[[63,366,487,169,0,31,0,12]],"68":[[63,145,487,237,0,9,0,3]],"72":[[63,514,487,162,0,48,0,21]],"78":[[63,284,487,156,0,22,0,9]],"128":[[63,517,487,180,0,31,0,19]],"130":[[63,205,487,130,0,14,0,3]],"131":[[63,295,487,136,0,17,0,7]],"138":[[63,254,487,126,0,15,0,5],[63,580,487,136,0,47,0,9]],"139":[[63,226,487,140,0,11,0,2]],"141":[[63,383,487,140,0,24,0,8],[63,538,487,143,0,24,0,8]],"142":[[63,425,487,123,0,30,0,10],[63,599,487,115,0,57,0,12]],"144":[[63,406,487,147,0,23,0,13],[63,564,487,156,0,23,0,13]],"145":[[63,319,487,156,0,17,0,9],[63,553,487,168,0,48,0,12]],"146":[[63,279,487,127,0,16,0,8],[63,581,487,140,0,51,0,15]],"147":[[63,565,487,156,0,36,0,14]],"159":[[63,519,487,151,0,36,0,17]],"160":[[63,243,487,281,0,19,0,6]],"161":[[63,512,487,212,0,33,0,16]],"163":[[63,494,487,231,0,39,0,10]],"166":[[63,234,487,176,0,17,0,5]],"169":[[63,264,487,190,0,19,0,3]],"172":[[63,70,487,157,0,1,0,1],[63,451,487,174,0,21,0,13]],"179":[[152,145,302,189,0,9,0,3]],"180":[[63,272,487,181,0,19,0,6],[63,565,487,157,0,51,0,11]]};
  let active, observer, session=0, renderer;
  function release(){
    observer?.disconnect();observer=null;session++;
    if(active)active.then(doc=>doc.destroy()).catch(()=>{});
    active=null;
  }
  function getPdf(decode){
    if(!active){
      const load=(async()=>{
        renderer ||= import(new URL("vendor/pdfjs/pdf.min.mjs",root).href);
        const pdf=await renderer;
        pdf.GlobalWorkerOptions.workerSrc=new URL("vendor/pdfjs/pdf.worker.min.mjs",root).href;
        return pdf.getDocument({
          data:new Uint8Array(await decode()),isEvalSupported:false,
          disableFontFace:true,useSystemFonts:false
        }).promise;
      })();
      active=load;
      load.catch(()=>{if(active===load)active=null;});
    }
    return active;
  }
  function mount(d,decode,openPage,english){
    observer?.disconnect();
    const version=++session;
    const figures=new Map();
    function add(parent,tag,txt){
      const el=d.createElement(tag);if(txt)el.textContent=txt;parent.append(el);return el;
    }
    const st=add(d.head,"style");
    st.textContent=".tia-figure,.tia-source{border:1px solid #8885;border-radius:8px;margin:.85rem 0;padding:.55rem}.tia-figure{white-space:normal;text-align:center;min-width:0}.tia-figure img,.tia-source img{display:block;max-width:100%;height:auto;margin:auto;background:#fff}.tia-figure img{cursor:zoom-in}.tia-figure figcaption{font-size:.82rem;margin-top:.3rem}.tia-source summary{cursor:pointer;font-weight:600}.tia-source p{margin:.5rem 0}.tia-source button{margin:.25rem .5rem .1rem 0}.tia-image-dialog{max-width:95vw;border:1px solid #888;border-radius:8px;padding:12px}.tia-image-dialog img{display:block;width:auto;max-width:88vw;height:auto;margin:auto;cursor:default}.tia-image-dialog::backdrop{background:#0008}";
    observer=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(e.isIntersecting){observer?.unobserve(e.target);e.target.dispatchEvent(new Event("tia-visible"));}
    }),{rootMargin:"210px"});
    async function bitmap(n,rect){
      const key=n+":"+String(rect);
      if(figures.has(key))return figures.get(key);
      const prepared=(async()=>{
        const page=await (await getPdf(decode)).getPage(n);
        const base=page.getViewport({scale:1});
        const [x,y,w,h]=rect||[0,0,base.width,base.height];
        const scale=rect?2.3:1.6;
        // PDF fonts are painted as embedded glyph outlines in the top document.
        // The reader frame receives only the resulting pixels, never text or fonts.
        const buffer=document.createElement("canvas");
        buffer.width=Math.ceil(w*scale);buffer.height=Math.ceil(h*scale);
        await page.render({canvas:buffer,viewport:page.getViewport({scale}),transform:[1,0,0,1,-x*scale,-y*scale],background:"white"}).promise;
        const url=buffer.toDataURL("image/png");
        buffer.width=buffer.height=0;
        return {url,w};
      })();
      figures.set(key,prepared);
      prepared.catch(()=>figures.delete(key));
      return prepared;
    }
    function zoom(img,caption){
      const modal=add(d.body,"dialog");modal.className="tia-image-dialog";
      const close=add(modal,"button","关闭 / Close");close.type="button";
      close.onclick=()=>modal.close();modal.addEventListener("close",()=>modal.remove());
      const preview=add(modal,"img");preview.src=img.src;preview.alt=caption;
      if(modal.showModal)modal.showModal();else{modal.open=true;close.onclick=()=>modal.remove();}
    }
    function fill(box,n,rect,label){
      const status=add(box,"span","正在加载原图…");status.setAttribute("role","status");
      const draw=async()=>{
        status.textContent="正在加载原图…";
        try{
          const {url,w}=await bitmap(n,rect);
          if(version!==session||!box.isConnected)return;
          const img=d.createElement("img");img.src=url;img.alt=label;img.style.width=w+"px";
          if(rect){img.tabIndex=0;img.onclick=()=>zoom(img,label);img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();zoom(img,label);}};}
          status.replaceWith(img);
        }catch(e){if(version===session&&box.isConnected){status.textContent="原图未能显示 ";const retry=add(status,"button","重试");retry.type="button";retry.onclick=draw;}}
      };
      return draw;
    }
    const data=d.defaultView?.TIA_CHAPTER;
    const pages=new Map((data?.pages||[]).map(p=>[p.n,p.sections]));
    for(const section of d.querySelectorAll("section.page[id^='page-']")){
      const n=Number(section.id.slice(5));
      if(!Number.isInteger(n)||n<2||n>203)continue;
      const source=pages.get(n);
      const entries=manifest[n]||[];
      for(const [lang,idx,offset] of [["zh",6,7],["en",4,5]]){
        const run=lang==="zh"?d.defaultView?.rich:english;
        if(!run||!source||!entries.length)continue;
        section.querySelectorAll(".pair").forEach((pair,j)=>{
          const col=pair.querySelector("."+lang),text=source[j]?.[lang];
          const marks=entries.map((r,k)=>({r,k})).filter(a=>a.r[idx]===j).sort((a,b)=>a.r[offset]-b.r[offset]);
          if(!col||typeof text!=="string"||!marks.length)return;
          const lines=text.split("\n");col.replaceChildren();let from=0;
          for(const {r,k} of marks){
            const at=Math.min(lines.length,Math.max(from,r[offset]));
            if(at>from)run(col,lines.slice(from,at).join("\n"));
            const box=add(col,"figure");box.className="tia-figure";box.dataset.figure=n+"-"+(k+1);
            const label=lang==="zh"?"原版图 · 第 "+n+" 页":"Original figure · p. "+n;
            const draw=fill(box,n,r.slice(0,4),label);
            add(box,"figcaption",label);
            box.addEventListener("tia-visible",draw,{once:true});observer.observe(box);
            from=at;
          }
          if(from<lines.length)run(col,lines.slice(from).join("\n"));
        });
      }
      const panel=add(section,"details");panel.className="tia-source";
      add(panel,"summary","核对原版整页（含原始图表） / Original page");
      const actions=add(panel,"p");const pdf=add(actions,"button","打开 PDF");pdf.type="button";pdf.onclick=()=>openPage(n);
      const holder=add(panel,"div");
      panel.addEventListener("toggle",()=>{if(panel.open&&!holder.hasChildNodes())fill(holder,n,null,"原版第 "+n+" 页")();});
    }
  }
  window.tiaVisuals={mount,release};
})();
