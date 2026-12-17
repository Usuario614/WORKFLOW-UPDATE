require('./register-engine.cjs');
const fs=require('node:fs');const path=require('node:path');const {auditWorkflow}=require('../src/engine/audit.ts');const {checkLicense}=require('./license-check.cjs');
function collect(dir){const files=[];for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){if(e.isSymbolicLink())throw new Error('Symbolic links are not accepted.');const p=path.join(dir,e.name);if(e.isDirectory())files.push(...collect(p));else if(e.isFile()&&e.name.toLowerCase().endsWith('.json'))files.push(p);if(files.length>1000)throw new Error('Too many input files.');}return files;}
const args=process.argv.slice(2);let input='',summaryOnly=false,commercial=false,license='';
try{
 for(let i=0;i<args.length;i++){if(args[i]==='--summary-only')summaryOnly=true;else if(args[i]==='--commercial')commercial=true;else if(args[i]==='--license'){license=args[++i]||'';}else if(args[i].startsWith('--')||input)throw new Error('Usage: audit-workflow.cjs <file|directory> [--summary-only] [--commercial --license FILE]');else input=args[i];}
 if(!input)throw new Error('Input file or directory required.');
 if((commercial||license)&&!checkLicense(license))throw new Error('A valid, unexpired Team & CI license is required for commercial mode.');
 const stat=fs.lstatSync(input);if(stat.isSymbolicLink())throw new Error('Symbolic links are not accepted.');const directory=stat.isDirectory();const files=directory?collect(input):[input];if(!files.length)throw new Error('No workflow JSON exports found.');
 const results=[];let code=0;
 for(const file of files){if(fs.statSync(file).size>10*1024*1024)throw new Error('Input exceeds 10 MB.');const report=auditWorkflow(JSON.parse(fs.readFileSync(file,'utf8')));const blocked=Boolean(report.summary.openCritical||report.summary.openHigh);if(blocked)code=1;results.push(summaryOnly?{index:results.length+1,score:report.score,openCritical:report.summary.openCritical??report.summary.critical,openHigh:report.summary.openHigh??report.summary.high,gate:report.scoring.gate}:report);}
 const output=summaryOnly?{format:'workflowproof-ci-summary',workflowCount:results.length,results}:directory?{format:'workflowproof-batch',reports:results}:results[0];
 process.stdout.write(JSON.stringify(output,null,2)+'\n');process.exitCode=code;
}catch(error){process.stderr.write((summaryOnly?'WorkflowProof: input, license or analysis failed.':error.message)+'\n');process.exitCode=2;}
