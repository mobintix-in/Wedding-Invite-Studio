import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
const {PDFDocument}=window.PDFLib;

const $=id=>document.getElementById(id);
const el={
  pdfInput:$("pdfInput"),loadSampleBtn:$("loadSampleBtn"),pdfMeta:$("pdfMeta"),prevPage:$("prevPage"),nextPage:$("nextPage"),pageSelect:$("pageSelect"),
  fontSize:$("fontSize"),maxWidth:$("maxWidth"),align:$("align"),textColor:$("textColor"),fontFamily:$("fontFamily"),fontFile:$("fontFile"),prefix:$("prefix"),suffix:$("suffix"),positionInfo:$("positionInfo"),clearPosition:$("clearPosition"),
  guestFile:$("guestFile"),manualNames:$("manualNames"),addNames:$("addNames"),guestCount:$("guestCount"),generatedCount:$("generatedCount"),openedCount:$("openedCount"),
  generateSelected:$("generateSelected"),generateAll:$("generateAll"),sampleCsv:$("sampleCsv"),
  previewHint:$("previewHint"),zoomOut:$("zoomOut"),zoomIn:$("zoomIn"),zoomValue:$("zoomValue"),emptyPreview:$("emptyPreview"),canvasWrap:$("canvasWrap"),pdfCanvas:$("pdfCanvas"),nameOverlay:$("nameOverlay"),
  guestBody:$("guestBody"),searchGuest:$("searchGuest"),clearGuests:$("clearGuests"),toast:$("toast"),defaultMessage:$("defaultMessage"),copyMessage:$("copyMessage")
};

const state={pdfBytes:null,pdfName:"",pdfDoc:null,pageNum:1,pageCount:0,renderScale:1,pdfPageSize:{width:0,height:0},field:null,guests:[],selectedId:null,customFontFamily:null};
let gid=0,timer=null;

