import React, { useEffect, useState } from 'react';
import { ANIMAL_MAP } from '../game/animals.js';
import { portraitURL } from '../game/art.js';

function useCountUp(target, ms = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export default function Result({ result, onRetry, onTitle, onZukan }) {
  const { stats, newRecord, newFriends, newAchievements } = result;
  const score = useCountUp(stats.score);
  const uniq = [...new Set(stats.rescued)];
  return (
    <div className="screen result-screen">
      <div className="result-card">
        <div className="result-head">おっこちた！</div>
        <div className="result-score-label">SCORE</div>
        <div className="result-score">{score.toLocaleString()}</div>
        {newRecord && <div className="badge-new">NEW RECORD!</div>}
        <div className="result-stats">
          <div><small>高さ</small><b>{stats.height}m</b></div>
          <div><small>ビスケット</small><b>{stats.cookies}</b></div>
          <div><small>最大コンボ</small><b>{stats.maxCombo}</b></div>
          <div><small>なかま</small><b>{stats.rescued.length}</b></div>
        </div>
        {uniq.length > 0 && (
          <div className="result-friends">
            {uniq.map((id) => (
              <div key={id} className="result-friend">
                <img src={portraitURL(id)} alt={ANIMAL_MAP[id].name} />
                {newFriends.includes(id) && <span className="tag-new">NEW</span>}
                <small>{ANIMAL_MAP[id].name}</small>
              </div>
            ))}
          </div>
        )}
        {newAchievements.length > 0 && (
          <div className="result-ach">
            <div className="result-ach-title">じっせき解除！</div>
            <div className="result-ach-grid">
              {newAchievements.map((a, i) => (
                <div key={a.id} className="ach-unlock" style={{ animationDelay: `${0.3 + i * 0.08}s` }}>
                  <span className="ach-icon">{a.icon}</span>
                  <b>{a.name}</b>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="result-btns">
          <button className="hex-btn retry-btn" onClick={onRetry}>もういちど</button>
          <div className="title-sub-btns">
            <button className="pill-btn" onClick={onZukan}>📖 ずかん</button>
            <button className="pill-btn" onClick={onTitle}>🏠 タイトル</button>
          </div>
        </div>
      </div>
    </div>
  );
}
