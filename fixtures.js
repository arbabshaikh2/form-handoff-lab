(function(root,factory){const f=factory();if(typeof module==="object"&&module.exports)module.exports=f;else root.Fixtures=f;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const contract=[
 {label:"Full name",form:"/full_name",webhook:"/contact/name",crm:"/name",type:"string",normalize:"trim",required:true},
 {label:"Email",form:"/email",webhook:"/contact/email",crm:"/email",type:"email",normalize:"email",required:true},
 {label:"Phone",form:"/phone",webhook:"/contact/phone",crm:"/phone",type:"phone",normalize:"phone",required:true},
 {label:"Quoted budget",form:"/budget",webhook:"/lead/budget",crm:"/custom/budget",type:"number",normalize:"number",required:true},
 {label:"Consent",form:"/consent",webhook:"/contact/consent",crm:"/custom/consent",type:"boolean",normalize:"boolean",required:true,mustBeTrue:true},
 {label:"Campaign",form:"/utm_source",webhook:"/lead/source",crm:"/source",type:"string",normalize:"trim",required:false}
 ];
 function fixture(kind){
 const form={full_name:"Jamie Example",email:"JAMIE@example.com",phone:"+1 (202) 555-0142",budget:"2500",consent:true,utm_source:"spring-demo"};
 const webhook={contact:{name:"Jamie Example",email:"jamie@example.com",phone:"+12025550142",consent:true},lead:{budget:2500,source:"spring-demo"}};
 const crm={name:"Jamie Example",email:"jamie@example.com",phone:"12025550142",custom:{budget:2500,consent:true},source:"spring-demo"};
 if(kind==="broken"){delete webhook.contact.phone;crm.custom.budget=250;crm.custom.consent=false;}
 return {contract:JSON.parse(JSON.stringify(contract)),payloads:{form,webhook,crm:kind==="missing"?null:crm}};
 }
 return {fixture};
});
