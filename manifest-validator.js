/* Manifest validation, independent of export formatting. */
const ManifestValidator = (() => {
 const text = v => String(v ?? '').trim();
 function location(raw, candidates) {
   if(text(raw)) return {code:text(raw)};
   const codes=[...new Set(candidates.map(text).filter(Boolean))];
   return codes.length===1 ? {code:codes[0]} : {error:codes.length?'卸存地有多個可能設定':'卸存地未設定'};
 }
 function number(v, integer) {
   const s=text(v); if(!s) return '';
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!Number.isFinite(Number(s))) return '包含非數字字元';
   if(Number(s)<0) return '為負數';
   if(integer&&!Number.isInteger(Number(s))) return '不是整數';
   return '';
 }
 function checksum(s) {
   if(!/^[A-Z]{4}\d{7}$/.test(s)) return false;
   let n=0; for(let i=0;i<10;i++){let v=Number(s[i]);if(i<4){v=s.charCodeAt(i)-55;v+=Math.floor((v-1)/10);} n+=v*2**i;}
   return (n%11)%10===Number(s[10]);
 }
 function totals(rows){return [new Set(rows.map(r=>text(r.trackNo).toUpperCase()).filter(Boolean)).size, rows.reduce((s,r)=>s+Number(r.pieces||0),0),rows.reduce((s,r)=>s+Number(r.weight||0),0)];}
 return {text,location,number,checksum,totals};
})();
