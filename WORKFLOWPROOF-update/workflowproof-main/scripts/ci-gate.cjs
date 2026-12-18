// CI output deliberately excludes filenames, workflow names, findings and errors.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function collect(directory) {
  if (!fs.existsSync(directory) || !fs.lstatSync(directory).isDirectory() || fs.lstatSync(directory).isSymbolicLink()) throw new Error('MISSING_WORKFLOWS');
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
    if (entry.isSymbolicLink()) throw new Error('SYMLINK_NOT_SUPPORTED');
    const file = path.join(directory,entry.name);
    if (entry.isDirectory()) result.push(...collect(file));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.json')) result.push(file);
  }
  return result;
}
function runGate(directory = 'workflows') {
  let files;
  try { files = collect(directory); } catch { process.stderr.write('WorkflowProof: input directory is missing, unreadable or contains unsupported links.\n'); return 2; }
  if (!files.length) { process.stderr.write('WorkflowProof: no workflow exports found. Gate failed closed.\n'); return 2; }
  const rows = ['### WorkflowProof CI gate', '', '| Workflow | Score | Open Critical | Open High | Result |', '| --- | --- | --- | --- | --- |'];
  let exitCode = 0;
  files.forEach((file,index) => {
    const child = spawnSync(process.execPath,[path.join(__dirname,'audit-workflow.cjs'),file],{ encoding:'utf8', timeout:30000, maxBuffer:8*1024*1024 });
    let report;
    if (child.status === 0 || child.status === 1) { try { report=JSON.parse(child.stdout); } catch {} }
    const values = report ? [report.score, report.summary?.openCritical ?? report.summary?.critical, report.summary?.openHigh ?? report.summary?.high] : [];
    const valid = values.length===3 && values.every(value => Number.isSafeInteger(value) && value>=0 && value<=1000000);
    const status = valid ? child.status===0 ? 'PASS' : 'BLOCKED' : 'ERROR';
    const counts = valid ? values.join(' | ') : '— | — | —';
    rows.push(`| ${index+1} | ${counts} | ${status} |`);
    if (!valid) exitCode=2; else if (child.status===1 && exitCode===0) exitCode=1;
  });
  const summary = rows.join('\n')+'\n';
  process.stdout.write(summary);
  if (process.env.GITHUB_STEP_SUMMARY) { try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary); } catch { process.stderr.write('WorkflowProof: could not write CI summary.\n'); return 2; } }
  return exitCode;
}
module.exports={runGate};
if(require.main===module) process.exitCode=runGate(process.argv[2]);
