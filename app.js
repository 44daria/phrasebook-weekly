'use strict';
const $ = id=>document.getElementById(id);
const key = text=>text.trim().toLowerCase().replace(/’/g,"'").replace(/…/g,'...')
  .replace(/\b(sth|sb)\./g,'$1').replace(/\s+/g,' ');
const glossary=new Map(dictionary.map(row=>[key(row[0]),row.slice(1)]));
for (const [from,to] of Object.entries({
  'stick with sth.':'stick with sb. / sth.', 'stick with sb.':'stick with sb. / sth.',
  'walk the dog':'walk the dog(s)', 'walk the dogs':'walk the dog(s)',
  'budget sheet':'budget sheet(s)', 'budget sheets':'budget sheet(s)',
  'work on':'work on sth.', 'look forward to':'look forward to sth.',
  'by doing':'by + doing（表方式）','so that':'so that + 句子（表目的）',
  'hit the gym':'hit + 地点（如 hit the gym）', 'I feel like + 句子':'I feel like + 完整句子'
})) glossary.set(key(from),glossary.get(key(to)));

const demo=['figure out','come up with','take a break','keep up with','make time for','call it a day','get rid of','look forward to sth.'].join('\n');
const title=()=>$('title').value.trim() || '本周造句与复习表';
const fields=[
  ['expression','目标表达','表达','目标表达 / 语法槽位','phrase'],
  ['hint_zh','meaning','中文提示','释义','中文'],
  ['context','语境','使用语境'],['alternative','近似表达','近似说法'],['example','例句','参考例句']
];
function checkRow(values) {
  if (!Array.isArray(values) || values.length>5 || !values[0]?.trim?.()) throw Error('每条需要一个表达，最多五列。');
  return fields.map((_,i)=>{
    const value=values[i]??'';
    if (typeof value!=='string') throw Error('请把表达和提示填成文字。');
    return value.trim().replace(/\s+/g,' ');
  });
}
function record(obj) {
  if (typeof obj==='string') return checkRow([obj]);
  if (!obj || typeof obj!=='object') throw Error('请检查清单中的条目。');
  return checkRow(fields.map(names=>obj[names.find(k=>Object.hasOwn(obj,k))]));
}
function csv(raw) {
  const result=[];
  let row=[],value='',quoted=false;
  for (let i=0;i<=raw.length;i++) {
    const c=raw[i]??'\n';
    if (c==='"' && quoted && raw[i+1]==='"') { value+='"'; i++; }
    else if (c==='"' && (quoted || !value)) quoted=!quoted;
    else if (!quoted && (c===',' || c==='\n')) {
      row.push(value.trim());
      value='';
      if (c==='\n') {
        if (row.some(Boolean)) result.push(row);
        row=[];
      }
    } else value+=c;
  }
  if (quoted) throw Error('CSV 引号未闭合。');
  const names=(result[0]||[]).map(s=>s.toLowerCase());
  if (names.some(name=>fields[0].includes(name))) {
    return result.slice(1).map(values=>record(Object.fromEntries(names.map((n,i)=>[n,values[i]]))));
  }
  return result.map(checkRow);
}
function parse(raw,ext='') {
  const source=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if (!source) return [];
  if (ext==='json' || /^\s*(?:\{|\[\s*["{\]])/.test(source)) {
    let data;
    try { data=JSON.parse(source); } catch { throw Error('JSON 格式有误，请检查括号、引号和逗号。'); }
    const entries=Array.isArray(data)?data:data.items;
    if (!Array.isArray(entries)) throw Error('请提供数组或带 items 数组的 JSON。');
    return entries.map(record);
  }
  if (ext==='csv' || /^(expression|phrase|表达|目标表达),/i.test(source)) return csv(source);
  const lines=source.split('\n').map(line=>line.trim()).filter(line=>line&&!line.startsWith('#'));
  const bullet=/^(?:[-+*•]|\d+[.)、])\s+(?:\[[ xX]\]\s+)?/;
  const markdown=['md','markdown'].includes(ext) && lines.some(s=>bullet.test(s));
  return lines.filter(line=>!markdown||bullet.test(line)).map(line=>{
    const clean=line.replace(bullet,'').replace(/[*]{2}(.+?)[*]{2}|\x60(.+?)\x60/g,(_,a,b)=>a||b);
    return checkRow(clean.split('\t'));
  });
}

let rows=[],sourceRows=[],current=0,masked=false,busy=false;
let sampleMode=true,custom=new Map();
const storageKey='phrasebook_v1';
function save(){
  try{
    localStorage.setItem(storageKey,JSON.stringify({raw:$('input').value,title:$('title').value,custom:[...custom],sampleMode}));
    $('saved').textContent='草稿已保存在本机';
  }catch{$('saved').textContent='浏览器未能保存草稿';}
}
function notice(text='',error=false){
  $('status').textContent=text;
  $('status').classList.toggle('error',error);
}
function paint(){
  const pages=Math.ceil(rows.length/4);
  current=Math.max(0,Math.min(current,pages-1));
  $('paper').hidden=!pages;
  $('empty').hidden=!!pages;
  $('prev').disabled=!current;
  $('next').disabled=current+1>=pages;
  $('page').textContent=pages?(current+1)+' / '+pages:'0 / 0';
  for (const id of ['edit','mask','full']) $(id).disabled=!pages;
  $('download').disabled=!pages||busy;
  if (pages) {
    const errors=renderPage($('paper'),rows,title(),current,6,masked);
    if (errors.length) notice('第 '+errors[0]+' 条过长，请精简内容。',true);
  }
}
function refresh(){
  notice();
  try{
    sourceRows=parse($('input').value);
    if (sourceRows.length>400) throw Error('一次可导出 400 条，请分批粘贴。');
    rows=sourceRows.map(([word,...values])=>{
      const local=custom.get(key(word)) || glossary.get(key(word)) || [];
      return [word,...values.map((v,i)=>v||local[i]||'')];
    });
    const missing=rows.filter(row=>row.slice(1).some(v=>!v)).length;
    $('stats').textContent=rows.length+' 条 · '+(missing?missing+' 条待补充':rows.length?'内容完整':'每行一条');
    if (missing) notice('未补齐的部分会留白，可点「编辑详情」填写。');
  }catch(error){
    rows=[];
    $('stats').textContent='请检查清单';
    notice(error.message,true);
  }
  paint();
  save();
}
function replaceList(raw,isSample=false){
  current=0;
  sampleMode=isSample;
  $('input').value=raw;
  refresh();
}
$('input').onpaste=event=>{
  if (!sampleMode) return;
  const raw=event.clipboardData?.getData('text/plain');
  if(raw){event.preventDefault();replaceList(raw);}
};
$('input').onbeforeinput=event=>{
  if(sampleMode && event.inputType?.startsWith('insert') && !event.isComposing) $('input').select();
};
$('input').oninput=()=>{sampleMode=false;current=0;refresh();};
$('title').oninput=()=>{paint();save();};
$('sample').onclick=()=>{if(!$('input').value||sampleMode||confirm('用示例替换当前清单？')) replaceList(demo,true);};
$('clear').onclick=()=>{
  if(!sampleMode && $('input').value && !confirm('清空当前清单？已保存的词库仍可使用。'))return;
  replaceList('');$('input').focus();
};
$('prev').onclick=()=>{current--;paint();};
$('next').onclick=()=>{current++;paint();};
$('mask').onclick=()=>{
  masked=!masked;
  $('mask').setAttribute('aria-pressed',String(masked));
  $('mask').textContent=masked?'显示答案':'遮住答案';
  paint();
};
function zoom(){
  const large=document.querySelector('.preview').classList.toggle('large');
  $('full').textContent=large?'×':'⛶';
  $('full').title=large?'关闭预览':'放大预览';
  $('full').setAttribute('aria-label',$('full').title);
  $('stage').scrollLeft=0;
}
$('paper').onclick=$('full').onclick=zoom;
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && document.querySelector('.large'))zoom();
});
$('help').onclick=()=>$('guide').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('edit').onclick=()=>{
  const container=$('entries');
  container.replaceChildren();
  rows.forEach(([word,...values],i)=>{
    const section=document.createElement('fieldset'), heading=document.createElement('b');
    heading.textContent=(i+1)+'. '+word;
    section.append(heading);
    values.forEach((v,j)=>{
      const label=document.createElement('label'), input=document.createElement('input');
      label.textContent=['中文提示','使用语境','近似表达','参考例句'][j];
      input.value=v;
      label.append(input);
      section.append(label);
    });
    container.append(section);
  });
  $('details').showModal();
  const target=rows.findIndex(row=>row.slice(1).includes(''));
  container.children[target<0?current*4:target]?.scrollIntoView({block:'start'});
};
$('fields').onsubmit=event=>{
  event.preventDefault();
  let importedChanged=false;
  Array.from($('entries').children).forEach((section,i)=>{
    const values=Array.from(section.querySelectorAll('input'),e=>e.value.trim());
    if(values.every((v,j)=>v===rows[i][j+1]))return;
    custom.set(key(rows[i][0]),values);
    if(sourceRows[i].slice(1).some(Boolean)){
      sourceRows[i]=[rows[i][0],...values];
      importedChanged=true;
    }
  });
  if(importedChanged)$('input').value=sourceRows.map(r=>r.join('\t').trimEnd()).join('\n');
  $('details').close();
  refresh();
};
async function importFile(file){
  if(!file)return;
  try{
    if(file.size>2000000)throw Error('文件超过 2 MB，请拆分。');
    const ext=file.name.split('.').pop().toLowerCase();
    if(!['txt','md','markdown','csv','json','tsv'].includes(ext))throw Error('请选择 TXT、Markdown、CSV 或 JSON 文件。');
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    const entries=parse(raw,ext);
    if(!entries.length||entries.length>400)throw Error('请导入 1–400 条表达。');
    replaceList(entries.map(row=>row.join('\t').trimEnd()).join('\n'));
  }catch(error){notice(error.message,true);}
}
$('drop').onclick=()=>$('file').click();
$('file').onchange=()=>{importFile($('file').files[0]);$('file').value='';};
document.ondragover=event=>{event.preventDefault();$('drop').classList.add('over');};
document.ondragleave=()=>$('drop').classList.remove('over');
document.ondrop=event=>{
  event.preventDefault();$('drop').classList.remove('over');
  importFile(event.dataTransfer.files[0]);
};
$('download').onclick=async()=>{
  if(busy||!rows.length)return;
  busy=true;
  const button=$('download'),old=button.innerHTML,name=title();
  button.disabled=true;
  notice();
  try{
    const pdf=await makePDF(rows,name,(i,total)=>button.textContent='生成中 '+i+'/'+total);
    const url=URL.createObjectURL(pdf),link=document.createElement('a');
    link.href=url;
    link.download=name.replace(/[\\/:*?"<>|]/g,'-')+'.pdf';
    document.body.append(link);
    link.click();
    link.remove();
    notice('PDF 已生成。');
    const open=document.createElement('a');
    open.href=url;
    open.target='_blank';
    open.textContent='打开 PDF';
    $('status').append(open);
    setTimeout(()=>{URL.revokeObjectURL(url);open.remove();},300000);
  }catch(error){notice(error.message,true);}
  finally{busy=false;button.innerHTML=old;button.disabled=!rows.length;}
};
let draft;
try{draft=JSON.parse(localStorage.getItem(storageKey));custom=new Map(draft?.custom||[]);}catch{draft=null;}
$('title').value=draft?.title??'本周造句与复习表';
replaceList(draft?.raw??demo,draft?.sampleMode??true);
