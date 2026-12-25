/** Detect the browser-generated parse error namespace, not an ordinary element named parsererror. */
export function parseXml(text:string): { doc:Document; error:Element|null } {
  const parser=new DOMParser();
  const doc=parser.parseFromString(text,'application/xml');
  const invalid=parser.parseFromString('<','application/xml');
  const generated=invalid.getElementsByTagName('parsererror')[0];
  const error=generated?.namespaceURI ? doc.getElementsByTagNameNS(generated.namespaceURI,'parsererror')[0] ?? null : doc.documentElement?.localName==='parsererror' && doc.documentElement?.namespaceURI===generated?.namespaceURI ? doc.documentElement : null;
  return {doc,error};
}
/** Reformat only whitespace between element children; mixed content / CDATA / xml:space are preserved. */
export function formatXmlDocument(source:string, mode:'pretty'|'compact'):string {
  const {doc,error}=parseXml(source);
  if(error || !doc.documentElement) throw new Error('Fix XML syntax errors before formatting.');
  if(doc.doctype) throw new Error('Formatting documents with a DOCTYPE is skipped. Keep the original XML.');
  const serializer=new XMLSerializer();
  const visit=(element:Element,depth:number) => {
    if(element.getAttributeNS('http://www.w3.org/XML/1998/namespace','space')==='preserve') return;
    const children=Array.from(element.childNodes);
    if(!children.some(n=>n.nodeType===1))return;
    if(children.some(n=>n.nodeType===4 || (n.nodeType===3 && !!n.nodeValue?.trim()))) return;
    for(const child of children) {
      if(child.nodeType===3) element.removeChild(child);
      else if(child.nodeType===1) visit(child as Element,depth+1);
    }
    if(mode==='pretty'){
      for(const child of Array.from(element.childNodes)) element.insertBefore(doc.createTextNode('\n'+'  '.repeat(depth+1)),child);
      element.appendChild(doc.createTextNode('\n'+'  '.repeat(depth)));
    }
  };
  visit(doc.documentElement,0);
  // XMLSerializer preserves parsed values and mixed content, but may normalize lexical syntax.
  const declaration=source.match(/^\uFEFF?\s*(<\?xml[\s\S]*?\?>)/)?.[1]??'';
  const serialized=serializer.serializeToString(doc);
  const result=(declaration ? declaration+'\n' : '')+serialized;
  if(parseXml(result).error)throw new Error('Formatting failed; the original was preserved.');
  return result;
}
