import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Pressable, SafeAreaView, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import { stageForXp, fallbackReply, detectLang } from './src/growthEngine';
import { buildSystemPrompt, buildMessages } from './src/promptBuilder';
import { START_MODEL } from './src/modelConfig';
import { isModelInstalled, downloadModel, modelPath } from './src/modelManager';
import { loadModel, generateReply, isModelLoaded } from './src/llm';

const SAVE_PATH = `${FileSystem.documentDirectory}mochi-state.json`;
const DEFAULT_STATE = {
  name: '모찌', xp: 0, affection: 20, fullness: 60, energy: 80,
  langMode: 'both', voiceOn: true, words: [], messages: [], memories: [],
  lastSpeech: '냐앙…',
};

export default function App() {
  const [pet, setPet] = useState(DEFAULT_STATE);
  const [input, setInput] = useState('');
  const [wordInput, setWordInput] = useState('');
  const [modelStatus, setModelStatus] = useState('확인 중…');
  const [progress, setProgress] = useState(null);
  const [thinking, setThinking] = useState(false);
  const loadedRef = useRef(false);

  const stage = stageForXp(pet.xp);

  useEffect(() => {
    (async () => {
      try {
        const raw = await FileSystem.readAsStringAsync(SAVE_PATH);
        setPet({ ...DEFAULT_STATE, ...JSON.parse(raw) });
      } catch { /* 첫 실행 */ }
      loadedRef.current = true;
      if (await isModelInstalled(START_MODEL)) {
        setModelStatus('두뇌 설치됨 · 불러오는 중…');
        try {
          await loadModel(START_MODEL, modelPath(START_MODEL));
          setModelStatus('두뇌 준비 완료 (온디바이스 LLM)');
        } catch (e) {
          setModelStatus(`두뇌 로드 실패: ${e.message} · 규칙 모드로 동작 중`);
        }
      } else {
        setModelStatus('두뇌 없음 · 규칙 모드 (다운로드하면 진짜 LLM이 됩니다)');
      }
    })();
  }, []);

  useEffect(() => {
    if (loadedRef.current) {
      FileSystem.writeAsStringAsync(SAVE_PATH, JSON.stringify(pet)).catch(() => {});
    }
  }, [pet]);

  function speak(text, langMode) {
    setPet((p) => ({ ...p, lastSpeech: text }));
    if (!pet.voiceOn) return;
    const lang = langMode === 'en' || detectLang(text) === 'en' ? 'en-US' : 'ko-KR';
    Speech.stop();
    Speech.speak(text, {
      language: lang,
      pitch: lang === 'en-US' ? 1.25 - (stage.id - 1) * 0.05 : 1.6 - (stage.id - 1) * 0.12,
      rate: lang === 'en-US' ? 0.95 : 0.85,
    });
  }

  async function reply(userText, action) {
    const next = {
      ...pet,
      messages: [...pet.messages, { from: 'user', text: userText }].slice(-50),
    };
    setPet(next);
    setThinking(true);
    let text = null;
    if (isModelLoaded()) {
      try {
        text = await generateReply({
          stage,
          messages: buildMessages({
            systemPrompt: buildSystemPrompt({
              name: pet.name, stage, words: pet.words,
              memories: pet.memories, state: pet, langMode: pet.langMode,
            }),
            history: next.messages,
            userText,
          }),
        });
      } catch { text = null; }
    }
    if (!text) {
      text = fallbackReply({ stage, words: pet.words, langMode: pet.langMode, action });
    }
    setThinking(false);
    setPet((p) => ({
      ...p,
      messages: [...p.messages, { from: 'pet', text }].slice(-50),
    }));
    speak(text, pet.langMode);
  }

  const lastPetRef = useRef(0);
  function petCat() {
    const now = Date.now();
    const tooFast = now - lastPetRef.current < 400;
    lastPetRef.current = now;
    if (tooFast) {
      speak(pet.langMode === 'en' ? 'Gentle, please…' : '살살 해줘…', pet.langMode);
      return;
    }
    setPet((p) => ({
      ...p,
      affection: clamp(p.affection + 2),
      xp: p.xp + 2,
    }));
    const lines = pet.langMode === 'en'
      ? ['Purr… I love it 💗', 'Hehe, that tickles 💗', 'More, please 💗']
      : ['골골… 좋아 💗', '헤헤 간지러워 💗', '더 해줘 💗'];
    speak(lines[Math.floor(Math.random() * lines.length)], pet.langMode);
  }

  function care(action) {
    const delta = {
      feed: { fullness: 25, affection: 3, xp: 8, text: '밥 줬어' },
      play: { energy: -10, affection: 5, xp: 10, text: '같이 놀자' },
      sleep: { energy: 40, xp: 5, text: '잘 자' },
    }[action];
    setPet((p) => ({
      ...p,
      fullness: clamp(p.fullness + (delta.fullness || 0)),
      energy: clamp(p.energy + (delta.energy || 0)),
      affection: clamp(p.affection + (delta.affection || 0)),
      xp: p.xp + delta.xp,
    }));
    reply(delta.text, action);
  }

  function teach() {
    const word = wordInput.trim();
    if (!word) return;
    setWordInput('');
    setPet((p) => ({
      ...p,
      xp: p.xp + 15,
      words: [...p.words, { text: word, lang: detectLang(word) }],
    }));
    reply(`새 단어 가르쳐줄게: ${word}`, 'teach');
  }

  async function installBrain() {
    setProgress(0);
    setModelStatus('두뇌 다운로드 중… Wi-Fi 권장 (약 0.8GB)');
    try {
      const path = await downloadModel(START_MODEL, setProgress);
      setModelStatus('다운로드 완료 · 불러오는 중…');
      await loadModel(START_MODEL, path);
      setModelStatus('두뇌 준비 완료 (온디바이스 LLM)');
      speak('머리가 맑아졌어!', pet.langMode);
    } catch (e) {
      setModelStatus(`다운로드 실패: ${e.message}`);
    } finally {
      setProgress(null);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.langRow}>
          {[['ko', '한국어'], ['en', 'English'], ['both', '둘 다']].map(([mode, label]) => (
            <Pressable
              key={mode}
              style={[styles.chip, pet.langMode === mode && styles.chipOn]}
              onPress={() => setPet((p) => ({ ...p, langMode: mode }))}
            >
              <Text>{label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable onPress={petCat} hitSlop={24}>
          <Text style={[styles.cat, { fontSize: CAT_VISUAL[stage.id].size }]}>
            {CAT_VISUAL[stage.id].emoji}
          </Text>
        </Pressable>
        <Text style={styles.accessory}>
          {CAT_VISUAL[stage.id].label} · {pet.langMode === 'en' ? 'tap to pet me' : '눌러서 쓰다듬어줘'}
        </Text>
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>{thinking ? '생각 중…' : pet.lastSpeech}</Text>
        </View>
        <Text style={styles.meta}>
          {pet.name} · {stage.ko} · XP {pet.xp} · 친밀도 {pet.affection} · 포만감 {pet.fullness} · 에너지 {pet.energy}
        </Text>
        <Text style={styles.modelStatus}>{modelStatus}</Text>
        {progress !== null && (
          <Text style={styles.modelStatus}>{Math.round(progress * 100)}% 받는 중…</Text>
        )}
        {!isModelLoaded() && progress === null && (
          <Pressable style={styles.brainBtn} onPress={installBrain}>
            <Text style={styles.brainBtnText}>🧠 두뇌 다운로드 (0.8B, 약 0.8GB)</Text>
          </Pressable>
        )}

        <View style={styles.row}>
          <Pressable style={styles.btn} onPress={() => care('feed')}><Text>🍚 먹이</Text></Pressable>
          <Pressable style={styles.btn} onPress={() => care('play')}><Text>🧶 놀기</Text></Pressable>
          <Pressable style={styles.btn} onPress={() => care('sleep')}><Text>😴 재우기</Text></Pressable>
          <Pressable
            style={styles.btn}
            onPress={() => setPet((p) => ({ ...p, voiceOn: !p.voiceOn }))}
          >
            <Text>{pet.voiceOn ? '🔊 목소리' : '🔇 목소리'}</Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <TextInput
            style={styles.input} value={wordInput} onChangeText={setWordInput}
            placeholder="가르칠 단어 (예: 사랑 / yummy)" onSubmitEditing={teach}
          />
          <Pressable style={styles.btn} onPress={teach}><Text>가르치기</Text></Pressable>
        </View>
        <View style={styles.row}>
          <TextInput
            style={styles.input} value={input} onChangeText={setInput}
            placeholder="모찌에게 말 걸기"
            onSubmitEditing={() => { if (input.trim()) { reply(input.trim()); setInput(''); } }}
          />
          <Pressable
            style={styles.btn}
            onPress={() => { if (input.trim()) { reply(input.trim()); setInput(''); } }}
          >
            <Text>보내기</Text>
          </Pressable>
        </View>

        <Text style={styles.section}>단어장 ({pet.words.length})</Text>
        <Text>{pet.words.map((w) => w.text).join(' · ') || '아직 배운 단어가 없어요'}</Text>
        {thinking && <ActivityIndicator style={{ marginTop: 12 }} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function clamp(v) { return Math.max(0, Math.min(100, v)); }

// 몸도 같이 자랍니다: 단계마다 크기와 소품이 달라집니다.
const CAT_VISUAL = {
  1: { emoji: '🐱', size: 64, label: '아주 작은 아기' },
  2: { emoji: '🐱🎀', size: 80, label: '리본 단 아기' },
  3: { emoji: '🐱🧣', size: 96, label: '목도리 두른 어린이' },
  4: { emoji: '🐈🔔', size: 112, label: '방울 목걸이 청소년' },
  5: { emoji: '🐈👑', size: 128, label: '왕관 쓴 어른 고양이' },
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff7ec' },
  body: { padding: 20, alignItems: 'center' },
  langRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#eee' },
  chipOn: { backgroundColor: '#ffd9a0' },
  cat: { fontSize: 96 },
  accessory: { color: '#999', fontSize: 13 },
  bubble: { backgroundColor: '#fff', borderRadius: 18, padding: 16, marginVertical: 12, maxWidth: 340 },
  bubbleText: { fontSize: 20, textAlign: 'center' },
  meta: { color: '#666', marginBottom: 4 },
  modelStatus: { color: '#888', fontSize: 13, marginBottom: 8, textAlign: 'center' },
  brainBtn: { backgroundColor: '#ffb84d', borderRadius: 14, padding: 14, marginVertical: 8 },
  brainBtnText: { fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8, marginVertical: 6, alignItems: 'center' },
  btn: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minWidth: 200 },
  section: { fontWeight: '700', marginTop: 16, marginBottom: 6 },
});
