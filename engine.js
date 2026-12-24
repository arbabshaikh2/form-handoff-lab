(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.Handoff=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const own=(obj,k)=>obj!==null && typeof obj==="object" && Object.prototype.hasOwnProperty.call(obj,k);
const stages=["form","webhook","crm"], types=["string","email","phone","number","boolean"];
const norms=["exact","trim","email","phone","number","boolean"];
const maxFields=100;
function pointerValid(p){return typeof p==="string"&&p.length>0&&p.length<=256&&p[0]==="/"&&!/~(?![01])/g.test(p);}
function lookup(obj,p){
  if(!pointerValid(p))return {found:false};
  const parts=p.slice(1).split("/").map(s=>s.replace(/~1/g,"/").replace(/~0/g,"~"));
  for(const k of parts){if(!own(obj,k))return {found:false};obj=obj[k];}
  return {found:true,value:obj};
}
function validateContract(c){
 if(!Array.isArray(c)||c.length===0||c.length>maxFields)throw Error("Contract must be an array of 1–100 field definitions.");
 const labels=new Set();
 for(const f of c){
  if(!f||typeof f!=="object"||Array.isArray(f)||typeof f.label!=="string"||!f.label.trim()||f.label.length>100)throw Error("Every field needs a label (1–100 characters).");
  if(labels.has(f.label))throw Error("Duplicate field label: "+f.label);labels.add(f.label);
  for(const s of stages)if(!pointerValid(f[s]))throw Error(f.label+": invalid "+s+" JSON Pointer; use /field or /nested/field.");
  if(!types.includes(f.type))throw Error(f.label+": unsupported type.");
  if(!norms.includes(f.normalize))throw Error(f.label+": unsupported normalization.");
  if(typeof f.required!=="boolean")throw Error(f.label+": required must be true or false.");
  if(f.mustBeTrue!==undefined&&(f.type!=="boolean"||typeof f.mustBeTrue!=="boolean"))throw Error(f.label+": mustBeTrue is only valid for boolean fields.");
  if((f.normalize==="email"&&f.type!=="email")||(f.normalize==="phone"&&f.type!=="phone")||(f.normalize==="number"&&f.type!=="number")||(f.normalize==="boolean"&&f.type!=="boolean")||(f.normalize==="trim"&&!["string","email","phone"].includes(f.type)))throw Error(f.label+": normalization incompatible with field type.");
 }
 return c;
}
function norm(value, f){
  if(value===null||value===undefined)return {ok:false,reason:"NULL_VALUE"};
  let x=value;
  if(f.normalize==="trim"&&typeof x==="string")x=x.trim();
  if(f.normalize==="email"&&typeof x==="string")x=x.trim().toLowerCase();
  if(f.normalize==="phone"&&typeof x==="string"){
   x=x.trim();
   if(!/^\+?[\d ().-]+$/.test(x))return {ok:false,reason:"INVALID_PHONE"};
   x=x.replace(/[^\d]/g,"");
  }
  if(f.normalize==="number"&&typeof x==="string"&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x.trim()))x=Number(x.trim());
  if(f.normalize==="boolean"&&typeof x==="string"){const v=x.trim().toLowerCase();if(v==="true")x=true;else if(v==="false")x=false;}
  let ok=false;
  switch(f.type){
   case "string":ok=typeof x==="string"&&x.trim().length>0;break;
   case "email":ok=typeof x==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);break;
   case "phone":ok=typeof x==="string"&&/^\+?[\d ().-]+$/.test(x)&&x.replace(/\D/g,"").length>=7&&x.replace(/\D/g,"").length<=15;break;
   case "number":ok=typeof x==="number"&&Number.isFinite(x);break;
   case "boolean":ok=typeof x==="boolean";break;
  }
  if(!ok)return {ok:false,reason:"INVALID_"+f.type.toUpperCase()};
  if(f.mustBeTrue&&x!==true)return {ok:false,reason:"CONSENT_NOT_TRUE"};
  return {ok:true,value:x};
}
function dataObject(v){return v!==null&&typeof v==="object"&&!Array.isArray(v);}
function audit(contract,payloads){
 validateContract(contract);
 if(!dataObject(payloads)||!dataObject(payloads.form))throw Error("Form payload must be a JSON object.");
 for(const s of ["webhook","crm"]){if(payloads[s]!=null&&!dataObject(payloads[s]))throw Error(s+" evidence must be a JSON object or null.");}
 const rows=[];
 for(const f of contract){
  const src=lookup(payloads.form,f.form), baseline=src.found?norm(src.value,f):null;
  let sourceStatus=!src.found?(f.required?"fail":"skip"):baseline.ok?"pass":"fail";
  rows.push({field:f.label,stage:"form",pointer:f.form,status:sourceStatus,code:!src.found?(f.required?"MISSING_REQUIRED":"OPTIONAL_ABSENT"):baseline.ok?"SOURCE_VALID":baseline.reason});
  for(const s of ["webhook","crm"]){
   const pointer=f[s];
   if(payloads[s]==null){rows.push({field:f.label,stage:s,pointer,status:"unknown",code:"NO_EVIDENCE"});continue;}
   if(sourceStatus!=="pass"){
    rows.push({field:f.label,stage:s,pointer,status:sourceStatus==="skip"?"skip":"unknown",code:sourceStatus==="skip"?"OPTIONAL_ABSENT_AT_SOURCE":"SOURCE_INVALID"});
    continue;
   }
   const dest=lookup(payloads[s],pointer);
   if(!dest.found){rows.push({field:f.label,stage:s,pointer,status:"fail",code:"FIELD_DROPPED"});continue;}
   const n=norm(dest.value,f);
   if(!n.ok){rows.push({field:f.label,stage:s,pointer,status:"fail",code:n.reason});continue;}
   const same=n.value===baseline.value;
   rows.push({field:f.label,stage:s,pointer,status:same?"pass":"fail",code:same?"MATCH":"VALUE_CHANGED"});
  }
 }
 const counts={pass:0,fail:0,unknown:0,skip:0};
 for(const r of rows)counts[r.status]++;
 const outcome=counts.fail?"FAIL":counts.unknown?"INCOMPLETE":"PASS";
 const firstFailure=rows.find(r=>r.status==="fail")||null;
 return {version:1,outcome,counts,firstFailure,rows,notes:["Compares supplied evidence only; no requests are sent.","A passing report does not independently prove a live CRM write.","Values are intentionally omitted from exported reports."]};
}
const messages={SOURCE_VALID:"Valid source value.",MATCH:"Matches the source after configured normalization.",MISSING_REQUIRED:"Required source field is missing.",OPTIONAL_ABSENT:"Optional field absent at source.",OPTIONAL_ABSENT_AT_SOURCE:"Not applicable because optional source field is absent.",FIELD_DROPPED:"Mapped field missing from this stage.",VALUE_CHANGED:"Value differs from the source.",NO_EVIDENCE:"No captured evidence for this stage.",SOURCE_INVALID:"Cannot compare until source field is valid.",NULL_VALUE:"Value is null.",INVALID_STRING:"Expected a non-empty string.",INVALID_EMAIL:"Invalid email shape.",INVALID_PHONE:"Invalid phone format or digit count.",INVALID_NUMBER:"Expected a finite number.",INVALID_BOOLEAN:"Expected a boolean.",CONSENT_NOT_TRUE:"Expected explicit true consent."};
function message(code){return messages[code]||code;}
function mdEscape(s){return String(s).replace(/[\r\n]+/g," ").replace(/\|/g,"\\|").replace(/[<>]/g,"");}
function markdown(result){
 return "# Form Handoff Lab — "+result.outcome+"\n\n"+Object.entries(result.counts).map(([k,v])=>k+": "+v).join(" · ")+"\n\n| Field | Stage | Pointer | Result | Finding |\n|---|---|---|---|---|\n"+result.rows.map(r=>[r.field,r.stage,r.pointer,r.status.toUpperCase(),message(r.code)].map(mdEscape).join(" | ")).map(r=>"| "+r+" |").join("\n")+"\n\n"+result.notes.map(x=>"- "+x).join("\n")+"\n";
}
return {audit,validateContract,lookup,normalize:norm,message,markdown};
});
