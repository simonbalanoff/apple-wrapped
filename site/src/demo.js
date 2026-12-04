// Deliberately fictional sample data. No real user's export is bundled.
const artists = ['Radiohead', 'Frank Ocean', 'Four Tet', 'Sade', 'Khruangbin', 'LCD Soundsystem'];
const songs = [
 ['Everything In Its Right Place','Radiohead',96,3],['Nights','Frank Ocean',84,8],['Two Thousand and Seventeen','Four Tet',77,6],['No Ordinary Love','Sade',69,10],['Texas Sun','Khruangbin',61,7],['Dance Yrself Clean','LCD Soundsystem',54,11],['Weird Fishes / Arpeggi','Radiohead',51,2],['Pink + White','Frank Ocean',48,5],['Baby','Four Tet',45,4],['The Sweetest Taboo','Sade',40,9],
];
const monthMinutes = [2800,3100,2400,3800,4100,3600,2900,4800,5200,6100,7200];
const catalog = songs.map(([name,artist,plays,peakMonth],index) => ({id:`sample-song-${index}`,rank:index+1,name,artist,plays,peakMonth,artwork:'',minutes:null,firstPlayed:`2026-02-${String(index+1).padStart(2,'0')}T12:00:00Z`,lastPlayed:'2026-11-27T18:00:00Z',genres:[],composer:'',durationMs:null,releaseDate:''}));
export const DEMO = {
 schemaVersion:1,year:2026,importedAt:'2026-12-03T00:00:00Z',demo:true,
 totals:{minutes:monthMinutes.reduce((sum,value)=>sum+value,0),songs:2804,artists:638,albums:312,genres:54},dailyAverage:126,
 streak:{days:61,start:'2026-03-02',end:'2026-05-01'},
 months:monthMinutes.map((minutes,index)=>({month:index+1,minutes,songs:240+index*27,artists:70+index*9,topArtist:{id:`sample-artist-${index%6}`,name:artists[index%6],artwork:''},topSong:catalog[index%catalog.length],topAlbum:{name:['In Rainbows','Blonde','New Energy','Love Deluxe'][index%4],artist:artists[index%6],artwork:''}})),
 topSongs:catalog,topArtists:artists.map((name,index)=>({id:`sample-artist-${index}`,rank:index+1,name,artist:'',artwork:'',minutes:4200-index*430,plays:810-index*80})),
 topAlbums:[],topGenres:[{name:'Alternative',minutes:10000},{name:'Electronic',minutes:7000},{name:'R&B',minutes:5000}],playlists:[],
 coverage:{monthlyNext:false,monthsReturned:11,note:'Fictional sample data for preview only.'}
};
