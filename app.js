"use strict";
const $=id=>document.getElementById(id), fields=["form","webhook","crm","contract"];
let current=null;
function element(tag,cls,txt){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;}
function selectTab(stage){for(const x of fields){const active=x===stage;$("tab-"+x).classList.toggle("active",active);$("tab-"+x).setAttribute("aria-selected",String(active));$("tab-"+x).tabIndex=active?0:-1;$("panel-"+x).hidden=!active;}}
for(const button of document.querySelectorAll(".tab")){
 button.addEventListener("click",()=>selectTab(button.dataset.stage));
 button.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();let i=fields.indexOf(button.dataset.stage);i=e.key==="Home"?0:e.key==="End"?fields.length-1:(i+(e.key==="ArrowRight"?1:-1)+fields.length)%fields.length;selectTab(fields[i]);$("tab-"+fields[i]).focus();});
}
function load(kind){const f=Fixtures.fixture(kind);$("contract").value=JSON.stringify(f.contract,null,2);for(const s of fields.slice(0,3))$(s).value=f.payloads[s]==null?"":JSON.stringify(f.payloads[s],null,2);$("scenario").value=kind;selectTab("form");run();}
function read(){const parsed={};for(const f of fields){const v=$(f).value.trim();if(v.length>100000)throw new Error(f+" exceeds 100 KB");try{parsed[f]=v?JSON.parse(v):null;}catch{selectTab(f);throw new Error("Invalid JSON in "+f+". Check quotes, commas and brackets.");}}return {contract:parsed.contract,payloads:{form:parsed.form,webhook:parsed.webhook,crm:parsed.crm}};}
function invalidate(){if(!current)return;current=null;$("state").textContent="Edited";$("state").className="badge neutral";$("resultBody").replaceChildren(element("p","result-copy","Inputs changed. Run a fresh audit to update your report."));$("trace").replaceChildren(element("p","empty","Run audit to refresh the trace."));$("jsonExport").disabled=true;$("mdExport").disabled=true;}
for(const f of fields)$(f).addEventListener("input",invalidate);
function showError(e){$("error").textContent=e.message;$("error").hidden=false;}
function run(){
 $("error").hidden=true;
 try{const input=read();current=Handoff.audit(input.contract,input.payloads);render(current);}
 catch(e){current=null;$("state").textContent="Invalid input";$("state").className="badge fail";$("resultBody").replaceChildren(element("p","result-copy","Correct the input error before running the audit."));$("trace").replaceChildren(element("p","empty","No valid audit result."));$("jsonExport").disabled=true;$("mdExport").disabled=true;showError(e);}
}
function render(r){
 const stateClass=r.outcome==="PASS"?"pass":r.outcome==="FAIL"?"fail":"unknown";$("state").textContent=r.outcome;$("state").className="badge "+stateClass;
 const body=$("resultBody");body.replaceChildren();
 body.append(element("h2","outcome",r.outcome==="PASS"?"Handoff passed":r.outcome==="FAIL"?"Handoff failed":"Evidence incomplete"));
 body.append(element("p","result-copy",r.outcome==="PASS"?"All applicable fields match the evidence supplied.":r.outcome==="FAIL"?"One or more fields failed validation or changed during delivery.":"At least one stage has not been observed. Do not mark this as verified."));
 const stats=element("div","stats");
 for(const [k,label] of [["pass","Passed"],["fail","Failed"],["unknown","Not verified"],["skip","Not applicable"]]){const d=element("div","stat");d.append(element("b","",String(r.counts[k])),element("span","",label));stats.append(d);}body.append(stats);
 const finding=element("div","finding");
 if(r.firstFailure){const f=r.firstFailure;finding.append(element("strong","",f.field+" · "+f.stage),element("span","",Handoff.message(f.code)+" Check "+f.pointer+"."));}else{finding.append(element("strong","",r.outcome==="PASS"?"Ready for QA handoff":"Evidence needed"),element("span","",r.outcome==="PASS"?"Capture independently verified destination records for production confidence.":"Supply the missing captured stage payload, then rerun."));}body.append(finding);
 $("jsonExport").disabled=false;$("mdExport").disabled=false;renderTable();
}
function renderTable(){
 const trace=$("trace");trace.replaceChildren();if(!current){trace.append(element("p","empty","Run an audit to view the trace."));return;}
 const rows=current.rows.filter(r=>!$("onlyIssues").checked||["fail","unknown"].includes(r.status));
 if(!rows.length){trace.append(element("p","empty","No failed or unverified checks."));return;}
 const t=element("table");const head=element("thead"),hr=element("tr");for(const name of ["Field","Stage","Mapped pointer","Result","Finding"]){const th=element("th","",name);th.scope="col";hr.append(th);}head.append(hr);t.append(head);
 const tbody=element("tbody");for(const r of rows){const tr=element("tr");tr.append(element("td","",r.field),element("td","",r.stage));const path=element("td");path.append(element("code","",r.pointer));tr.append(path);const st=element("td");st.append(element("span","badge "+r.status,r.status.toUpperCase()));tr.append(st,element("td","",Handoff.message(r.code)));tbody.append(tr);}t.append(tbody);trace.append(t);
}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=element("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$("load").addEventListener("click",()=>load($("scenario").value));$("heroDemo").addEventListener("click",()=>{load("broken");$("workbench").scrollIntoView();});$("run").addEventListener("click",run);$("onlyIssues").addEventListener("change",renderTable);
$("jsonExport").addEventListener("click",()=>{if(current)download("handoff-report.json",JSON.stringify(current,null,2),"application/json");});
$("mdExport").addEventListener("click",()=>{if(current)download("handoff-report.md",Handoff.markdown(current),"text/markdown");});
$("downloadInput").addEventListener("click",()=>{try{const data=read();if(!window.confirm("This file includes the raw pasted input values. Save only synthetic or redacted evidence. Continue?"))return;download("handoff-evidence.json",JSON.stringify(data,null,2),"application/json");}catch(e){showError(e);}});
load("broken");
