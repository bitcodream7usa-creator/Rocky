import { test } from 'node:test';
import assert from 'node:assert';
import { stageForXp, cleanReply, fallbackReply, STAGES } from './growthEngine.js';
import { buildSystemPrompt, buildMessages } from './promptBuilder.js';

test('stage grows with xp', () => {
  assert.equal(stageForXp(0).id, 1);
  assert.equal(stageForXp(160).id, 3);
  assert.equal(stageForXp(9999).id, 5);
});

test('cleanReply strips think tags and truncates', () => {
  assert.equal(cleanReply('<think>secret</think>냐앙!', STAGES[0]), '냐앙!');
  assert.equal(cleanReply('', STAGES[0]), null);
  assert.ok(cleanReply('가'.repeat(200), STAGES[0]).length <= 32);
});

test('fallback uses learned words when young', () => {
  const out = fallbackReply({
    stage: STAGES[1], words: [{ text: '사랑' }], langMode: 'ko',
  });
  assert.equal(out, '사랑!');
});

test('prompt includes stage rule, words and language', () => {
  const prompt = buildSystemPrompt({
    name: '모찌', stage: STAGES[2], words: [{ text: 'yummy' }],
    memories: [], state: { fullness: 50, energy: 50, affection: 50 },
    langMode: 'both',
  });
  assert.match(prompt, /두 단어 조합/);
  assert.match(prompt, /yummy/);
  const msgs = buildMessages({ systemPrompt: prompt, history: [], userText: '안녕' });
  assert.equal(msgs[0].role, 'system');
  assert.equal(msgs.at(-1).content, '안녕');
});
