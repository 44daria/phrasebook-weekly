'use strict';
const $ = id=>document.getElementById(id);
const key = text=>text.trim().toLowerCase().replace(/’/g,"'").replace(/…/g,'...')
  .replace(/\b(sth|sb)\./g,'$1').replace(/\s+/g,' ');
const glossary=new Map(dictionary.map(row=>[key(row[0]),row.slice(1)]));
const senses=new Map();
function addSense(word,hint,context,alternative,example){
  if(!glossary.has(word)){
    glossary.set(word,[hint,context,alternative,example]);
    return;
  }
  if(!senses.has(word)) senses.set(word,[glossary.get(word)]);
  senses.get(word).push([hint,context,alternative,example]);
}
addSense('work out','算出','根据已知信息核算金额或数量。','calculate','We worked out the total cost.');
addSense('work out','解决','一起处理遇到的问题。','solve','We worked out a solution together.');
addSense('work out','进展顺利','谈起最后的结果。','turn out well','It all worked out in the end.');
addSense('pick up','接人','约定接机时间。','collect someone',"I'll pick you up at six.");
addSense('pick up','学会','在生活中自然习得。','learn informally','I picked up some Spanish on the trip.');
addSense('pick up','捡起','把东西从地上拿起来。','lift','I picked up the coin.');
addSense('run into','遇到困难','描述项目中碰到的问题。','encounter','We ran into a problem.');
addSense('go through','仔细检查','逐条核对笔记。','review',"Let's go through the notes.");
addSense('bring up','养育','谈起小时候的家庭环境。','raise','My grandparents brought me up.');
addSense('look into','往里看','从外面看进房间。','peer into','I looked into the room.');
addSense('take care of','处理','接手一项任务。','handle',"I'll take care of the tickets.");
addSense('make up','编造','临时想出一个故事。','invent','He made up a story.');
addSense('make up','和好','争吵后修复关系。','reconcile','We made up after the argument.');
addSense('make up','构成','描述总体中的占比。','account for','Students make up half the group.');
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
    if(clean.includes('\t')) return checkRow(clean.split('\t'));
    const parts=clean.split(/\s*\|\s*|\s+[—–-]\s+(?=[\u3400-\u9fff])/);
    if(parts.length===3) return checkRow([parts[0],parts[1],'','',parts[2]]);
    return checkRow(parts);
  });
}

