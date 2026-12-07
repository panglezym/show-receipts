#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),{audit}=require('../web/engine');
function main(args){
  const flags=new Set(['--strict','--json']);
  const positional=args.filter(x=>!flags.has(x));
  if(positional.length!==3||!['--tree','--root'].includes(positional[1]))throw Error('Usage: node scripts/audit.js README.md (--root DIR | --tree FILE) [--strict] [--json]');
  const [doc,mode,target]=positional;
  let base='',tree;
  if(mode==='--tree')tree=fs.readFileSync(target,'utf8');
  else{
    const root=fs.realpathSync(target);
    const rel=path.relative(root,fs.realpathSync(doc)).split(path.sep).join('/');
    if(rel.startsWith('../')||path.isAbsolute(rel))throw Error('The document must be inside the repository root.');
    base=rel.split('/').slice(0,-1).join('/');
    const files=[];
    function walk(sub){
      for(const entry of fs.readdirSync(path.join(root,sub),{withFileTypes:true})){
        if(['.git','node_modules','__pycache__'].includes(entry.name)||entry.isSymbolicLink())continue;
        const name=sub?sub+'/'+entry.name:entry.name;
        if(/[\n\r]/.test(name))throw Error('Newlines in filenames require manual review.');
        if(entry.isDirectory())walk(name);else if(entry.isFile())files.push(name);
      }
    }
    walk('');tree=files.sort().join('\n');
  }
  const out=audit(fs.readFileSync(doc,'utf8'),tree,base);
  if(args.includes('--json'))console.log(JSON.stringify(out,null,2));
  else{
    for(const f of out.items)console.log([doc+'#L'+f.line,f.state.toUpperCase(),f.claim,f.source?'inventory#L'+f.fileLine+' '+f.source:f.reason].join('  '));
    console.log(out.counts);
  }
  return out.counts.missing?1:args.includes('--strict')&&out.counts.review?2:0;
}
try{process.exitCode=main(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=3;}
