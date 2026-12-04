export async function saveLineup(data){
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('Image export is unavailable in this browser.');
 ctx.fillStyle='#d6fa52';ctx.fillRect(0,0,1080,1350);ctx.strokeStyle='#bddc48';for(let radius=140;radius<900;radius+=45){ctx.beginPath();ctx.arc(540,650,radius,0,Math.PI*2);ctx.stroke();}
 ctx.fillStyle='#141414';ctx.textAlign='center';ctx.font='bold 24px sans-serif';ctx.fillText('APPLE WRAPPED PRESENTS',540,100);ctx.font='bold 100px sans-serif';ctx.fillText(`YOUR ${data.year}`,540,240);ctx.fillText('APPLE WRAPPED',540,345);
 let y=480;for(const [index,artist]of data.topArtists.filter(item=>item.name).slice(0,7).entries()){let size=index===0?58:38;do{ctx.font=`bold ${size}px sans-serif`;if(ctx.measureText(artist.name).width<=900)break;size-=2;}while(size>18);ctx.fillText(artist.name,540,y);y+=index===0?110:85;}
 ctx.font='24px sans-serif';ctx.fillText(`${new Intl.NumberFormat('en-US').format(data.totals.minutes)} MINUTES · YOUR YEAR. YOUR FESTIVAL.`,540,1230);ctx.font='bold 36px sans-serif';ctx.fillText(data.demo?'Apple Wrapped / SAMPLE DATA':'Apple Wrapped',540,1300);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('Could not create the image. Please try again.');
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`my-apple-wrapped-${data.year}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
}
