// All layout coordinates are millimetres. Preview and PDF use the same renderer.
function renderPage(canvas, rows, title, page, scale, masked = false) {
  canvas.width = 297 * scale;
  canvas.height = 210 * scale;
  const ctx = canvas.getContext('2d', {alpha:false});
  ctx.scale(scale, scale);
  ctx.fillStyle = 'white';
  ctx.fillRect(0,0,297,210);
  const ink = '#162637', rule = '#a4b0bf', muted = '#475e70';
  const headings = ['序号','中文提示与语境','目标表达与近似说法','我的英文造句','改错与原因','参考例句'];
  const widths = [9,34,36,112,50,34];
  const x = [11];
  widths.forEach(width => x.push(x.at(-1) + width));
  const batch = rows.slice(page*2, page*2+2);
  const bottom = 37 + batch.length*77;
  const overflow = [];

  function line(x1,y1,x2,y2,color=rule,weight=.22) {
    ctx.beginPath();
    ctx.strokeStyle=color;
    ctx.lineWidth=weight;
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }
  function font(size,bold=false) {
    ctx.font=(bold ? '600 ' : '400 ') + size + 'px "Helvetica Neue",Arial,"PingFang SC","Hiragino Sans GB",sans-serif';
  }
  function label(text,left,top,size,maxWidth,bold=false,color=ink,align='left') {
    font(size,bold);
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillText(text,left,top,maxWidth);
  }
  function wrap(text,width) {
    const lines=[];
    let current='';
    for (const token of text.match(/[a-zA-Z0-9’'.-]+|./gu) || []) {
      if (ctx.measureText(current+token).width > width && current.trim()) {
        // Keep closing punctuation with the previous character.
        const carry=/^[，。！？、）】]/.test(token) ? current.slice(-1) : '';
        lines.push(current.slice(0,current.length-carry.length).trim());
        current=carry;
      }
      for (const char of token) {
        if (ctx.measureText(current+char).width > width) {
          lines.push(current.trim());
          current='';
        }
        if (current || char.trim()) current+=char;
      }
    }
    if (current.trim()) lines.push(current.trim());
    return lines;
  }
  function cell(column,y,first,second,index) {
    const width=widths[column]-4.6;
    const bold=column!==5;
    for (let step=0;step<=7;step++) {
      const size=(bold?3.86:3.7)-step*.18;
      font(size,bold);
      const main=wrap(first,width);
      font(size*.9);
      const sub=wrap(second,width);
      const height=(main.length+sub.length*.9)*size*1.33 + (main.length && sub.length ? 2 : 0);
      if (height>(column===2?32:70)) continue;
      let pos=y+3;
      for (const text of main) {
        label(text,x[column]+2.3,pos+size*.62,size,width,bold);
        pos+=size*1.33;
      }
      if (main.length) pos+=2;
      for (const text of sub) {
        label(text,x[column]+2.3,pos+size*.55,size*.9,width,false,column===2?'#246762':muted);
        pos+=size*1.197;
      }
      return;
    }
    overflow.push(index);
    label('内容过长，请精简',x[column]+2,y+9,3,width,false,'#b44426');
  }
  label(title,11,17,6.6,205,true);
  label('开始日期',223,17,3.7,18);
  line(242,19,258,19,muted);
  label('/',260,17,4,3);
  line(264,19,272,19,muted);
  label('/',274,17,4,3);
  line(278,19,286,19,muted);
  ctx.fillStyle='#eaf0f5';
  ctx.fillRect(11,27,275,10);
  ctx.fillStyle='#f7eee4';
  ctx.fillRect(x[4],27,widths[4],10);
  ctx.fillStyle='#f7fafb';
  ctx.fillRect(x[5],37,widths[5],bottom-37);
  x.forEach(left => line(left,27,left,bottom));
  line(11,27,286,27);
  line(11,37,286,37);
  headings.forEach((text,i)=>label(text,x[i]+widths[i]/2,32,3.45,widths[i]-1.6,true,i===4?'#78451b':ink,'center'));
  batch.forEach(([expression,hint,context,similar,example],i)=>{
    const y=37+i*77, index=page*2+i+1;
    line(11,y+77,286,y+77);
    label(String(index),x[0]+widths[0]/2,y+38.5,3.5,8,false,muted,'center');
    cell(1,y,hint,context,index);
    cell(2,y,expression,similar,index);
    cell(5,y,example,'',index);
    ctx.fillStyle='#edf6f3';
    ctx.fillRect(x[3]+.15,y+42,widths[3]-.3,6);
    label('同语境范例 · 保留原意，换个自然的说法',x[3]+2.6,y+45,3.15,106,true,'#20645c');
    line(x[2]+2,y+40,x[3]-2,y+40,'#cbd5df');
    label('复利打卡',x[2]+2,y+44,3.15,30,false,muted);
    for (const k of [3,4]) {
      for (const shift of (k===3?[10,20,30,40,56,65,74]:[10,20,30,40,50,60,70])) line(x[k]+2.6,y+shift,x[k+1]-2.6,y+shift,'#e2e8f0');
    }
    ['D1 造句','D2 (+1天)','D3 (+2天)','D7 (+6天)','跨期复用'].forEach((text,n)=>{
      const cy=y+49+n*5.9;
      ctx.strokeStyle='#64748b';
      ctx.lineWidth=.23;
      ctx.strokeRect(x[2]+1.6,cy-1.65,3.3,3.3);
      label(text,x[2]+6.2,cy,3.15,17.3);
    });
  });
  label((page+1)+' / '+Math.ceil(rows.length/2),286,195,3.2,40,false,muted,'right');
  if (masked) {
    ctx.fillStyle='#dce9e3';
    ctx.fillRect(x[2],27,286-x[2],bottom-27);
    label('回忆目标表达，再说一句自己的例句', (x[2]+286)/2,(27+bottom)/2,4,170,false,'#3d6758','center');
  }
  return overflow;
}

// Write one high-resolution JPEG per page. Offsets count bytes, including image streams.
async function makePDF(rows,title,progress) {
  const chunks=[], offsets=[0], count=Math.ceil(rows.length/2);
  let length=0;
  function append(part) {
    const blob=new Blob([part]);
    chunks.push(blob);
    length+=blob.size;
  }
  function object(id,body) {
    offsets[id]=length;
    append(id+' 0 obj\n'+body+'\nendobj\n');
  }
  append('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  const refs=Array.from({length:count},(_,i)=>(3+i*3)+' 0 R');
  object(2,'<< /Type /Pages /Count '+count+' /Kids ['+refs.join(' ')+'] >>');
  const canvas=document.createElement('canvas');
  const paint='q 841.89 0 0 595.276 0 0 cm /Img Do Q\n';
  try {
    for (let i=0;i<count;i++) {
      progress(i+1,count);
      const errors=renderPage(canvas,rows,title,i,10);
      if (errors.length) throw Error('第 '+errors[0]+' 条过长，请缩短后再下载。');
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
      if (!image || image.type!=='image/jpeg') throw Error('浏览器内存不足，请分批导出。');
      const id=3+i*3;
      object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.276] /Resources << /XObject << /Img '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
      object(id+1,'<< /Length '+paint.length+' >>\nstream\n'+paint+'endstream');
      offsets[id+2]=length;
      append((id+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 2970 /Height 2100 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.size+' >>\nstream\n');
      append(image);
      append('\nendstream\nendobj\n');
    }
  } finally {
    canvas.width=canvas.height=1;
  }
  const start=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for (const n of offsets.slice(1)) append(String(n).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}
