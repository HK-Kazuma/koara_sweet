import React from 'react';
import { HexCookie, Heart, Leaf, Branch, Web, Paw } from './Icons.jsx';

export default function HowTo({ onBack, onStart }) {
  return (
    <div className="screen panel-screen">
      <div className="panel-header">
        <button className="back-btn" onClick={onBack} aria-label="もどる">‹</button>
        <h2>あそびかた</h2>
        <span className="panel-count" />
      </div>
      <div className="panel-body howto">
        <div className="howto-step">
          <div className="howto-num">1</div>
          <div>
            <b>六角の木をぐるっと回そう</b>
            <p>コアラのユーカは自動で木を登るよ。画面の<em>左右をタップ</em>するか<em>スワイプ</em>すると、となりの面へ移動できる。</p>
            <div className="howto-demo">
              <span className="demo-key">◀</span>
              <span className="demo-hex"><span /></span>
              <span className="demo-key">▶</span>
            </div>
          </div>
        </div>
        <div className="howto-step">
          <div className="howto-num">2</div>
          <div>
            <b>じゃまものをよけよう</b>
            <ul className="legend">
              <li><Branch /> <span><b>枝</b>：ぶつかるとハートが1つ減る。ハートがなくなると落ちちゃう</span></li>
              <li><Web /> <span><b>クモの巣</b>：ネバネバでスピードダウン、コンボも途切れる</span></li>
            </ul>
          </div>
        </div>
        <div className="howto-step">
          <div className="howto-num">3</div>
          <div>
            <b>ビスケットでフィーバー！</b>
            <ul className="legend">
              <li><HexCookie /> <span><b>六角ビスケット</b>：つづけて取るとコンボ倍率アップ。ゲージが満タンで<em>フィーバー</em>（無敵＆枝をこわせる）</span></li>
              <li><Leaf /> <span><b>金のユーカリ</b>：まわりの面のビスケットも吸いよせる</span></li>
              <li><Heart /> <span><b>ハート</b>：ハートが1つ回復</span></li>
            </ul>
          </div>
        </div>
        <div className="howto-step">
          <div className="howto-num">4</div>
          <div>
            <b>固有種のなかまに会おう</b>
            <ul className="legend">
              <li><Paw /> <span>木には<em>オーストラリアの固有種</em>がかくれているよ。タッチするとずかんに登録。高く登るほどレアななかまに会える！</span></li>
            </ul>
            <p className="howto-note">空は 青空 → 夕焼け → 星空 → 宇宙 と変わっていく。どこまで登れるかな？</p>
          </div>
        </div>
        <button className="hex-btn play-btn small" onClick={onStart}><span>あそぶ</span></button>
      </div>
    </div>
  );
}
