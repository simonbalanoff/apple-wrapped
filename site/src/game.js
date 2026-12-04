export function makeMystery(data, previousId = null, random = Math.random) {
 const songs = data.topSongs.filter(song => song.name && song.artist && Number.isFinite(song.plays));
 const unique = [...new Map(songs.map(song => [`${song.name}|${song.artist}`,song])).values()];
 if(unique.length < 4) return null;
 const pool = unique.slice(1,25).filter(song => song.id !== previousId);
 const answer = (pool.length ? pool : unique)[Math.floor(random()*(pool.length || unique.length))];
 const shuffle = values => {const copy=[...values];for(let index=copy.length-1;index>0;index--){const other=Math.floor(random()*(index+1));[copy[index],copy[other]]=[copy[other],copy[index]];}return copy;};
 const decoys = shuffle(unique.filter(song=>song!==answer)).slice(0,3);
 return {answer,choices:shuffle([answer,...decoys]),guesses:0,done:false};
}
