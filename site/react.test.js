import {after,before,test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {DEMO} from './src/demo.js';
let server,App;
before(async()=>{
 server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'});
 App=(await server.ssrLoadModule('/src/App.jsx')).default;
});
after(async()=>{await server?.close();});
test('React renders a local landing page with the companion setup flow',()=>{
 const html=renderToStaticMarkup(React.createElement(App));
 assert.match(html,/Apple Wrapped/);assert.match(html,/Connect Apple Music/);assert.match(html,/apple-wrapped-companion.zip/);assert.doesNotMatch(html,/chatgpt\.site/i);
});
test('React renders the complete sample recap and personal game',()=>{
 const html=renderToStaticMarkup(React.createElement(App,{initialData:DEMO}));
 assert.match(html,/SAMPLE DATA/);assert.match(html,/46,000/);assert.equal((html.match(/role="tab"/g)||[]).length,11);assert.equal((html.match(/class="game-answer /g)||[]).length,4);assert.match(html,/61 days/);assert.match(html,/Save my lineup/);
});
test('a real-shaped import is rendered without the fictional sample label',()=>{
 const html=renderToStaticMarkup(React.createElement(App,{initialData:{...DEMO,demo:false}}));
 assert.doesNotMatch(html,/>SAMPLE DATA</);assert.match(html,/11 released monthly summaries/);assert.match(html,/Forget my data/);
});
