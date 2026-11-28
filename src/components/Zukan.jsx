import React, { useState } from 'react';
import { ANIMALS } from '../game/animals.js';
import { ACHIEVEMENTS } from '../game/achievements.js';
import { portraitURL } from '../game/art.js';

const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export default function Zukan({ save, onBack }) {
  const [tab, setTab] = useState('zukan');
  const [sel, setSel] = useState(null);
  const found = ANIMALS.filter((a) => save.collected[a.id]).length;
  const achCount = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;

  return (
    <div className="screen panel-screen">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack} aria-label="もどる">‹</button>
        <h2>{tab === 'zukan' ? '固有種ずかん' : 'じっせき'}</h2>
        <span className="panel-count">{tab === 'zukan' ? `${found}/${ANIMALS.length}` : `${achCount}/${ACHIEVEMENTS.length}`}</span>
      </div>
      <div className="tabs">
        <button className={tab === 'zukan' ? 'on' : ''} onClick={() => setTab('zukan')}>ずかん</button>
        <button className={tab === 'ach' ? 'on' : ''} onClick={() => setTab('ach')}>じっせき</button>
      </div>
      <div className="panel-body">
        {tab === 'zukan' ? (
          <>
            <div className="progress"><div style={{ width: `${(found / ANIMALS.length) * 100}%` }} /></div>
            <div className="zukan-grid">
              {ANIMALS.map((a, i) => {
                const got = !!save.collected[a.id];
                return (
                  <button
                    key={a.id}
                    className={`zukan-card ${got ? 'got' : 'locked'}`}
                    style={{ '--bg': got ? a.bg : '#dfe6d6' }}
                    onClick={() => setSel(a)}
                  >
                    <span className="zukan-no">No.{String(i + 1).padStart(2, '0')}</span>
                    <img src={portraitURL(a.id, !got)} alt={got ? a.name : '???'} />
                    <span className="zukan-name">{got ? a.name : '？？？'}</span>
                    <span className="zukan-stars">{stars(a.tier)}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="ach-list">
            {ACHIEVEMENTS.map((a) => {
              const got = !!save.achievements[a.id];
              return (
                <div key={a.id} className={`ach-row ${got ? 'got' : ''}`}>
                  <span className="ach-icon">{got ? a.icon : '🔒'}</span>
                  <div><b>{a.name}</b><small>{a.desc}</small></div>
                  {got && <span className="ach-check">✓</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {sel && (
        <div className="modal-bg" onClick={() => setSel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ '--bg': save.collected[sel.id] ? sel.bg : '#dfe6d6' }}>
            <div className="modal-portrait">
              <img src={portraitURL(sel.id, !save.collected[sel.id])} alt="" />
            </div>
            {save.collected[sel.id] ? (
              <>
                <h3>{sel.name}</h3>
                <div className="modal-meta">
                  <span className="zukan-stars">{stars(sel.tier)}</span>
                  <span>出会った回数：{save.collected[sel.id]}回</span>
                </div>
                <p>{sel.fact}</p>
              </>
            ) : (
              <>
                <h3>？？？</h3>
                <div className="modal-meta"><span className="zukan-stars">{stars(sel.tier)}</span></div>
                <p>
                  まだ出会っていない固有種。
                  {sel.tier === 1 && '木を登っていればすぐに会えるはず！'}
                  {sel.tier === 2 && '70mより上で見かけるらしい…'}
                  {sel.tier === 3 && '180mより高いところに住んでいるらしい…'}
                </p>
              </>
            )}
            <button className="pill-btn" onClick={() => setSel(null)}>とじる</button>
          </div>
        </div>
      )}
    </div>
  );
}
