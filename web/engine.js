'use strict';
const Receipts=(()=>{
  function audit(doc,lines,base=''){
    if(typeof doc!=='string'||!doc.trim()||doc.length>200000)throw Error('Provide 1–200,000 characters of Markdown.');
    if(typeof lines!=='string'||lines.length>2000000)throw Error('Provide a file list under two million characters.');
    const index=new Map(),items=[];
    const sourceLines=lines.split(/\r?\n/);
    sourceLines.forEach((line,i)=>{
      const f=line.trim().replace(/^\.\//,'').replace(/\/$/,'');
      if(f&&!index.has(f))index.set(f,i+1);
    });
    const names=[...index.keys()];
    if(names.length>50000)throw Error('Use a list of up to 50,000 files.');
    const dirs=new Map();
    for(const [name,id] of index){
      const parts=name.split('/');
      if(parts.length>128||name.length>2048)throw Error('File path is too deep or too long.');
      for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('/');if(!dirs.has(dir))dirs.set(dir,id);}
    }
    let fence='',plan=0;
    doc.split(/\r?\n/).forEach((line,i)=>{
      if(line.length>8192)throw Error('Split long lines into blocks under 8,192 characters.');
      const mark=line.trim().match(/^(`{3,}|~{3,})/);
      if(mark){if(!fence)fence=mark[1];else if(mark[1].startsWith(fence))fence='';return;}
      if(fence)return;
      const heading=line.match(/^(#{1,6})\s+(.+)/);
      if(heading){
        if(heading[1].length<=plan)plan=0;
        if(!plan&&/^(roadmap|future|plans?|todo)\b/i.test(heading[2]))plan=heading[1].length;
        return;
      }
      if(plan&&!/^\s*[-*] \[x\]/i.test(line))return;
      const seen=new Set();
      const add=(claim,state,reason,fileLine=null,source=null)=>{
        if(seen.has(claim))return;seen.add(claim);
        if(items.length>=2000)throw Error('More than 2,000 checks. Split the document.');
        items.push({line:i+1,claim,state,reason,fileLine,source});
      };
      function path(raw){
        if(!raw||/^(?:[a-z]+:|\/\/|#)/i.test(raw))return;
        let target;
        try{target=decodeURIComponent(raw.split(/[?#]/)[0]);}catch{return add(raw,'review','Malformed URL encoding.');}
        if(!target)return;
        if(target.startsWith('/')||target.includes('\\'))return add(raw,'review','Check this absolute or non-portable path manually.');
        const stack=base?base.split('/'):[];
        for(const p of target.split('/')){
          if(!p||p==='.')continue;
          if(p==='..'){if(!stack.length)return add(raw,'review','This path leaves the supplied repository.');stack.pop();}
          else stack.push(p);
        }
        const name=stack.join('/');
        if(!name)return;
        const id=target.endsWith('/')?dirs.get(name):index.get(name)||dirs.get(name);
        if(id)return add(raw,'backed','Found in the file inventory.',id,linesByNumber(id));
        return add(raw,index.size?'missing':'review',index.size?'No exact match for '+name+'. Check the inventory before publishing.':'Supply an inventory to check this path.');
      }
      function linesByNumber(id){return sourceLines[id-1];}
      for(const m of line.matchAll(/\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)/g))path(m[1]);
      for(const m of line.matchAll(/`([^`]+)`/g)){
        const value=m[1].trim();
        if(/^(?:npm\s+(?:install|ci|run|test)|yarn\s+(?:install|run))\b/.test(value))path('package.json');
        else if(/^python3?\s+[^\s]+\.py\b/.test(value))path(value.split(/\s+/)[1]);
        else if(/^(?:[.\w@/-]+\.[\w-]{1,15}|[.\w@/-]+\/|LICENSE|Dockerfile|Makefile)$/i.test(value))path(value);
      }
      if(/\b(?:production|live users|active users|customers|guaranteed|industry average|studies show|certified|uptime)\b|\d(?:\.\d+)?%/i.test(line))
        add(line.trim().slice(0,360),'review','A file list cannot establish this claim. Cite a dated measurement or qualify the wording.');
    });
    const counts={missing:0,review:0,backed:0};for(const row of items)counts[row.state]++;
    return {schema:'show-receipts/v2',counts,items};
  }
  return {audit};
})();
if(typeof module!=='undefined')module.exports=Receipts;