function toast(msg){clearTimeout(timer);el.toast.textContent=msg;el.toast.classList.add("show");timer=setTimeout(()=>el.toast.classList.remove("show"),2600)}
function esc(v){return String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;")}
function selectedGuest(){return state.guests.find(g=>g.id===state.selectedId)||null}
function displayName(g){return g?`${el.prefix.value}${g.name}${el.suffix.value}`.trim():"Guest Name"}
function safeName(v){return String(v).normalize("NFKC").replace(/[\\/:*?"<>|]/g,"").replace(/\s+/g,"_").slice(0,100)||"guest"}
function dl(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function updateButtons(){
  const p=!!state.pdfBytes,f=!!state.field,g=state.guests.length>0,s=!!state.selectedId;
  el.pageSelect.disabled=!p;el.prevPage.disabled=!p||state.pageNum<=1;el.nextPage.disabled=!p||state.pageNum>=state.pageCount;el.zoomOut.disabled=!p;el.zoomIn.disabled=!p;el.clearPosition.disabled=!f;
  el.generateSelected.disabled=!(p&&f&&g&&s);el.generateAll.disabled=!(p&&f&&g);
}
function updateStats(){el.guestCount.textContent=state.guests.length;el.generatedCount.textContent=state.guests.filter(g=>g.status==="Generated").length;el.openedCount.textContent=state.guests.filter(g=>g.status==="Opened").length}
function rgb(hex){const h=hex.replace("#",""),f=h.length===3?h.split("").map(c=>c+c).join(""):h;return{r:parseInt(f.slice(0,2),16),g:parseInt(f.slice(2,4),16),b:parseInt(f.slice(4,6),16)}}

async function loadPdfBytes(bytes,name){
  state.pdfBytes=new Uint8Array(bytes);state.pdfName=name;
  state.pdfDoc=await pdfjsLib.getDocument({data:state.pdfBytes.slice()}).promise;
  state.pageCount=state.pdfDoc.numPages;state.pageNum=1;state.field=null;state.renderScale=1;
  el.pageSelect.innerHTML="";
  for(let i=1;i<=state.pageCount;i++){const o=document.createElement("option");o.value=i;o.textContent=`Page ${i}`;el.pageSelect.appendChild(o)}
  el.pdfMeta.textContent=`${name} • ${state.pageCount} page${state.pageCount>1?"s":""}`;
  el.emptyPreview.classList.add("hidden");el.canvasWrap.classList.remove("hidden");el.previewHint.textContent="Click the exact place where the recipient name should be printed.";
  await renderPage();updateButtons();
}
el.pdfInput.onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{await loadPdfBytes(await f.arrayBuffer(),f.name);toast("PDF loaded. Click the card to place the name.")}catch(err){console.error(err);toast("Could not open that PDF.")}};
el.loadSampleBtn.onclick=async()=>{try{const r=await fetch("/sample-wedding-card.pdf");if(!r.ok)throw new Error();await loadPdfBytes(await r.arrayBuffer(),"sample-wedding-card.pdf");toast("Sample wedding card loaded.")}catch{toast("Sample PDF is not available.")}};

async function renderPage(){
  if(!state.pdfDoc)return;
  const page=await state.pdfDoc.getPage(state.pageNum),base=page.getViewport({scale:1});
  state.pdfPageSize={width:base.width,height:base.height};
  const available=Math.max(280,Math.min(window.innerWidth-(window.innerWidth>900?440:40),900));
  const fit=Math.min(1.45,available/base.width),view=page.getViewport({scale:fit*state.renderScale}),dpr=Math.min(devicePixelRatio||1,2),c=el.pdfCanvas,ctx=c.getContext("2d",{alpha:false});
  c.width=Math.floor(view.width*dpr);c.height=Math.floor(view.height*dpr);c.style.width=`${view.width}px`;c.style.height=`${view.height}px`;el.canvasWrap.style.width=`${view.width}px`;el.canvasWrap.style.height=`${view.height}px`;
  await page.render({canvasContext:ctx,viewport:view,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise;updateOverlay();updateButtons();
}
el.pageSelect.onchange=async()=>{state.pageNum=Number(el.pageSelect.value);await renderPage()};
el.prevPage.onclick=async()=>{if(state.pageNum>1){state.pageNum--;el.pageSelect.value=state.pageNum;await renderPage()}};
el.nextPage.onclick=async()=>{if(state.pageNum<state.pageCount){state.pageNum++;el.pageSelect.value=state.pageNum;await renderPage()}};
el.zoomOut.onclick=async()=>{state.renderScale=Math.max(.55,state.renderScale-.1);el.zoomValue.textContent=`${Math.round(state.renderScale*100)}%`;await renderPage()};
el.zoomIn.onclick=async()=>{state.renderScale=Math.min(2.25,state.renderScale+.1);el.zoomValue.textContent=`${Math.round(state.renderScale*100)}%`;await renderPage()};

el.canvasWrap.onclick=e=>{if(!state.pdfDoc)return;const r=el.pdfCanvas.getBoundingClientRect(),x=Math.max(0,Math.min(r.width,e.clientX-r.left)),y=Math.max(0,Math.min(r.height,e.clientY-r.top));state.field={page:state.pageNum,xRatio:x/r.width,yRatio:y/r.height};updateOverlay();updateButtons();toast(`Name position saved on page ${state.pageNum}.`)};
el.clearPosition.onclick=()=>{state.field=null;el.nameOverlay.classList.add("hidden");el.positionInfo.textContent="Name position not selected.";updateButtons()};
function updateOverlay(){
  if(!state.field||state.field.page!==state.pageNum||!state.pdfDoc){el.nameOverlay.classList.add("hidden");if(!state.field)el.positionInfo.textContent="Name position not selected.";return}
  const r=el.pdfCanvas.getBoundingClientRect(),x=state.field.xRatio*r.width,y=state.field.yRatio*r.height,scale=r.width/state.pdfPageSize.width,size=Number(el.fontSize.value||23)*scale,w=Number(el.maxWidth.value||340)*scale;
  el.nameOverlay.textContent=displayName(selectedGuest());el.nameOverlay.style.left=`${x}px`;el.nameOverlay.style.top=`${y}px`;el.nameOverlay.style.fontSize=`${size}px`;el.nameOverlay.style.maxWidth=`${w}px`;el.nameOverlay.style.color=el.textColor.value;el.nameOverlay.style.fontFamily=state.customFontFamily||el.fontFamily.value;el.nameOverlay.style.textAlign=el.align.value;
  el.nameOverlay.style.transform=el.align.value==="center"?"translate(-50%,-50%)":el.align.value==="right"?"translate(-100%,-50%)":"translate(0,-50%)";el.nameOverlay.classList.remove("hidden");
  el.positionInfo.textContent=`Page ${state.field.page} • X ${(state.field.xRatio*100).toFixed(1)}% • Y ${(state.field.yRatio*100).toFixed(1)}%`;
}
[el.fontSize,el.maxWidth,el.align,el.textColor,el.fontFamily,el.prefix,el.suffix].forEach(x=>{x.addEventListener("input",updateOverlay);x.addEventListener("change",updateOverlay)});
el.fontFile.onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const family=`InviteFont_${Date.now()}`,face=new FontFace(family,await f.arrayBuffer());await face.load();document.fonts.add(face);state.customFontFamily=`"${family}"`;updateOverlay();toast(`Font loaded: ${f.name}`)}catch(err){console.error(err);toast("Could not load that font.")}};

function rowsToGuests(rows){
  if(!rows.length)return[];
  const norm=h=>String(h??"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const head=rows[0].map(norm),ni=head.findIndex(h=>["name","guest","guestname","recipient","recipientname"].includes(h)),pi=head.findIndex(h=>["phone","mobile","whatsapp","number","phonenumber"].includes(h)),has=ni>=0,data=has?rows.slice(1):rows,n=has?ni:0;
  return data.filter(r=>String(r[n]??"").trim()).map(r=>({id:++gid,name:String(r[n]??"").trim(),phone:has&&pi>=0?String(r[pi]??"").trim():"",status:"Pending"}));
}
function addGuests(gs){if(!gs.length)return toast("No guest names found.");state.guests.push(...gs);if(!state.selectedId)state.selectedId=gs[0].id;renderGuests();updateOverlay();toast(`${gs.length} guest${gs.length===1?"":"s"} added.`)}
el.guestFile.onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{const buf=await f.arrayBuffer(),wb=XLSX.read(buf,{type:"array"}),ws=wb.Sheets[wb.SheetNames[0]],rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:""});addGuests(rowsToGuests(rows))}catch(err){console.error(err);toast("Could not read that guest file.")}finally{e.target.value=""}};
el.addNames.onclick=()=>{
  const gs=el.manualNames.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{
    const parts=line.split(/[,\t|]/).map(x=>x.trim()).filter(Boolean),candidate=parts.at(-1)||"",hasPhone=whatsappPhone(candidate).length>=8;
    return{id:++gid,name:hasPhone?parts.slice(0,-1).join(" "):line,phone:hasPhone?candidate:"",status:"Pending"};
  }).filter(g=>g.name);
  addGuests(gs);el.manualNames.value="";
};
el.searchGuest.oninput=renderGuests;el.clearGuests.onclick=()=>{if(!state.guests.length)return;if(!confirm("Remove all guests?"))return;state.guests=[];state.selectedId=null;renderGuests();updateOverlay()};

function renderGuests(){
  const q=el.searchGuest.value.trim().toLowerCase(),list=state.guests.filter(g=>[g.name,g.phone].some(v=>String(v).toLowerCase().includes(q)));
  if(!list.length)el.guestBody.innerHTML=`<tr><td colspan="5" class="empty-row">${state.guests.length?"No matching guests.":"No guests added yet."}</td></tr>`;
  else el.guestBody.innerHTML=list.map(g=>`<tr data-id="${g.id}" class="${g.id===state.selectedId?"selected":""}">
    <td>${state.guests.indexOf(g)+1}</td><td class="guest-name">${esc(g.name)}</td><td><input class="phone-cell" type="tel" inputmode="tel" autocomplete="off" data-phone-id="${g.id}" value="${esc(g.phone)}" placeholder="Enter phone" aria-label="WhatsApp number for ${esc(g.name)}"></td>
    <td><span class="status ${g.status.toLowerCase()}">${esc(g.status)}</span></td>
    <td><div class="row-actions"><button class="mini" data-a="preview" data-id="${g.id}">Preview</button><button class="mini pdf" data-a="pdf" data-id="${g.id}">PDF</button><button class="mini send" data-a="send" data-id="${g.id}">WhatsApp</button><button class="mini delete" data-a="delete" data-id="${g.id}" aria-label="Delete ${esc(g.name)}">Delete</button></div></td></tr>`).join("");
  updateStats();updateButtons();
}
el.guestBody.oninput=e=>{
  const input=e.target.closest("[data-phone-id]");if(!input)return;
  const g=state.guests.find(item=>item.id===Number(input.dataset.phoneId));if(!g)return;
  g.phone=input.value.trim();
  const length=whatsappPhone(g.phone).length;
  input.classList.toggle("invalid",g.phone.length>0&&(length<8||length>15));
};
el.guestBody.onclick=async e=>{
  if(e.target.closest("[data-phone-id]"))return;
  const b=e.target.closest("[data-a]"),row=e.target.closest("tr[data-id]"),id=Number(b?.dataset.id||row?.dataset.id);if(!id)return;state.selectedId=id;renderGuests();updateOverlay();
  if(!b)return;
  if(b.dataset.a==="delete"){
    const removed=state.guests.find(g=>g.id===id);
    state.guests=state.guests.filter(g=>g.id!==id);
    state.selectedId=state.guests[0]?.id??null;
    renderGuests();updateOverlay();toast(removed?removed.name+" removed.":"Guest removed.");return;
  }
  const g=selectedGuest();
  if(b.dataset.a==="pdf")await generateOne(g,true);
  if(b.dataset.a==="send")await sendGuest(g);
};

async function textPng(text,fontSize,maxWidth){
  const s=4,fam=state.customFontFamily||el.fontFamily.value,probe=document.createElement("canvas"),p=probe.getContext("2d");let fs=Math.max(8,fontSize*s);p.font=`${fs}px ${fam}`;let m=p.measureText(text).width,max=Math.max(30,maxWidth*s);if(m>max){fs=Math.max(24,fs*(max/m));p.font=`${fs}px ${fam}`;m=p.measureText(text).width}
  const px=12,py=10,w=Math.ceil(Math.min(m,max)+px*2),h=Math.ceil(fs*1.5+py*2),c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d"),co=rgb(el.textColor.value);ctx.clearRect(0,0,w,h);ctx.font=`${fs}px ${fam}`;ctx.textBaseline="middle";ctx.fillStyle=`rgb(${co.r},${co.g},${co.b})`;ctx.fillText(text,px,h/2);return{url:c.toDataURL("image/png"),w:w/s,h:h/s}
}
async function buildPdf(g){
  const doc=await PDFDocument.load(state.pdfBytes.slice()),page=doc.getPage(state.field.page-1),{width,height}=page.getSize(),imgInfo=await textPng(displayName(g),Number(el.fontSize.value||23),Number(el.maxWidth.value||340)),png=await doc.embedPng(imgInfo.url),ax=state.field.xRatio*width,ay=state.field.yRatio*height;let x=ax;if(el.align.value==="center")x-=imgInfo.w/2;else if(el.align.value==="right")x-=imgInfo.w;const y=height-ay-imgInfo.h/2;page.drawImage(png,{x,y,width:imgInfo.w,height:imgInfo.h});return await doc.save()
}
async function generateOne(g,download=true){
  if(!g||!state.pdfBytes||!state.field)return;try{const bytes=await buildPdf(g);g.status="Generated";renderGuests();if(download)dl(new Blob([bytes],{type:"application/pdf"}),`${safeName(g.name)}_Wedding_Invitation.pdf`);toast(`Invitation generated for ${g.name}.`);return bytes}catch(err){console.error(err);g.status="Failed";renderGuests();toast("PDF generation failed.")}
}
el.generateSelected.onclick=()=>generateOne(selectedGuest(),true);
el.generateAll.onclick=async()=>{const old=el.generateAll.textContent;el.generateAll.disabled=true;const zip=new JSZip();try{for(let i=0;i<state.guests.length;i++){const g=state.guests[i];el.generateAll.textContent=`Generating ${i+1}/${state.guests.length}…`;const bytes=await buildPdf(g);g.status="Generated";zip.file(`${String(i+1).padStart(3,"0")}_${safeName(g.name)}_Wedding_Invitation.pdf`,bytes);if(i%5===0){renderGuests();await new Promise(r=>setTimeout(r,0))}}el.generateAll.textContent="Creating ZIP…";dl(await zip.generateAsync({type:"blob"}),"Personalized_Wedding_Invitations.zip");renderGuests();toast(`Generated ${state.guests.length} personalized invitations.`)}catch(err){console.error(err);toast("Bulk generation failed.")}finally{el.generateAll.textContent=old;updateButtons()}};
el.sampleCsv.onclick=()=>dl(new Blob(["name,phone\n\"શ્રી અજયભાઈ પટેલ\",\"+919876543210\"\n\"શ્રી મહેશભાઈ શાહ\",\"+919876543211\"\n\"Raj Patel & Family\",\"+919876543212\""],{type:"text/csv;charset=utf-8"}),"guest-list-sample.csv");

function whatsappPhone(value){return String(value??"").replace(/\D/g,"")}
function supportsFileShare(){
  if(typeof navigator.share!=="function")return false;
  const probe=new File([""],"invitation.pdf",{type:"application/pdf"});
  return typeof navigator.canShare!=="function"||navigator.canShare({files:[probe]});
}
function whatsappChatUrl(phone,message){
  return "https://wa.me/"+phone+(message?"?text="+encodeURIComponent(message):"");
}

function copyWhatsAppMessage(){
  const text=el.defaultMessage.value.trim();if(!text)return false;
  const area=document.createElement("textarea");area.value=text;area.setAttribute("readonly","");area.style.position="fixed";area.style.opacity="0";
  document.body.appendChild(area);area.select();
  const copied=document.execCommand("copy");area.remove();return copied;
}
el.copyMessage.onclick=()=>toast(copyWhatsAppMessage()?"WhatsApp message copied.":"Could not copy the message.");
async function sendGuest(g){
  const phone=whatsappPhone(g?.phone);
  if(phone.length<8||phone.length>15){
    const input=el.guestBody.querySelector('[data-phone-id="'+g.id+'"]');
    if(input){input.focus();input.setCustomValidity("Enter 8–15 digits including the country code.");input.reportValidity();setTimeout(()=>input.setCustomValidity(""),0)}
    return toast("Enter the guest's WhatsApp number with country code.");
  }
  if(!state.pdfBytes||!state.field)return toast("Load the PDF and place the name first.");

  const nativeShare=supportsFileShare();
  const chatWindow=nativeShare?null:window.open("about:blank","_blank");
  if(!nativeShare&&!chatWindow)return toast("Allow pop-ups to open WhatsApp.");

  try{
    const bytes=await buildPdf(g),fileName=safeName(g.name)+"_Wedding_Invitation.pdf";
    const file=new File([bytes],fileName,{type:"application/pdf"}),message=el.defaultMessage.value.trim();

    if(nativeShare){
      try{
        const copied=copyWhatsAppMessage();
        await navigator.share({files:[file],title:"Wedding Invitation",text:message});
        g.status="Shared";renderGuests();toast(copied?"Invitation shared. Message copied for WhatsApp.":"Invitation shared for "+g.name+".");return;
      }catch(shareError){
        if(shareError.name==="AbortError")return;
        dl(file,fileName);
        window.location.href=whatsappChatUrl(phone,message);
      }
    }else{
      dl(file,fileName);
      chatWindow.location.replace(whatsappChatUrl(phone,message));
    }

    g.status="Opened";renderGuests();toast("PDF downloaded. Attach it in "+g.name+"'s WhatsApp chat.");
  }catch(err){
    console.error(err);if(chatWindow)chatWindow.close();g.status="Failed";renderGuests();toast("Could not prepare the WhatsApp invitation.");
  }
}

window.addEventListener("resize",()=>{if(state.pdfDoc){clearTimeout(window.__rt);window.__rt=setTimeout(renderPage,180)}});
renderGuests();updateButtons();
