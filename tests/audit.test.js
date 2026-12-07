const test=require('node:test'), assert=require('node:assert/strict');
const {audit}=require('../web/engine'),{spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('exact path, no basename fallback',()=>{
  const a=audit('Use `docs/a.md` and [more](b.md)','other/a.md\nb.md');
  assert.deepEqual(a.counts,{backed:1,missing:1,review:0});
  assert.equal(a.items.find(x=>x.claim==="b.md").fileLine,2);
});
test('nested document and encoded URL',()=>{
  assert.equal(audit('[go](../a%20b.md#top)','a b.md','docs').counts.backed,1);
  assert.equal(audit('[go](../../secret)','secret','docs').counts.review,1);
});
test('files, dotfiles and directories',()=>{
  assert.equal(audit('`src/` `.env.example` `LICENSE`','src/a.py\n.env.example\nLICENSE').counts.backed,3);
});
test('empty inventory cannot contradict claims',()=>assert.equal(audit('`a.md`','').counts.review,1));
test('skip code, future work and remote links',()=>{
  const s='~~~\n`foo.md`\n~~~\n# Roadmap\n`bar.md`\n- [x] `yes.md`\n# Usage\n[site](https://example.org/test)';
  const a=audit(s,'ok.md');assert.equal(a.items.length,1);assert.equal(a.items[0].line,6);
});
test('advisory claims are not proven by filenames',()=>assert.equal(audit('99% uptime','data.csv').counts.review,1));
test('command dependencies',()=>assert.equal(audit('`npm ci` and `python3 tool.py`','package.json\ntool.py').counts.backed,2));
test('fresh CLI cases exercise all exit codes and line numbers',t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'receipts-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const f=path.join(tmp,'README.md');
  function check(doc,...flags){
    fs.writeFileSync(f,doc);
    return spawnSync(process.execPath,['scripts/audit.js',f,'--root',tmp,'--json',...flags],{encoding:'utf8'});
  }
  assert.equal(check('`README.md`').status,0);
  const miss=check('# Fresh\n`demo.py`');
  assert.equal(miss.status,1);assert.equal(JSON.parse(miss.stdout).items[0].line,2);
  assert.equal(check('99% uptime').status,0);
  assert.equal(check('99% uptime','--strict').status,2);
  assert.equal(check('').status,3);
});
