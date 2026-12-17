export async function readLogoFile(file: File): Promise<string> {
  if (file.size>500000 || !['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)) throw new Error('Choose PNG, JPEG, WebP or a simple SVG below 500 KB.');
  let blob: Blob=file;
  if (file.type==='image/svg+xml') {
    const text=await file.text();
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('SVG declarations are not supported. Use a PNG instead.');
    const doc=new DOMParser().parseFromString(text,'image/svg+xml');
    const elements=Array.from(doc.querySelectorAll('*'));
    const allowed=new Set(['svg','g','path','circle','ellipse','line','polyline','polygon','rect','text','tspan','defs','linearGradient','radialGradient','stop','clipPath','mask','title','desc']);
    if (doc.querySelector('parsererror') || doc.documentElement.localName!=='svg' || elements.length>2000) throw new Error('Invalid or overly complex SVG.');
    for (const node of elements) {
      if (!allowed.has(node.localName)) throw new Error('SVG contains unsupported active or external content.');
      for (const attr of Array.from(node.attributes)) {
        if (/^on|href|style/i.test(attr.localName) || /(?:javascript:|data:|https?:|\/\/)/i.test(attr.value) && !attr.name.startsWith('xmlns') || /url\((?!#[a-z0-9_-]+\))/i.test(attr.value)) throw new Error('SVG links, scripts and external styles are not allowed.');
      }
    }
    blob=new Blob([new XMLSerializer().serializeToString(doc.documentElement)],{type:'image/svg+xml'});
  }
  const url=URL.createObjectURL(blob);
  try {
    const img=new Image(); img.src=url; await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('Logo dimensions are invalid.');
    const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas'); canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d'); if (!ctx) throw new Error('Could not prepare logo.'); ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
