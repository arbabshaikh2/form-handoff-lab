#!/usr/bin/env node
"use strict";
const fs=require("node:fs");
const {audit,markdown}=require("./engine");
const {fixture}=require("./fixtures");
try{
 const args=process.argv.slice(2);
 if(args.includes("--help")){console.log("Usage: node cli.js evidence.json [--markdown] | --fixture broken|healthy|missing");process.exit(0);}
 let input;
 if(args[0]==="--fixture"){if(!["broken","healthy","missing"].includes(args[1]))throw Error("Unknown fixture");input=fixture(args[1]);}
 else {if(!args[0])throw Error("Provide an evidence file or --fixture. See --help.");const stat=fs.statSync(args[0]);if(stat.size>500000)throw Error("Input exceeds 500 KB.");input=JSON.parse(fs.readFileSync(args[0],"utf8"));}
 const result=audit(input.contract,input.payloads);
 console.log(args.includes("--markdown")?markdown(result):JSON.stringify(result,null,2));
 process.exitCode=result.outcome==="PASS"?0:result.outcome==="FAIL"?1:2;
}catch(e){console.error("Input error:",e.message);process.exitCode=3;}
