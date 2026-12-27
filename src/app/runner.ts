import type * as TS from 'typescript';
declare global { interface Window { ts?: typeof TS; TS_LIBS?: Record<string,string> } }
export interface RunResult { logs:string[]; values:unknown[]; error?:string }
export function compile(code:string,typed:boolean):{js?:string;error?:string}{
 if(!typed)return {js:code};
 const ts=window.ts;if(!ts)return {error:'TypeScript compiler not loaded.'};
 const files:Record<string,string>={...window.TS_LIBS,'practice.ts':code,'runtime.d.ts':'declare const console: { log(...args: any[]): void; info(...args: any[]): void; warn(...args: any[]): void; error(...args: any[]): void; };'};
 if(!window.TS_LIBS)return {error:'TypeScript library files have not loaded. Refresh the page.'};
 const options:TS.CompilerOptions={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None,strict:true,noEmitOnError:true,lib:['lib.es2022.d.ts'],skipLibCheck:true};
 const base=(n:string)=>n.replace(/\\/g,'/').split('/').pop()!;
 let js='';const host:TS.CompilerHost={getSourceFile:(n,v)=>files[base(n)]===undefined?undefined:ts.createSourceFile(n,files[base(n)],v,true),getDefaultLibFileName:()=> 'lib.es2022.d.ts',writeFile:(n,data)=>{if(n.endsWith('.js'))js=data},getCurrentDirectory:()=>'',getDirectories:()=>[],fileExists:n=>files[base(n)]!==undefined,readFile:n=>files[base(n)],getCanonicalFileName:n=>n,useCaseSensitiveFileNames:()=>true,getNewLine:()=>'\n'};
 const p=ts.createProgram(['practice.ts','runtime.d.ts'],options,host);const diags=ts.getPreEmitDiagnostics(p);
 if(diags.length)return {error:diags.map(d=>{const pos=d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start):null;return (pos?'Line '+(pos.line+1)+', column '+(pos.character+1)+': ':'')+'TS'+d.code+' — '+ts.flattenDiagnosticMessageText(d.messageText,'\n');}).join('\n')};
 p.emit();return {js};
}
export function runCode(js:string):Promise<RunResult>{
 return new Promise(resolve=>{
  const iframe=document.createElement('iframe');iframe.style.display='none';iframe.setAttribute('sandbox','allow-scripts');
  const token=crypto.randomUUID();const logs:string[]=[],values:unknown[]=[];let timer:number;
  const done=(error?:string)=>{window.clearTimeout(timer);window.removeEventListener('message',receive);iframe.remove();resolve({logs,values,error});};
  const receive=(e:MessageEvent)=>{if(e.source!==iframe.contentWindow||e.data?.token!==token)return;const m=e.data;if(m.kind==='ready'){iframe.contentWindow?.postMessage({token,code:js},'*');return;}if(m.kind==='log'){if(logs.length<500){logs.push(m.text);values.push(...(m.values||[]));}}else if(m.kind==='done')done();else if(m.kind==='error')done(m.text);};
  const worker=`self.onmessage=e=>{const send=(kind,extra={})=>self.postMessage({kind,...extra});const fmt=v=>{if(typeof v==='string')return v;if(v===undefined)return 'undefined';try{return JSON.stringify(v,null,2)??String(v)}catch{return String(v)}};const log=(...args)=>{let vals=[];try{vals=structuredClone(args)}catch{};send('log',{text:args.map(fmt).join(' ').slice(0,30000),values:vals})};try{new Function('console','"use strict";\\n'+e.data)({log,info:log,warn:log,error:log});send('done')}catch(err){send('error',{text:String(err)})}}`;
  const script=`const token=${JSON.stringify(token)},workerSource=${JSON.stringify(worker)};let worker;window.addEventListener('message',e=>{if(e.source!==parent||e.data?.token!==token)return;try{worker=new Worker(URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'})));worker.onmessage=m=>parent.postMessage({...m.data,token},'*');worker.onerror=m=>parent.postMessage({token,kind:'error',text:m.message||'Worker error'},'*');worker.postMessage(e.data.code)}catch(err){parent.postMessage({token,kind:'error',text:String(err)},'*')}});parent.postMessage({token,kind:'ready'},'*');`;
  iframe.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\'; worker-src blob:; connect-src \'none\'"><script>'+script+'<\/script>';
  window.addEventListener('message',receive);timer=window.setTimeout(()=>done('Time limit exceeded (5 seconds).'),5000);document.body.appendChild(iframe);
 });
}
export function equal(a:unknown,b:unknown):boolean{
 if(Object.is(a,b))return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
 return Object.keys(x).length===Object.keys(y).length&&Object.keys(y).every(k=>Object.hasOwn(x,k)&&equal(x[k],y[k]));
}
