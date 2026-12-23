import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const script = html.match(/<script id="math">([\s\S]+?)<\/script>/)[1];
const { equation, altitude } = vm.runInNewContext(script + '\n({equation,altitude})');

test('equivalent equations are accepted with either side first', () => {
  for (const entry of ['h+8=17', '8+h=17', '17=h+8', '17-8=h', '8=17-h', 'h=17-8']) {
    // Number and letter tokens each represent an already squared term.
    assert.equal(equation(entry), true, entry);
  }
  for (const entry of ['h+16=17', 'h+17=8', '8+8=17', 'h=17+8', 'h+8', '17-h-8', '8=8', '']) {
    assert.equal(equation(entry), false, entry);
  }
});

test('the main altitude works in both directions with imprecise touch', () => {
  assert.ok(altitude([60,144],[300,144]));
  assert.ok(altitude([296,148],[63,143]));
  assert.equal(altitude([60,144],[300,218]), null);
  assert.equal(altitude([60,144],[60,144]), null);
  assert.equal(altitude([60,144],[300,16]), null);
});

test('the other two perpendiculars are legitimate constructions', () => {
  assert.ok(altitude([300,16],[194,215]));
  assert.ok(altitude([300,272],[194,73]));
});
