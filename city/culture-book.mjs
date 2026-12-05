import {readAsset} from '../library-assets.js';

const wordNamespace='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const marks=/\p{M}/gu;
const plain=value=>value.replace(marks,'').replace(/ـ/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي');
const source='سلسلة الثقافة الإسلامية · الجزء الأول';

export function withoutAllahMarks(value) {
  return value.replace(/ا\p{M}*ل\p{M}*ل\p{M}*ه\p{M}*(?![\p{L}\p{M}])|ل\p{M}*ل\p{M}*ه\p{M}*(?![\p{L}\p{M}])/gu,
    match=>match.replace(marks,'')).replace(/ﷲ\p{M}*/gu,'الله');
}

export function buildCultureItems(paragraphs) {
  const items=[];
  let chapter='', chapterNumber=0, lesson='', lessonNumber=0, phraseNumber=0, awaitingTitle=false, questions=false;
  for(const original of paragraphs) {
    const line=original.replace(/\s+/g,' ').trim();
    const key=plain(line);
    if(!line||/^[\d٠-٩\s]+$/.test(key)) continue;
    if(/^فصل\s+ال/.test(key)) {
      chapter=line;chapterNumber++;lessonNumber=0;awaitingTitle=false;questions=false;
      continue;
    }
    if(!chapter) continue;
    if(/^الدرس\s+/.test(key)) {
      lessonNumber++;phraseNumber=0;awaitingTitle=true;questions=false;
      continue;
    }
    if(awaitingTitle) {lesson=line;awaitingTitle=false;continue;}
    if(!lessonNumber) continue;
    if(/^اسئلة\s*[:：]?$/.test(key)) {questions=true;continue;}
    if(questions && /^\(?\s*[\d٠-٩]+\s*[).\-–]/.test(key)) continue;
    if(/^(ذكر|دعاء|للحفظ غيبا|الشرح)\s*[:：]?\s*$/.test(key)) {questions=false;continue;}
    if(questions && /^(ما|من|مم|كم|كيف|اين|متي|لماذا|هل)\s/.test(key)) continue;
    questions=false;
    const phrase=withoutAllahMarks(line.replace(/^(?:ذِكْرٌ|دُعَاءٌ|لِلْحِفْظِ غَيْبًا)\s*:\s*/u,''));
    if(!phrase) continue;
    const id=chapterNumber===1&&lessonNumber===1?'culture1-beliefs-01-'+(++phraseNumber):
      'culture1-'+chapterNumber+'-'+lessonNumber+'-'+(++phraseNumber);
    items.push({id,phrase,source:[source,chapter,lesson].map(withoutAllahMarks).join(' · ')});
  }
  return items;
}

export async function loadCultureBook(api) {
  const {data,db}=api;
  const published=data.query(data.collection(db,'libraryBooks'),data.where('published','==',true));
  const results=await data.getDocs(published);
  const book=results.docs.map(doc=>({id:doc.id,...doc.data()})).find(book=>
    /^سلسلة الثقافة الاسلامية\s*[-–—:]?\s*الجزء\s*(?:١|1|الاول)$/.test(plain(book.title??'').trim()));
  if(!book?.fileAsset) throw Error('الجزء الأول غير متاح من المكتبة.');
  const blob=await readAsset(data,db,book.id,book.fileAsset);
  if(!window.JSZip) await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
    script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  const zip=await window.JSZip.loadAsync(await blob.arrayBuffer());
  const xml=await zip.file('word/document.xml')?.async('string');
  if(!xml) throw Error('تعذّر قراءة نصّ الكتاب.');
  const parsed=new DOMParser().parseFromString(xml,'application/xml');
  const paragraphs=Array.from(parsed.getElementsByTagNameNS(wordNamespace,'p'),paragraph=>
    Array.from(paragraph.getElementsByTagNameNS(wordNamespace,'t'),node=>node.textContent).join(''));
  const items=buildCultureItems(paragraphs);
  if(items.length<50 || new Set(items.map(item=>item.source.split(' · ')[2])).size<3)
    throw Error('لم يكتمل تحميل فصول الكتاب.');
  return items;
}
