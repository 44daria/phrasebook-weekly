// Match literal words and common inflections, keeping the original sentence for review.
const forms = new Map();
for(const group of [
  'be am is are was were been being', 'do does did done doing','go goes went gone going',
  'have has had having','bring brought brings bringing','feel felt feels feeling',
  'stick stuck sticks sticking','take took taken takes taking','get got gotten gets getting',
  'hit hits hitting','make made makes making','give gave given gives giving',
  'come came comes coming','find finds found finding','run ran runs running',
  'keep kept keeping keeps','see saw seen sees seeing','eat ate eaten eats eating',
  'spend spends spent spending','say said says saying','put puts putting',
  'oneself myself herself himself yourself ourselves themselves yourselves'
]){
  const list=group.split(' ');
  list.forEach(form=>forms.set(form,list[0]));
}
function words(text) {
  return (text.toLowerCase().replace(/’/g,"'").replace(/'ve\b/g,' have')
    .replace(/'re\b|'m\b/g,' be').replace(/'ll\b/g,' will').replace(/'s\b/g,' is')
    .match(/[a-z0-9]+/g)||[]).map(word=>forms.get(word)||word);
}
function same(base,word){
  if(!word)return false;
  if(word===base)return true;
  if(base.length<3)return false;
  const stem=base.replace(/e$/,'');
  return [base+'s',base+'es',stem+'ed',stem+'ing',base.replace(/y$/,'ie')+'s',
    base.replace(/y$/,'i')+'ed',base+base.at(-1)+'ing',base+base.at(-1)+'ed'].includes(word);
}
function sentenceIndex(text) {
  const clean=text.replace(/\r/g,'').replace(/^\s*(?:\d\d?:)?\d\d?:\d\d(?:[.,]\d+)?\s*-->.*/gm,'')
    .replace(/^\d+$/gm,'').replace(/\[?\b(?:\d+:)?\d{1,2}:\d\d\b\]?/g,'')
    .replace(/[ \t]+/g,' ');
  return clean.split(/\n+|(?<=[!?])\s+|(?<=\.)\s+(?=[A-Z"“])/)
    .map(line=>line.trim()).filter(Boolean).map(line=>({line,tokens:words(line)}));
}
function patternFor(expression){
  const raw=expression.toLowerCase().replace(/（.*?）/g,'').replace(/\(s\)/g,'')
    .replace(/\ba\(n\)/g,'…').replace(/\b(?:sth|sb)\.?|\.{3}|…|\[.*?\]/g,' * ')
    .replace(/[\u3400-\u9fff]+/g,' * ').replace(/\bdoing\b/g,' * ');
  const groups=raw.split('*').map(words).filter(g=>g.length);
  if(!groups.length)return [];
  const count=groups.flat().length;
  if(count===1 && ['go','be','by','do','have','hit','get','make','take'].includes(groups[0][0]))return [];
  return groups;
}
function containsGroups(tokens,groups) {
  let start=0;
  for(const group of groups){
    let found=false;
    for(let i=start;i<tokens.length && (!start||i<=start+9);i++){
      let skip=0;
      if(group.length===2 && ['up','out','off','down','in','on','back','over','away'].includes(group[1])
          && /^(me|us|him|her|you|it|them|this|that)$/.test(tokens[i+1])) skip=1;
      if(group.every((word,j)=>same(word,tokens[i+j+(j?skip:0)]))){
        start=i+group.length+skip;
        found=true;
        break;
      }
    }
    if(!found)return false;
  }
  return groups.length>0;
}
function findExamples(phrase,sentences){
  if(!sentences.length)return [];
  const groups=patternFor(phrase);
  const slot=phrase.toLowerCase().split('（')[0].trim();
  const unique=new Set();
  for(const {line,tokens} of sentences){
    let match;
    if(slot==='go + 动词原形')match=/\bgo (see|get|check|grab|eat|take|find|do|watch|buy|look|visit|play|make|ask|tell|try|meet|help|walk|read|pick)\b/i.test(line);
    else if(slot==='by + doing')match=/\bby [a-z]+ing\b/i.test(line);
    else if(slot==='hit + 地点')match=/\bhit(?:s|ting)? (?:the |a )?(gym|road|library|beach|shops|mall|park|store|trail|town|slopes|pool)\b/i.test(line);
    else if(slot==='现在完成时')match=/(?:\bhave|\bhas|['’]ve|['’]s) (?:been .+?\bfor\b|never \w+)/i.test(line);
    else match=containsGroups(tokens,groups);
    if(match)unique.add(line);
    if(unique.size>=25)break;
  }
  return [...unique].sort((a,b)=>Number(a.length>108)-Number(b.length>108));
}
function inferMeaning(word,line){
  const clues={
    'work out':[['算出',/cost|amount|price|math|total|how much|answer/i],['解决',/solution|problem|issue|difference/i],['锻炼',/gym|exercise|fitness/i],['进展顺利',/well|fine|\bend\b|things/i]],
    'pick up':[['接人',/airport|station|pick (me|you|him|her) up/i],['学会',/language|english|spanish|french|skills/i],['捡起',/floor|ground|coin/i]],
    'run into':[['遇到困难',/trouble|problem|difficulty|issue/i]],
    'bring up':[['养育',/parents|child|kids/i]],
    'make up':[['编造',/story|stories|excuse/i],['和好',/fight|argument/i],['构成',/half|percent|%/i]]
  };
  return clues[word]?.find(([,test])=>test.test(line))?.[0];
}
