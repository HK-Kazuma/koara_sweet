import React from 'react';
import { ANIMALS } from '../game/animals.js';
import { Sprig, HexCookie } from './Icons.jsx';

export default function Title({ save, onStart, onZukan, onHowTo, muted, onToggleMute }) {
  const found = ANIMALS.filter((a) => save.collected[a.id]).length;
  return (
    <div className="screen title-screen">
      <Sprig className="sprig sprig-tl" />
      <Sprig className="sprig sprig-tr" flip />
      <button className="mute-btn" onClick={onToggleMute} aria-label="サウンド切替">
        {muted ? '🔇' : '🔊'}
      </button>
      <div className="logo">
        <div className="logo-sub">EUCALYPTUS HEXA CLIMB</div>
        <div className="logo-main">ユーカリ</div>
        <div className="logo-ribbon">
          <span>ヘキサクライム</span>
        </div>
        <div className="logo-tag">コアラのユーカと、六角の木をどこまでも！</div>
      </div>

      <div className="title-bottom">
        <div className="title-records">
          <div><small>ベスト</small><b>{save.best.toLocaleString()}</b></div>
          <div><small>最高到達</small><b>{save.bestHeight}m</b></div>
          <div><small>なかま</small><b>{found}/{ANIMALS.length}</b></div>
        </div>
        <button className="hex-btn play-btn" onClick={onStart}>
          <HexCookie size={30} />
          <span>あそぶ</span>
        </button>
        <div className="title-sub-btns">
          <button className="pill-btn" onClick={onZukan}>📖 ずかん</button>
          <button className="pill-btn" onClick={onHowTo}>❓ あそびかた</button>
        </div>
      </div>
    </div>
  );
}
