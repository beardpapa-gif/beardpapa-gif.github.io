# beardpapa-gif.github.io

**Monsters' Soirée** — 怪物たちが和気藹々と集うダークファンタジーなポートフォリオ（制作中・内容は仮）。

ビルド不要の静的サイト。GSAP / ScrollTrigger / MotionPath / Lenis は `assets/vendor/` に同梱。

```
index.html
assets/css/style.css
assets/js/
  main.js      エントリ（Lenis + ScrollTrigger 連携）
  loader.js    召喚陣ローダー → 瞳孔に吸い込まれる遷移
  monsters.js  住人たち（全てインラインSVG）※内容差し替えはここ
  sections.js  各セクション演出・仮データ（WORKS / SKILLS / MILES）
  menu.js      メニュー & 噛みつき遷移
  events.js    ランダムイベント / パーティーモード（p-a-r-t-y）
  audio.js     BGM・効果音（Web Audio でその場で合成、音声ファイルなし）
  bg.js        背景キャンバス（星・霧・火の粉）
  cursor.js    ヒノタマ・カーソル
```

ローカル確認: `python3 -m http.server` → http://localhost:8000
