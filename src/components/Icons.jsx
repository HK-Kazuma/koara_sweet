import React from 'react';

export const HexCookie = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <polygon points="11,3 29,3 38,20 29,37 11,37 2,20" fill="#e7b46a" stroke="#a8692c" strokeWidth="2.5" strokeLinejoin="round" />
    <polygon points="14,9 26,9 32,20 26,31 14,31 8,20" fill="none" stroke="#c98a40" strokeWidth="2" />
    <circle cx="20" cy="20" r="5" fill="#5a3422" />
  </svg>
);

export const Heart = ({ size = 26, on = true }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <path
      d="M20 35 C 8 26 3 19 3 12.5 C 3 7 7 3.5 12 3.5 C 15.5 3.5 18.5 5.5 20 8.5 C 21.5 5.5 24.5 3.5 28 3.5 C 33 3.5 37 7 37 12.5 C 37 19 32 26 20 35 Z"
      fill={on ? '#ff5c7a' : '#e6e1d6'}
      stroke={on ? '#c2324f' : '#c2bba9'}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {on && <ellipse cx="12" cy="11" rx="3.5" ry="2.5" fill="#fff" opacity="0.7" />}
  </svg>
);

export const Leaf = ({ size = 26, color = '#ffd23f', stroke = '#b8860b' }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <path d="M20 38 Q 36 18 20 2 Q 4 18 20 38 Z" fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M20 35 Q 22 20 20 6" stroke="#fff" strokeWidth="2" fill="none" opacity="0.8" />
  </svg>
);

export const Branch = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <path d="M4 30 L 34 14" stroke="#6d4c35" strokeWidth="9" strokeLinecap="round" />
    <path d="M4 30 L 34 14" stroke="#8d6748" strokeWidth="5" strokeLinecap="round" />
    <path d="M24 19 L 28 8" stroke="#8d6748" strokeWidth="4" strokeLinecap="round" />
    <path d="M28 9 Q 36 4 34 12 Q 30 14 28 9Z" fill="#5cb43f" />
  </svg>
);

export const Web = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <g stroke="#56637a" strokeWidth="1.6" fill="none">
      {[0, 36, 72, 108, 144].map((a) => (
        <line key={a} x1={20 - 17 * Math.cos((a * Math.PI) / 180)} y1={20 - 17 * Math.sin((a * Math.PI) / 180)} x2={20 + 17 * Math.cos((a * Math.PI) / 180)} y2={20 + 17 * Math.sin((a * Math.PI) / 180)} />
      ))}
      <circle cx="20" cy="20" r="6" />
      <circle cx="20" cy="20" r="11" />
      <circle cx="20" cy="20" r="16" />
    </g>
    <circle cx="20" cy="20" r="4" fill="#2b2730" />
  </svg>
);

export const Paw = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
    <g fill="#5a3422">
      <ellipse cx="20" cy="27" rx="9" ry="7.5" />
      <ellipse cx="9" cy="17" rx="4" ry="5" />
      <ellipse cx="16" cy="10" rx="4" ry="5" />
      <ellipse cx="24" cy="10" rx="4" ry="5" />
      <ellipse cx="31" cy="17" rx="4" ry="5" />
    </g>
  </svg>
);

export const Sprig = ({ className, flip }) => (
  <svg className={className} viewBox="0 0 120 160" aria-hidden style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M10 155 Q 40 90 100 20" stroke="#7b5a3a" strokeWidth="5" fill="none" strokeLinecap="round" />
    {[
      [22, 130, -20], [34, 108, 60], [46, 92, -40], [58, 74, 50], [70, 58, -30], [82, 42, 40], [94, 28, -10],
    ].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M0 0 Q 12 -22 0 -46 Q -12 -22 0 0Z" fill={['#3f9e3a', '#5cb43f', '#7cc142', '#2e8a3a'][i % 4]} />
        <path d="M0 -3 Q 2 -22 0 -42" stroke="#eaffd0" strokeWidth="1.5" fill="none" opacity="0.7" />
      </g>
    ))}
  </svg>
);