let rows=[],sourceRows=[],current=0,masked=false,busy=false;
let sentences=[],candidates=[],articleName='';
const selections=new Map();
function excerpt(line,word){
  if(line.length<=104)return line;
  const anchor=patternFor(word).flat().sort((a,b)=>b.length-a.length)[0];
  const pos=anchor?line.toLowerCase().indexOf(anchor.slice(0,5)):0;
  const start=Math.max(0,Math.min(pos-34,line.length-96));
  const text=line.slice(start,start+96);
  return (start?'… '+text.replace(/^\S*\s/,''):text).replace(/\s\S*$/,tail=>start+96<line.length?' …':tail);
}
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
  const pages=Math.ceil(rows.length/2);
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
function refresh(auto=true){
  notice();
  try{
    sourceRows=parse($('input').value);
    if (sourceRows.length>400) throw Error('一次可导出 400 条，请分批粘贴。');
    let ambiguous=0;
    const cache=new Map();
    candidates=sourceRows.map(([word])=>{
      if(!cache.has(word)) cache.set(word,findExamples(word,sentences));
      return cache.get(word);
    });
    rows=sourceRows.map(([word,...values],index)=>{
      const k=key(word);
      const choices=senses.get(k)||[];
      const local=custom.get(k) || glossary.get(k) || [];
      const chosen=selections.get(index);
      if(chosen?.word===word) return [word,...chosen.values];
      const line=picked.get(index)||candidates[index][0];
      const inferred=line&&inferMeaning(k,line);
      if(line && $('prefer').checked && !values[3])values[3]=excerpt(line,word);
      if(!values[0] && !custom.has(k) && choices.length) ambiguous++;
      // Avoid attaching an unrelated sense to a user-supplied gloss.
      const meanings=[local,...choices].filter(row=>row?.length);
      const match=values[0] ? meanings.find(row=>row[0]===values[0]) : meanings.find(row=>row[0]===inferred)||local;
      const ai=values[0]||custom.has(k)?null:analyzed.get(index)?.result;
      return [word,...values.map((v,i)=>v||ai?.[i]||match?.[i]||'')];
    });
    const missing=rows.filter(row=>row.slice(1).some(v=>!v)).length;
    $('stats').textContent=rows.length+' 条 · '+(missing?missing+' 条待补充':rows.length?'内容完整':'每行一条');
    if (missing||ambiguous) notice((ambiguous?ambiguous+' 条有多种含义，可在「编辑详情」选义。':'')+(missing?'未补齐的部分会留白，可点「编辑详情」填写。':''));
  }catch(error){
    rows=[];
    $('stats').textContent='请检查清单';
    notice(error.message,true);
  }
  $('match').hidden=!sentences.length;
  $('sourceMode').hidden=!sentences.length;
  $('match').textContent=articleName+' · '+candidates.filter(a=>a.length).length+' 条找到候选原句，点「编辑详情」核对';
  paint();
  save();
  ready(auto===true);
}
function replaceList(raw,isSample=false){
  resetTutor();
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
$('input').oninput=()=>{resetTutor();sampleMode=false;current=0;refresh();};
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
  if(task){task.abort();progress.textContent='正在停止…';}
  clearTimeout(timer);
  const container=$('entries');
  container.replaceChildren();
  rows.forEach(([word,...values],i)=>{
    const section=document.createElement('fieldset'), heading=document.createElement('b');
    heading.textContent=(i+1)+'. '+word;
    section.append(heading);
    if(sentences.length){
      const lines=candidates[i];
      const label=sourceRows[i][4]?'清单自带例句':lines.length?'原文候选 '+lines.length+' 句':'原文未匹配';
      heading.textContent+=' · '+label;
      if(lines.length){
        const choose=document.createElement('select');
        choose.setAttribute('aria-label',word+' 原句');
        choose.add(new Option('选择原文中的句子',''));
        lines.forEach((line,n)=>choose.add(new Option(line,String(n))));
        choose.value=String(lines.indexOf(picked.get(i)||lines[0]));
        const note=document.createElement('p');
        note.className='evidence';
        const status=selections.has(i)?'手动修改':analyzed.get(i)?.known?'原句线索选义':analyzed.has(i)?'AI 草稿 · 请核对':'候选原句';
        note.textContent=status+' · '+lines[choose.value];
        section.append(note);
        choose.onchange=()=>{
          const line=lines[choose.value];
          if(!line)return;
          section.dataset.line=line;
          note.textContent='保存后可重新分析 · '+line;
          const fallback=grounded(word,line)||custom.get(key(word))||glossary.get(key(word))||[];
          section.querySelectorAll('input').forEach((e,j)=>e.value=sourceRows[i][j+1]||(j===3&&$('prefer').checked?excerpt(line,word):fallback[j]||''));
          section.dataset.defaults=JSON.stringify(Array.from(section.querySelectorAll('input'),e=>e.value));
        };
        section.append(choose);
      }
    }
    const choices=senses.get(key(word));
    if(choices){
      const choose=document.createElement('select');
      choose.setAttribute('aria-label',word+' 选择含义');
      choose.add(new Option('选择含义并填入例句',''));
      choices.forEach((sense,n)=>choose.add(new Option(sense[0],String(n))));
      choose.onchange=()=>{
        const selected=choices[choose.value];
        if(selected) section.querySelectorAll('input').forEach((e,j)=>e.value=selected[j]);
      };
      section.append(choose);
    }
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
  container.children[target<0?current*2:target]?.scrollIntoView({block:'start'});
};
$('fields').onsubmit=event=>{
  event.preventDefault();
  let importedChanged=false;
  Array.from($('entries').children).forEach((section,i)=>{
    const values=Array.from(section.querySelectorAll('input'),e=>e.value.trim());
    if(section.dataset.line){
      picked.set(i,section.dataset.line);analyzed.delete(i);selections.delete(i);
      progress.textContent='已更换原句，可重新分析。';
      if(JSON.stringify(values)===section.dataset.defaults)return;
    }else if(values.every((v,j)=>v===rows[i][j+1]))return;
    if(sentences.length){
      selections.set(i,{word:rows[i][0],values});
      return;
    }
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
$('source').onclick=()=>$('article').click();
$('prefer').onchange=refresh;
async function loadArticle(file){
  if(!file)return;
  try{
    if(!/\.txt$/i.test(file.name)||file.size>1000000)throw Error('请导入 1 MB 以内的 UTF-8 原文 TXT。');
    const indexed=sentenceIndex(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
    if(!indexed.some(s=>s.tokens.length))throw Error('原文中未找到英文。');
    sentences=indexed;
    resetTutor();
    articleName=file.name;
    $('remove').hidden=false;
    $('source').textContent='更换原文 TXT';
    refresh();
  }catch(error){notice(error.message,true);}
}
$('article').onchange=()=>{loadArticle($('article').files[0]);$('article').value='';};
$('remove').onclick=()=>{
  sentences=[];
  resetTutor();
  $('source').textContent='导入原文 TXT';
  $('remove').hidden=true;
  refresh();
};
$('file').onchange=()=>{importFile($('file').files[0]);$('file').value='';};
document.ondragover=event=>{event.preventDefault();$('drop').classList.add('over');};
document.ondragleave=()=>$('drop').classList.remove('over');
document.ondrop=event=>{
  event.preventDefault();$('drop').classList.remove('over');
  if(event.target.closest('#source'))loadArticle(event.dataTransfer.files[0]);
  else importFile(event.dataTransfer.files[0]);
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
const analyzed=new Map(), picked=new Map();
let engine, task, timer;
const progress=$('progress'), initial=progress.textContent;
try{$('auto').checked=localStorage.getItem('autoTutor')==='yes';}catch{}
function resetTutor(){
  clearTimeout(timer);
  task?.abort();
  analyzed.clear();picked.clear();selections.clear();
  progress.textContent=initial;
}
function pending(){
  return rows.map((r,i)=>i).filter(i=>candidates[i]?.length&&!analyzed.has(i)&&!selections.has(i));
}
function ready(auto=false){
  const available=pending().length;
  $('analyze').disabled=task?task.signal.aborted:!available;
  $('analyze').textContent=task?'停止分析':'开始分析';
  if(task)return;
  if(progress.textContent===initial && sentences.length)
    progress.textContent=available?available+' 条可分析。首次需下载约 1.12 GB，建议连接 Wi-Fi。':'未找到可分析的原句。';
  if(auto && available && $('auto').checked){
    clearTimeout(timer);timer=setTimeout(analyze,1100);
  }
}
$('auto').onchange=()=>{
  try{localStorage.setItem('autoTutor',$('auto').checked?'yes':'no');}catch{}
  clearTimeout(timer);ready(true);
};
$('analyze').onclick=()=>{
  clearTimeout(timer);
  if(task){task.abort();progress.textContent='正在停止…';ready();}
  else analyze();
};
function grounded(word,line){
  const k=key(word);
  if(k==='play it by ear'&&!/music|piano|song|guitar|melody/i.test(line))
    return ['到时候看情况再定','暂时不把安排定死。','decide as we go','Let’s play it by ear after lunch.'];
  if(/^stick with\b/.test(k)&&/\b(stick|stuck|sticking) with (me|you|him|her|us|them)\b/i.test(line))
    return ['一直陪伴、支持某人','有人在困难时仍陪在身边。','stand by someone','Thanks for sticking with me through it all.'];
  const meaning=inferMeaning(k,line);
  return senses.get(k)?.find(s=>s[0]===meaning);
}
async function analyze(){
  const list=pending();
  if(task||!list.length)return;
  task=new AbortController();
  const {signal}=task, meter=$('meter');
  ready();meter.hidden=false;meter.removeAttribute('value');
  try{
    progress.textContent='准备本机模型…';
    const tutor=await import('./tutor.js?v=4');
    if(!engine){
      for(const cpu of [false,true]){
        signal.throwIfAborted();
        const candidate=tutor.createEngine();
        try{
          await tutor.load(candidate,signal,({loaded,total})=>{
            if(signal.aborted||!total)return;
            meter.max=total;meter.value=loaded;
            progress.textContent=loaded>=total?'正在加载模型…':'下载模型 '+Math.floor(100*loaded/total)+'%';
          },cpu);
          engine=candidate;break;
        }catch(e){
          try{await candidate.exit()}catch{}
          if(cpu||signal.aborted)throw e;
          progress.textContent='尝试使用 CPU 加载…';
        }
      }
    }
    meter.max=list.length;meter.value=0;
    for(const i of list){
      signal.throwIfAborted();
      if(selections.has(i))continue;
      const word=rows[i][0], line=picked.get(i)||candidates[i][0];
      progress.textContent='分析 '+(meter.value+1)+' / '+list.length+' · '+word;
      const known=grounded(word,line);
      let result=known;
      if(!result){
        const [h,c,a,e]=await tutor.explain(engine,word,line.length>400?excerpt(line,word):line,signal);
        const chinese=t=>/[一-龥]/.test(t)&&!/[a-z]/i.test(t)&&t.length<=32?t:'';
        const english=t=>/[a-z]/i.test(t)&&!/[一-龥]/.test(t);
        result=[chinese(h),chinese(c),english(a)&&a.length<55&&key(a)!==key(word)?a:'',
          english(e)&&e.length<125&&findExamples(word,sentenceIndex(e)).length?e:''];
      }
      signal.throwIfAborted();
      if(!selections.has(i)&&result.some(Boolean))analyzed.set(i,{result,known:!!known});
      meter.value++;
      refresh(false);
    }
    signal.throwIfAborted();
    progress.textContent='已处理 '+list.length+' 条。请在「编辑详情」核对原句与释义，未匹配项沿用词库或留白。';
  }catch(e){
    if(signal.aborted){
      if(progress.textContent==='正在停止…')progress.textContent='已停止，已完成的内容保留。';
    }else{
      progress.textContent='模型运行失败，请检查网络、可用空间或换用电脑 Chrome。仍可使用词库和导出 PDF。';
      try{await engine?.exit()}catch{}
      engine=null;
    }
  }finally{
    task=null;meter.hidden=true;ready(signal.aborted&&progress.textContent===initial);
  }
}

let draft;
try{draft=JSON.parse(localStorage.getItem(storageKey));custom=new Map(draft?.custom||[]);}catch{draft=null;}
$('title').value=draft?.title??'本周造句与复习表';
replaceList(draft?.raw??demo,draft?.sampleMode??true);
