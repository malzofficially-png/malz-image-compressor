'use strict';
let photo,source,output,preview,version=0,delay;
const size=n=>n>1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB';
function refresh(){
  $('pct').textContent=$('quality').value+'%';
  clearTimeout(delay);$('save').disabled=true;
  if(!photo)return;
  const id=++version;
  if(!$('width').checkValidity()){$('status').textContent='Enter a width from 16 to 8192.';return;}
  $('status').textContent='Compressing…';
  delay=setTimeout(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=Math.min(Number($('width').value),photo.width);
    canvas.height=Math.max(1,Math.round(photo.height*canvas.width/photo.width));
    const ctx=canvas.getContext('2d');
    if($('format').value==='jpeg'){ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);}
    ctx.drawImage(photo,0,0,canvas.width,canvas.height);
    canvas.toBlob(blob=>{
      if(version!==id)return;
      if(!blob||blob.type!=='image/'+$('format').value){$('status').textContent='Format unavailable. Try JPEG.';return;}
      output=blob;URL.revokeObjectURL(preview);preview=URL.createObjectURL(blob);
      $('after').src=preview;$('result').textContent='Output · '+size(blob.size);
      const saved=Math.round(100-blob.size/source.size*100);
      $('status').textContent=canvas.width+' × '+canvas.height+' px · '+(saved>0?saved+'% smaller':'No reduction at this setting');
      $('save').disabled=false;
    },'image/'+$('format').value,Number($('quality').value)/100);
  },150);
}
async function loadFile(file){
  if(!file)return;
  clearTimeout(delay);const id=++version;
  photo?.close();photo=null;$('save').disabled=true;
  $('compare').hidden=true;$('prompt').hidden=false;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>25*1024**2){$('status').textContent='Choose a supported photo under 25 MB.';return;}
  $('status').textContent='Reading photo…';
  try{
    const bitmap=await createImageBitmap(file);
    if(id!==version){bitmap.close();return;}
    if(bitmap.width*bitmap.height>40000000||Math.max(bitmap.width,bitmap.height)>16000){bitmap.close();throw Error();}
    photo=bitmap;source=file;
    URL.revokeObjectURL($('before').src);
    $('before').src=URL.createObjectURL(file);
    $('original').textContent='Original · '+size(file.size);
    $('compare').hidden=false;$('prompt').hidden=true;refresh();
  }catch{$('status').textContent='Image unreadable or too large. Try another photo.';}
}
$('choose').onclick=()=>$('file').click();
$('file').onchange=()=>loadFile($('file').files[0]);
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over');};
$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');loadFile(e.dataTransfer.files[0]);};
$('width').oninput=$('quality').oninput=$('format').onchange=refresh;
$('save').onclick=()=>download(output,'compressed.'+$('format').value);
refresh();
