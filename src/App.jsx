import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/Engine.js';
import { sound } from './game/audio.js';
import { loadSave, writeSave } from './game/storage.js';
import { ANIMAL_MAP } from './game/animals.js';
import { ACHIEVEMENTS } from './game/achievements.js';
import { portraitURL } from './game/art.js';
import Hud from './components/Hud.jsx';
import Title from './components/Title.jsx';
import Result from './components/Result.jsx';
import Zukan from './components/Zukan.jsx';
import HowTo from './components/HowTo.jsx';

const INITIAL_HUD = { hearts: 3, height: 0, score: 0, combo: 0, mult: 1, fever: 0, feverOn: false, magnet: 0 };

export default function App() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const [screen, setScreen] = useState('title'); // title | play | result | zukan | howto
  const [returnTo, setReturnTo] = useState('title');
  const [hud, setHud] = useState(INITIAL_HUD);
  const [save, setSave] = useState(loadSave);
  const saveRef = useRef(save);
  const [result, setResult] = useState(null);
  const [paused, setPaused] = useState(false);
  const [banner, setBanner] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [flash, setFlash] = useState(0);
  const runFriends = useRef([]);

  const updateSave = useCallback((fn) => {
    const next = fn(saveRef.current);
    saveRef.current = next;
    writeSave(next);
    setSave(next);
  }, []);

  const showBanner = useCallback((text, kind) => {
    const id = Math.random();
    setBanner({ id, text, kind });
    setTimeout(() => setBanner((b) => (b && b.id === id ? null : b)), 1700);
  }, []);

  const handleEvent = useCallback((ev) => {
    switch (ev.type) {
      case 'rescue': {
        const isNew = !saveRef.current.collected[ev.id];
        if (isNew) runFriends.current.push(ev.id);
        updateSave((s) => ({ ...s, collected: { ...s.collected, [ev.id]: (s.collected[ev.id] || 0) + 1 } }));
        const tid = Math.random();
        setToasts((t) => [...t.slice(-1), { id: tid, animal: ev.id, isNew }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== tid)), 2400);
        break;
      }
      case 'fever':
        showBanner('FEVER!!', 'fever');
        break;
      case 'milestone':
        showBanner(`${ev.m}m とっぱ！`, 'milestone');
        break;
      case 'zone':
        setTimeout(() => showBanner(ev.name, 'zone'), 400);
        break;
      case 'hit':
        setFlash((f) => f + 1);
        break;
      case 'autopause':
        setPaused(true);
        break;
      case 'gameover': {
        const stats = ev.stats;
        const prev = saveRef.current;
        const newRecord = stats.score > prev.best;
        const next = {
          ...prev,
          best: Math.max(prev.best, stats.score),
          bestHeight: Math.max(prev.bestHeight, stats.height),
          plays: prev.plays + 1,
          totalCookies: prev.totalCookies + stats.cookies,
        };
        const newAchievements = ACHIEVEMENTS.filter((a) => !prev.achievements[a.id] && a.check(stats, next));
        next.achievements = { ...prev.achievements };
        newAchievements.forEach((a) => { next.achievements[a.id] = true; });
        updateSave(() => next);
        setResult({ stats, newRecord, newFriends: runFriends.current.slice(), newAchievements });
        setScreen('result');
        break;
      }
      default:
        break;
    }
  }, [showBanner, updateSave]);

  const eventRef = useRef(handleEvent);
  eventRef.current = handleEvent;

  useEffect(() => {
    const engine = new GameEngine(mountRef.current, {
      onHud: (h) => setHud(h),
      onEvent: (e) => eventRef.current(e),
    });
    engineRef.current = engine;
    window.__euca = engine; // デバッグ用フック
    engine.setCollected(Object.keys(saveRef.current.collected));
    sound.setMuted(saveRef.current.muted);
    return () => engine.destroy();
  }, []);

  const start = useCallback(() => {
    sound.init();
    sound.sfx('click');
    runFriends.current = [];
    setHud(INITIAL_HUD);
    setPaused(false);
    setToasts([]);
    setBanner(null);
    engineRef.current.setCollected(Object.keys(saveRef.current.collected));
    engineRef.current.start();
    setScreen('play');
  }, []);

  const toTitle = useCallback(() => {
    sound.init();
    sound.sfx('click');
    setPaused(false);
    engineRef.current.toAttract();
    setScreen('title');
  }, []);

  const openPanel = (name) => {
    sound.init();
    sound.sfx('click');
    setReturnTo(screen === 'result' ? 'result' : 'title');
    setScreen(name);
  };

  const pause = () => {
    engineRef.current.pause();
    setPaused(true);
  };
  const resume = () => {
    sound.init();
    engineRef.current.resume();
    setPaused(false);
  };

  const toggleMute = () => {
    const m = !saveRef.current.muted;
    sound.init();
    sound.setMuted(m);
    updateSave((s) => ({ ...s, muted: m }));
  };

  return (
    <div className="app">
      <div ref={mountRef} className={`stage ${screen === 'play' ? 'playing' : ''}`} />
      {flash > 0 && <div key={flash} className="hit-flash" />}
      {screen === 'play' && hud.feverOn && <div className="fever-frame" />}

      {screen === 'play' && <Hud hud={hud} onPause={pause} />}

      {screen === 'play' && banner && (
        <div key={banner.id} className={`banner banner-${banner.kind}`}>{banner.text}</div>
      )}
      {screen === 'play' && (
        <div className="toasts">
          {toasts.map((t) => (
            <div key={t.id} className="toast">
              <img src={portraitURL(t.animal)} alt="" />
              <div>
                <small>{t.isNew ? 'はじめて出会った！' : 'また会えた！'}</small>
                <b>{ANIMAL_MAP[t.animal].name}</b>
              </div>
              {t.isNew && <span className="tag-new">NEW</span>}
            </div>
          ))}
        </div>
      )}

      {screen === 'play' && paused && (
        <div className="screen pause-screen">
          <div className="pause-card">
            <h2>ひとやすみ</h2>
            <button className="hex-btn play-btn small" onClick={resume}><span>つづける</span></button>
            <div className="title-sub-btns">
              <button className="pill-btn" onClick={start}>↻ さいしょから</button>
              <button className="pill-btn" onClick={toTitle}>🏠 タイトル</button>
            </div>
            <button className="pill-btn ghost" onClick={toggleMute}>{save.muted ? '🔇 サウンドOFF' : '🔊 サウンドON'}</button>
          </div>
        </div>
      )}

      {screen === 'title' && (
        <Title
          save={save}
          onStart={start}
          onZukan={() => openPanel('zukan')}
          onHowTo={() => openPanel('howto')}
          muted={save.muted}
          onToggleMute={toggleMute}
        />
      )}
      {screen === 'result' && result && (
        <Result result={result} onRetry={start} onTitle={toTitle} onZukan={() => openPanel('zukan')} />
      )}
      {screen === 'zukan' && <Zukan save={save} onBack={() => setScreen(returnTo)} />}
      {screen === 'howto' && <HowTo onBack={() => setScreen(returnTo)} onStart={start} />}
    </div>
  );
}
