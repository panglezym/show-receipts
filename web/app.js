let result, filter='all';
const demo='# Signal weekly\n\nOpen [the setup guide](docs/setup.md).\nRun `python3 scripts/report.py`.\nExport the data to `reports/live.csv`.\n\nWe serve 12,000 active users with 99.9% uptime.';
const clean='# Signal weekly\n\nOpen [the setup guide](docs/setup.md).\nRun `python3 scripts/report.py`.\nExplore the sample in `examples/demo.csv`.';
const inventory='README.md\ndocs/setup.md\nscripts/report.py\nexamples/demo.csv\nLICENSE';
const labels={all:'All',missing:'Missing',review:'Review',backed:'Backed'},classes={missing:'bad',review:'warn',backed:'good'};
function render(){
  const rows=result.items.filter(x=>filter==='all'||x.state===filter);
  $('total').textContent=result.items.length+' checks';
  $('filters').innerHTML=Object.entries(labels).map(([k,v])=>'<button data-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+v+' '+(k==='all'?result.items.length:result.counts[k])+'</button>').join('');
  $('findings').innerHTML=rows.map(x=>'<article class="finding"><div class="spread"><span class="pill '+classes[x.state]+'">'+labels[x.state]+'</span><span class="muted">README.md · L'+x.line+'</span></div><strong>'+esc(x.claim)+'</strong><p>'+esc(x.reason)+'</p>'+(x.source?'<small>Inventory · L'+x.fileLine+' · '+esc(x.source)+'</small>':'')+'</article>').join('')||'<p class="muted">No matching checks. Review unrecognized claims manually.</p>';
}
const run=guard(()=>{
  result=null;$('findings').replaceChildren();$('filters').replaceChildren();$('total').textContent='';$('export').disabled=true;
  result=Receipts.audit($('doc').value,$('tree').value);
  $('export').disabled=false;render();
});
function sample(text){filter='all';$('doc').value=text;$('tree').value=inventory;run();}
$('demo').onclick=()=>sample(demo);$('clean').onclick=()=>sample(clean);
$('action').onclick=()=>{filter='all';run();$('total').scrollIntoView({block:'center'});};
$('filters').onclick=e=>{if(e.target.dataset.filter){filter=e.target.dataset.filter;render();}};
for(const id of ['doc','tree'])$(id).oninput=()=>{filter='all';run();};
$('docfile').onclick=()=>$('read').click();$('treefile').onclick=()=>$('list').click();
fileInput('read',s=>{$('doc').value=s;filter='all';run();});
fileInput('list',s=>{$('tree').value=s;filter='all';run();});
$('export').onclick=()=>download('evidence-report.json',result);
sample(demo);
