(() => {
  "use strict";
  const root=new URL(".",document.currentScript.src);
  // Original PDF rectangles in points. Each entry is
  // [x,y,w,h,enSection,enLine,zhSection,zhLine, optional enEnd, labelFingerprint].
  // The bounded ranges cover only text extracted inside charts. Never apply
  // them to a changed extract or to the bilingual prose/tables around them.
  const manifest={
    "20":[[70,193,237,177,0,14,0,6,32,4242069608]],
    "21":[[70,470,237,171,0,36,0,18,57,2184635260]],
    "33":[[70,133,236,153,0,8,0,4,25,4255836928],[70,450,236,153,0,38,0,10,55,4101387946]],
    "35":[[88,97,436,210,0,5,0,1,22,31360276]],
    "37":[[179,515,256,199,0,37,0,9,67,3305098106]],
    "51":[[70,294,237,174,0,21,0,10,40,2056193238]],
    "52":[[70,65,237,171,0,1,0,1,20,735387155]],
    "53":[[70,215,237,165,0,14,0,5,33,3166377462]],
    "54":[[70,232,237,161,0,18,0,5,36,1345637245]],
    "55":[[70,158,236,153,0,9,0,3,23,3611165129]],
    "58":[[66,239,454,250,0,16,0,3,63,2486879194],[187,528,236,153,0,68,0,9,85,4212951650]],
    "59":[[68,121,383,216,0,7,0,1,92,4133653657],[68,501,383,221,0,108,0,9,193,96836511]],
    "63":[[140,372,330,157,0,31,0,12,50,3087496530]],
    "67":[[70,496,237,166,0,35,0,30,53,2475737824]],
    "68":[[66,144,471,224,0,9,0,3,62,726473754]],
    "72":[[69,543,474,127,0,50,0,21,78,1120256423]],
    "78":[[187,290,237,152,0,22,0,9,37,1169404828]],
    "128":[[149,514,314,189,0,31,0,19,95,85370971]],
    "130":[[67,215,357,112,0,14,0,3,35,1076326421]],
    "131":[[67,294,451,141,0,17,0,7,107,2924091947]],
    "136":[[183,197,245,161,0,9,0,3,29,4135565923]],
    "138":[[184,250,243,132,0,15,0,5,31,2477970651],[220,577,197,142,0,47,0,9,66,2216167802]],
    "139":[[197,222,242,154,0,11,0,2,28,3196794630]],
    "141":[[80,388,453,144,0,24,0,8,49,3073703676],[81,538,450,143,0,49,0,8,69,1335095443]],
    "142":[[81,422,450,129,0,30,0,10,53,3064759780],[91,598,430,124,0,57,0,12,76,3639903994]],
    "144":[[176,415,259,144,0,23,0,13,43,32364164],[176,564,260,160,0,43,0,13,65,960276659]],
    "145":[[160,316,292,156,0,17,0,9,41,3736292824],[160,568,292,156,0,48,0,12,70,1949138185]],
    "146":[[195,281,224,124,0,16,0,8,37,796003530],[184,581,244,140,0,51,0,15,68,2702607448]],
    "147":[[173,561,266,163,0,36,0,14,53,1742636555]],
    "159":[[80,527,452,156,0,36,0,17,81,4183927791]],
    "160":[[104,253,404,269,0,19,0,6]],
    "161":[[88,520,432,203,0,33,0,16]],
    "163":[[78,494,455,231,0,39,0,10]],
    "166":[[135,241,341,168,0,17,0,5]],
    "169":[[171,267,270,184,0,19,0,3]],
    "172":[[65,66,527,160,0,1,0,1],[305,462,226,151,0,21,0,13]],
    "179":[[159,148,290,181,0,9,0,3,29,1309622024]],
    "180":[[155,276,301,188,0,19,0,6,42,1722549922],[172,559,267,164,0,51,0,11,70,2881681416]],
    "182":[[166,576,276,121,0,44,0,17,57,1996727198]]
  };
  function chartEnd(lines,at,r){
    const end=r[8];
    if(!Number.isInteger(end)||end<=at||end>lines.length||at!==r[5])return at;
    const text=lines.slice(at,end).join("\n").replace(/\s+/g," ").trim();
    let fingerprint=0;
    for(const ch of text)fingerprint=(Math.imul(fingerprint,31)+ch.codePointAt(0))>>>0;
    return fingerprint===r[9]?end:at;
  }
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
    st.textContent=".tia-source{border:1px solid #8885;border-radius:8px;margin:.85rem 0;padding:.55rem}.tia-figure{margin:.75rem auto;white-space:normal;text-align:center;min-width:0;max-width:100%}.tia-figure>span[role=status]{display:grid;place-content:center;aspect-ratio:var(--ratio);font-size:.86em;color:#526375}.tia-figure>span[role=status]:has(button){aspect-ratio:auto}.tia-figure img,.tia-source img{display:block;max-width:100%;height:auto;margin:auto;background:#fff}.tia-figure img{cursor:zoom-in}.tia-figure figcaption{font-size:.78rem;color:#526375;margin-top:.12rem}.tia-source summary{cursor:pointer;font-weight:600}.tia-source p{margin:.5rem 0}.tia-source button{margin:.25rem .5rem .1rem 0}.tia-image-dialog{max-width:95vw;border:1px solid #888;border-radius:8px;padding:12px}.tia-image-dialog img{display:block;width:auto;max-width:88vw;height:auto;margin:auto;cursor:default}.tia-image-dialog::backdrop{background:#0008}";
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
        const scale=rect?Math.min(3.5,1300/w):1.6;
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
          const img=d.createElement("img");img.src=url;img.alt=label;img.style.width=rect?"100%":w+"px";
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
      const cuts=window.tiaEpisodes?.parts(data?.id,n,source)||[];
      for(const [lang,idx,offset] of [["zh",6,7],["en",4,5]]){
        const run=lang==="zh"?d.defaultView?.rich:english;
        if(!run||!source||(!entries.length&&!cuts.length))continue;
        section.querySelectorAll(".pair").forEach((pair,j)=>{
          const col=pair.querySelector("."+lang),text=source[j]?.[lang];
          const marks=entries.map((r,k)=>({r,k})).filter(a=>a.r[idx]===j);
          if(j===0)for(const cut of cuts)marks.push({split:cut[lang==="zh"?1:2]});
          const position=m=>m.split??m.r[offset];
          marks.sort((a,b)=>position(a)-position(b));
          if(!col||typeof text!=="string"||!marks.length)return;
          const lines=text.split("\n");col.replaceChildren();let from=0;
          for(const mark of marks){
            const {r,k,split}=mark;
            const at=Math.min(lines.length,Math.max(from,position(mark)));
            if(at>from)run(col,lines.slice(from,at).join("\n"));
            if(split!=null){const divider=add(col,"span");divider.className="ep-split";divider.hidden=true;from=at;continue;}
            const box=add(col,"figure");box.className="tia-figure";box.dataset.figure=n+"-"+(k+1);
            const label=lang==="zh"?"原版图 · 第 "+n+" 页":"Original figure · p. "+n;
            // Reserve the final space before lazy loading; use the width
            // for the cropped graph, not the full textbook page.
            box.style.width=Math.min(640,Math.round(r[2]*1.55))+"px";
            box.style.setProperty("--ratio",r[2]+" / "+r[3]);
            const end=lang==="en"?chartEnd(lines,at,r):at;
            const draw=fill(box,n,r.slice(0,4),label);
            if(end>at)box.setAttribute("aria-description",lines.slice(at,end).join(" ").replace(/\s+/g," ").trim());
            add(box,"figcaption",label);
            box.addEventListener("tia-visible",draw,{once:true});observer.observe(box);
            from=end;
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
