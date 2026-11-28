import React, { useEffect, useState } from 'react';
import { Heart, HexCookie, Leaf } from './Icons.jsx';

export default function Hud({ hud, onPause }) {
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 4200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-hearts">
          {[0, 1, 2].map((i) => (
            <span key={i} className={i < hud.hearts ? 'heart-on' : 'heart-off'}>
              <Heart size={24} on={i < hud.hearts} />
            </span>
          ))}
        </div>
        <div className="hud-height">
          <span className="hud-height-num">{hud.height}</span>
          <span className="hud-height-unit">m</span>
        </div>
        <button className="hud-pause" onClick={onPause} aria-label="一時停止">
          <span />
          <span />
        </button>
      </div>
      <div className="hud-second">
        <div className="hud-score">SCORE <b>{hud.score.toLocaleString()}</b></div>
        {hud.magnet > 0 && (
          <div className="hud-magnet" style={{ '--p': hud.magnet }}>
            <Leaf size={18} />
          </div>
        )}
      </div>
      <div className={`hud-fever ${hud.feverOn ? 'on' : ''} ${hud.fever >= 0.85 && !hud.feverOn ? 'ready' : ''}`}>
        <HexCookie size={22} />
        <div className="hud-fever-bar">
          <div className="hud-fever-fill" style={{ transform: `scaleX(${hud.fever})` }} />
          <span>{hud.feverOn ? 'FEVER!!' : 'フィーバー'}</span>
        </div>
      </div>
      {hud.combo >= 3 && (
        <div className="hud-combo" key={Math.floor(hud.combo / 10)}>
          <b>{hud.combo}</b>
          <span>COMBO</span>
          {hud.mult > 1 && <em>×{hud.mult}</em>}
        </div>
      )}
      {hint && (
        <div className="hud-hint">
          <div className="hint-side left">◀<small>タップ</small></div>
          <div className="hint-center">左右タップ / スワイプで<br />となりの面へ移動！</div>
          <div className="hint-side right">▶<small>タップ</small></div>
        </div>
      )}
    </div>
  );
}
