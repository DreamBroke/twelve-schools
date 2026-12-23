export const LIMIT=65536
export function sourceText(raw){
 const plain=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 const fenced=plain.trim().match(/^```(?:js|javascript)?[ \t]*\n([\s\S]*?)\n```$/i)
 if(fenced&&!/^```/m.test(fenced[1]))return fenced[1]
 return plain
}
export function validate(text){
 if(!text.trim())return '请上传一个 .js 文件，或在编辑器里粘贴完整程序。'
 if(text.includes('\u0000'))return '文件中含有无效字符，请使用 UTF-8 编码的 JavaScript 文件。'
 if(text.length>LIMIT)return '程序超过 65,536 个字符，请精简后再试。'
 if(/^[ \t]*```/m.test(text))return '请只保留一份完整源码，去掉说明文字和 Markdown 围栏。'
 if(!/\bdecide\b/.test(text))return '程序缺少 decide(s) 入口，请让 AI 按题面生成完整的 JavaScript 文件。'
 return ''
}
export function fileName(name){
 const clean=String(name||'').replace(/[\u0000-\u001f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\.(?:js|txt)$/i,'').slice(0,90)
 return (clean||'decide')+'.js'
}
export function drafts(get,templates){
 const saved=get('program-v1',null),last=get('template',2)
 const old=templates.map(({title,code},i)=>({title,i,original:code,code:get('code'+i,null)}))
  .filter(x=>typeof x.code==='string'&&x.code.trim()&&x.code!==x.original)
 const backup=old.find(t=>t.i===last)||old[0]
 const file=typeof saved?.code==='string'?{name:fileName(saved.name),code:saved.code}:
  backup?{name:fileName(backup.title),code:backup.code}:{name:'decide.js',code:''}
 return {file,old}
}
