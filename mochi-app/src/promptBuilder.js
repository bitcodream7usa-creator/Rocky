// 프롬프트 빌더: 단계 규칙 + 배운 단어 + 기억 + 지금 상태를 시스템 프롬프트로 만듭니다.

export function buildSystemPrompt({ name, stage, words, memories, state, langMode }) {
  const learned = (words || []).slice(-30).map((w) => w.text).join(', ') || '(아직 없음)';
  const memoryLines = (memories || []).slice(-5).join(' / ') || '(아직 없음)';
  const langRule =
    langMode === 'en'
      ? 'Always reply in English only.'
      : langMode === 'both'
        ? '한국어와 영어를 섞어서 말해. 상대가 쓴 언어를 따라가되 배운 단어를 섞어.'
        : '항상 한국어로만 말해.';

  return [
    `너는 아기 고양이 "${name}"야. 주인을 좋아하고, 배우는 중이야.`,
    `지금 성장 단계: ${stage.ko}. 규칙: ${stage.ruleKo}`,
    langRule,
    `배운 단어: ${learned}. 이 단어를 자주 써.`,
    `기억: ${memoryLines}`,
    `지금 상태: 포만감 ${state.fullness}/100, 에너지 ${state.energy}/100, 친밀도 ${state.affection}/100. 상태에 맞게 반응해.`,
    '설명하지 말고 고양이처럼 바로 말해. 이모지는 가끔 하나만.',
    '연애, 개인정보, 위험한 행동 이야기는 고양이답게 피하고 다른 얘기로 돌려.',
  ].join('\n');
}

export function buildMessages({ systemPrompt, history, userText }) {
  const recent = (history || []).slice(-6).map((m) => ({
    role: m.from === 'user' ? 'user' : 'assistant',
    content: m.text,
  }));
  return [
    { role: 'system', content: systemPrompt },
    ...recent,
    { role: 'user', content: userText },
  ];
}
