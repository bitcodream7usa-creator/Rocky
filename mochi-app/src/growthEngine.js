// 성장 엔진: LLM이 똑똑해도 단계에 맞게 말하도록 제한하는 규칙 모음.
// 실제 앱에서는 이 규칙이 시스템 프롬프트와 토큰 제한으로 번역됩니다.

export const STAGES = [
  { id: 1, ko: '옹알이', en: 'Babbling', xp: 0, maxTokens: 8,
    ruleKo: '소리와 배운 단어 하나만 말해. 문장을 만들지 마.',
    ruleEn: 'Only make sounds and say one learned word. No sentences.' },
  { id: 2, ko: '단어', en: 'Words', xp: 50, maxTokens: 16,
    ruleKo: '배운 단어 위주로 한두 단어만 말해.',
    ruleEn: 'Say only one or two words, mostly learned words.' },
  { id: 3, ko: '두 단어 조합', en: 'Two words', xp: 150, maxTokens: 24,
    ruleKo: '두 단어를 이어서 짧게 말해. 예: "사랑 yummy!"',
    ruleEn: 'Combine two words into a short phrase.' },
  { id: 4, ko: '짧은 문장', en: 'Short sentences', xp: 350, maxTokens: 40,
    ruleKo: '짧은 문장 하나로 말하고, 가끔 질문해.',
    ruleEn: 'Speak in one short sentence, sometimes ask a question.' },
  { id: 5, ko: '친구', en: 'Friend', xp: 700, maxTokens: 80,
    ruleKo: '두세 문장으로 말하고 지난 일을 기억해서 언급해.',
    ruleEn: 'Speak in two or three sentences and mention things you remember.' },
];

export function stageForXp(xp) {
  let stage = STAGES[0];
  for (const s of STAGES) if (xp >= s.xp) stage = s;
  return stage;
}

export function detectLang(text) {
  return /[가-힣]/.test(text || '') ? 'ko' : 'en';
}

// 모델 출력 후처리: 단계별 길이를 넘으면 자르고, 이상하면 null(폴백 사용)
export function cleanReply(text, stage) {
  if (!text) return null;
  let out = String(text)
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<\|[^|]*\|>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!out) return null;
  const maxChars = stage.maxTokens * 4;
  if (out.length > maxChars) out = out.slice(0, maxChars).trim();
  // 같은 단어 반복 폭주 방지
  const words = out.split(' ');
  if (words.length > 6 && new Set(words).size <= 2) return null;
  return out;
}

// 모델이 없거나 실패했을 때 쓰는 규칙 기반 폴백 (프로토타입 방식)
export function fallbackReply({ stage, words, langMode, action }) {
  const learned = (words || []).map((w) => w.text);
  const pick = learned.length
    ? learned[Math.floor(Math.random() * learned.length)]
    : null;
  const en = langMode === 'en';
  if (stage.id <= 2) {
    if (pick) return stage.id === 1 ? `${pick}… ${pick}!` : `${pick}!`;
    return en ? 'Meow…' : '냐앙…';
  }
  if (action === 'feed') return en ? 'Yummy! Thank you!' : '맛있어! 고마워!';
  if (action === 'play') return en ? 'Fun! Again!' : '신나! 또 해줘!';
  if (pick) return en ? `I like ${pick}!` : `나 ${pick} 좋아!`;
  return en ? 'I like being with you.' : '같이 있어서 좋아.';
}
