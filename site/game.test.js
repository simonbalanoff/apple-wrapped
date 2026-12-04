import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeMystery} from './src/game.js';
import {DEMO} from './src/demo.js';
test('builds four distinct choices with exactly one correct answer',()=>{const game=makeMystery(DEMO,null,()=>0.4);assert.equal(game.choices.length,4);assert.equal(new Set(game.choices.map(song=>song.id)).size,4);assert.equal(game.choices.filter(song=>song.id===game.answer.id).length,1);assert.notEqual(game.answer.id,DEMO.topSongs[0].id);});
test('avoids an immediate repeat and handles insufficient data',()=>{const a=makeMystery(DEMO,null,()=>0);const b=makeMystery(DEMO,a.answer.id,()=>0);assert.notEqual(a.answer.id,b.answer.id);assert.equal(makeMystery({topSongs:[]}),null);});
