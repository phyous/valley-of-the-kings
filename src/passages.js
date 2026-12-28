// Each segment corresponds to a particular region in the reading index.
// Provide the connected sense in English and locate this group within it.
// Keep gaps and disputed endings visible. Never bridge a gap by guessing.
export function passages(id,rows){
  const linked=new Map()
  function line(indices,sentence){
    const parts=sentence.split('|')
    if(indices.length!==parts.length)throw Error('Check the passage '+sentence)
    const chain=indices.map(index=>rows[index])
    indices.forEach((index,i)=>{
      if(!rows[index])throw Error('Missing inscription '+index)
      linked.set(rows[index],{parts,i,chain})
    })
  }
  if(id==='kv62'){
    line([0,1,2,3,4,5,6],'Words of the courtiers|and nobles of the royal household|who draw|the Osiris,|the king, lord of the Two Lands,|Nebkheperure,|to the West.')
    line([7,9,10],'They say in these words,|“O Nebkheperure,|come in peace!”')
    line([13,14,15,16],'The good god, lord of the Two Lands,|Nebkheperure,|given life forever,|for all eternity.')
    line([22,23,24,25,26,27,28,29,30],'The good god,|lord of the Two Lands,|master of rituals,|king of Upper and Lower Egypt,|Kheperkheperure,|son of Re,|Ay, Father of the God,|given life like Re|forever and ever.')
    line([31,32,33,34,35,36,37],'The good god, lord of the Two Lands,|lord of appearances,|king of Upper and Lower Egypt,|Nebkheperure,|son of Re,|Tutankhamun, ruler of Thebes,|given life forever.')
    line([39,40,41,42],'Lord of the Two Lands,|Nebkheperure,|given life|forever and ever.')
    line([43,44,45,46],'Nut, lady of the sky, ruler of the gods,|greets the one she bore.|May she give life and health|to your nose, that you may live forever.')
    line([55,56,57,58,59],'The good god,|lord of the Two Lands, lord of crowns,|Nebkheperure,|given life|forever and ever.')
    line([60,61,62],'Osiris,|foremost of the West,|the great god.')
    line([88,89,90],'Hathor, the House of Horus,|lady of the sky,|foremost in the western cemetery.')
    line([93,94,95,96],'The good god,|Nebkheperure,|given life|forever and ever.')
    line([99,100,101],'Anubis,|foremost of the West,|the great god, lord of the sky.')
    line([103,104],'Isis, lady of the sky,|greets the one she bore.')
  }
  if(id==='kv9'){
    line([0,1,2,3,4],'King of Upper and Lower Egypt,|lord of the Two Lands,|Lord of Maat like Re, beloved of Amun.|Son of Re,|lord of appearances …')
    line([5,6],'King of Upper and Lower Egypt,|lord of the Two Lands …')
    line([8,9],'Son of Re,|lord of appearances …')
    line([12,13,10,11],'Lord of the Two Lands,|Lord of Maat like Re, beloved of Amun.|Lord of appearances,|Ramesses, Amun is his strength.')
    line([14,15,16,17],'Lord of the Two Lands,|Nebmaatre Meryamun.|Lord of appearances,|Ramesses, Amun is his strength.')
    line([20,215,21,22,23,24],'King of Upper and Lower Egypt,|lord of the Two Lands,|Nebmaatre Meryamun.|Son of Re,|lord of appearances,|Ramesses, Amun is his strength.')
    line([25,26,27],'Son of Re,|lord of appearances,|Ramesses, Amun is his strength.')
    line([28,29,30],'King of Upper and Lower Egypt,|lord of the Two Lands,|Lord of Maat like Re, beloved of Amun.')
    line([31,32,33,34],'Lord of appearances,|Ramesses, Amun is his strength.|Lord of the Two Lands,|Nebmaatre Meryamun.')
    line([35,36,37,38],'Lord of the Two Lands,|Nebmaatre Meryamun.|Lord of appearances,|Ramesses, divine ruler of Heliopolis.')
    for(const i of [39,44,47,54,56])line([i,i+1],'Words spoken by|'+rows[i+1][6]+' …')
    for(const [a,b,c,d,e] of [[74,73,72,71,70],[76,77,78,79,80],[85,84,83,82,81],[87,88,89,90,91]]){
      line([a,b,c,d,e],'King of Upper and Lower Egypt,|lord of the Two Lands,|'+rows[c][6]+'.|Son of Re,|'+rows[e][6]+'.')
    }
    for(const i of [92,100,103,108,113]){
      const list=[i,i+1,i+2]
      if(i===92)list.push(95)
      line(list,list.map((j,n)=>rows[j][6]+(n===0||n===list.length-1?'.':',')).join('|'))
    }
    line([158,159,160],'Januarius PP.|I saw and marvelled at|this place.')
    line([320,321],'King of Upper and Lower Egypt,|lord of the Two Lands …')
  }
  if(id==='kv17'){
    for(const [i,row] of rows.entries()){
      if(row[6]!=='Son of Ra')continue
      const king=rows.findIndex(r=>r[0]===row[0]&&r[6]==='Seti, beloved of Ptah')
      if(king>=0)line([i,king],'Son of Ra,|Seti, beloved of Ptah.')
    }
    line([40,41,43,45],'Isis,|mother of the god,|the great one,|lady of the sky.')
    line([29,34],'Neith,|the great one.')
  }
  return linked
}
