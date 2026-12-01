// 夜会の住人たち — すべてインラインSVGで描画（外部画像なし）
import { autoPause } from './utils.js';
const INK = '#140b18';

let eyeSeq = 0;
/** 目玉パーツ。.m-pupil はカーソル追従、.m-eye はまばたき */
function eye(x, y, r, { pr = r * 0.5, sclera = '#fff', pupil = INK, glint = '#fff', sw = 4 } = {}) {
  const d = ((eyeSeq++ * 1.37) % 5).toFixed(2);
  return `<g class="m-eye" style="--bd:${d}s">
    <circle cx="${x}" cy="${y}" r="${r}" fill="${sclera}" stroke="${INK}" stroke-width="${sw}"/>
    <g class="m-pupil" data-max="${(r - pr - 1.5).toFixed(1)}">
      <circle cx="${x}" cy="${y}" r="${pr}" fill="${pupil}"/>
      <circle cx="${x - pr * 0.35}" cy="${y - pr * 0.4}" r="${Math.max(1.6, pr * 0.32)}" fill="${glint}"/>
    </g>
  </g>`;
}

const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

export const MONSTERS = {
  slime: {
    name: 'プルル', title: 'スライム',
    color: '#3fe0b0',
    lines: ['ぷるん！ようこそ〜', '今日もいい湿気だね', '触るとひんやりするよ', 'あ、床ぬれてたらごめん', 'ぷるぷる…照れてないよ'],
    svg: () => `
      <g class="m-body">
        <path d="M26 188 C18 140 46 64 100 62 C154 64 182 140 174 188 Z" fill="#3fe0b0" ${S}/>
        <path d="M30 182 C70 194 130 194 170 182" fill="none" stroke="#23a985" stroke-width="8" stroke-linecap="round"/>
        <path d="M58 112 C64 92 78 82 94 80" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="8" stroke-linecap="round"/>
        <circle cx="132" cy="98" r="6" fill="#fff" opacity=".55"/><circle cx="144" cy="114" r="3.5" fill="#fff" opacity=".45"/>
        ${eye(78, 128, 17, { pr: 8 })}${eye(124, 128, 17, { pr: 8 })}
        <ellipse cx="58" cy="154" rx="10" ry="5" fill="#ff7aa8" opacity=".55"/><ellipse cx="144" cy="154" rx="10" ry="5" fill="#ff7aa8" opacity=".55"/>
        <path class="m-mouth" d="M90 156 q10 11 20 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
        <path class="drip" d="M156 150 q8 22 0 32 q-8 -10 0 -32z" fill="#3fe0b0" stroke="${INK}" stroke-width="3"/>
      </g>`,
  },
  ghost: {
    name: 'モヤ', title: 'ゴースト',
    color: '#efeaff',
    lines: ['ひゅ〜…あ、驚かせた？', 'シーツ、洗いたてなんだ', '壁抜けは得意。人見知りは苦手', 'ここ、ちょっと寒くない？', 'ばぁ！……なんちゃって'],
    svg: () => `
      <g class="m-body">
        <path d="M48 186 V96 C48 38 152 38 152 96 V186 q-8.7 -16 -17.3 0 q-8.7 -16 -17.3 0 q-8.7 -16 -17.3 0 q-8.7 -16 -17.3 0 q-8.7 -16 -17.3 0 q-8.7 -16 -17.3 0Z" fill="#f3efff" ${S}/>
        <path d="M62 100 C62 74 76 58 96 54" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>
        <path d="M136 120 C138 150 136 166 130 178" fill="none" stroke="#c9c1ef" stroke-width="8" stroke-linecap="round"/>
        <path class="arm-l" d="M50 128 q-22 4 -26 -12" fill="none" ${S} stroke-width="5"/>
        <path class="arm-r" d="M150 128 q22 4 26 -12" fill="none" ${S} stroke-width="5"/>
        ${eye(82, 104, 13, { pr: 5, sclera: INK, pupil: '#fff', glint: '#fff', sw: 3 })}${eye(118, 104, 13, { pr: 5, sclera: INK, pupil: '#fff', glint: '#fff', sw: 3 })}
        <ellipse cx="68" cy="126" rx="9" ry="5" fill="#ff8fb8" opacity=".6"/><ellipse cx="132" cy="126" rx="9" ry="5" fill="#ff8fb8" opacity=".6"/>
        <ellipse class="m-mouth" cx="100" cy="130" rx="7" ry="9" fill="${INK}"/>
      </g>`,
  },
  cyclops: {
    name: 'ヒトツメ', title: 'サイクロプス',
    color: '#8b5cf6',
    lines: ['片目でもよく見えてるよ！', 'その作品、じーっと見ちゃう', 'まばたき一回、気合い一回', '角、さわってもいいよ', '目薬が手放せないんだ'],
    svg: () => `
      <g class="m-body">
        <path d="M64 80 L50 30 L88 66 Z" fill="#efe6d2" ${S}/><path d="M136 80 L150 30 L112 66 Z" fill="#efe6d2" ${S}/>
        <ellipse cx="74" cy="184" rx="18" ry="9" fill="#5b36c9" ${S}/><ellipse cx="126" cy="184" rx="18" ry="9" fill="#5b36c9" ${S}/>
        <path class="arm-l" d="M44 124 q-26 -2 -30 -26" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
        <path class="arm-l" d="M44 124 q-26 -2 -30 -26" fill="none" stroke="#8b5cf6" stroke-width="6" stroke-linecap="round"/>
        <path class="arm-r wave" d="M156 124 q26 -2 30 -26" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
        <path class="arm-r wave" d="M156 124 q26 -2 30 -26" fill="none" stroke="#8b5cf6" stroke-width="6" stroke-linecap="round"/>
        <circle cx="100" cy="122" r="62" fill="#8b5cf6" ${S}/>
        <ellipse cx="100" cy="150" rx="38" ry="26" fill="#b69cff" opacity=".55"/>
        <path d="M58 100 C62 80 74 70 88 66" fill="none" stroke="#c9b6ff" stroke-width="7" stroke-linecap="round"/>
        ${eye(100, 110, 28, { pr: 12 })}
        <path class="m-mouth" d="M78 152 q22 18 44 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <path d="M110 157 l4 9 l4 -11z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      </g>`,
  },
  mushroom: {
    name: 'ツキヨ', title: 'ヒカリダケ',
    color: '#e0445a',
    lines: ['暗いところで光るのが特技', '胞子、飛ばさないように気をつけるね', 'じめじめ大好き', '傘、貸そうか？', 'ぼく、食べられないからね'],
    svg: () => `
      <g class="m-body">
        <path d="M70 108 C64 150 64 176 72 188 H128 C136 176 136 150 130 108 Z" fill="#efe6d2" ${S}/>
        <path class="arm-l" d="M70 150 q-18 8 -22 -6" fill="none" ${S}/><path class="arm-r wave" d="M130 150 q18 8 22 -6" fill="none" ${S}/>
        <path class="cap" d="M18 116 C18 58 58 30 100 30 C142 30 182 58 182 116 C150 128 50 128 18 116 Z" fill="#e0445a" ${S}/>
        <circle cx="62" cy="76" r="11" fill="#ffe9d6"/><circle cx="108" cy="56" r="14" fill="#ffe9d6"/><circle cx="148" cy="86" r="9" fill="#ffe9d6"/><circle cx="86" cy="98" r="6" fill="#ffe9d6"/><circle cx="130" cy="106" r="5" fill="#ffe9d6"/>
        <path d="M40 92 C46 66 64 50 84 44" fill="none" stroke="#ff8a9a" stroke-width="6" stroke-linecap="round"/>
        ${eye(88, 146, 10, { pr: 5 })}${eye(112, 146, 10, { pr: 5 })}
        <path class="m-mouth" d="M94 166 q6 5 12 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      </g>`,
  },
  octo: {
    name: 'オクト卿', title: '紳士的クラーケン',
    color: '#ff7a59',
    lines: ['紳士たるもの、足は八本', '握手は何本でいたしましょう？', '墨は使いません、紳士なので', 'お茶はいかが？熱々ですよ', 'モノクル、似合ってます？'],
    svg: () => `
      <g class="m-body">
        <g class="tents" fill="none" stroke-linecap="round">
          <path class="tent t1" d="M70 136 C58 168 40 174 28 164" stroke="${INK}" stroke-width="22"/><path class="tent t1" d="M70 136 C58 168 40 174 28 164" stroke="#ff7a59" stroke-width="13"/>
          <path class="tent t2" d="M90 146 C88 176 78 188 64 190" stroke="${INK}" stroke-width="22"/><path class="tent t2" d="M90 146 C88 176 78 188 64 190" stroke="#ff7a59" stroke-width="13"/>
          <path class="tent t3" d="M110 146 C112 176 122 188 136 190" stroke="${INK}" stroke-width="22"/><path class="tent t3" d="M110 146 C112 176 122 188 136 190" stroke="#ff7a59" stroke-width="13"/>
          <path class="tent t4" d="M130 136 C142 168 160 174 172 164" stroke="${INK}" stroke-width="22"/><path class="tent t4" d="M130 136 C142 168 160 174 172 164" stroke="#ff7a59" stroke-width="13"/>
        </g>
        <ellipse cx="100" cy="104" rx="58" ry="52" fill="#ff7a59" ${S}/>
        <circle cx="70" cy="124" r="5" fill="#ffb199"/><circle cx="132" cy="80" r="6" fill="#ffb199"/><circle cx="140" cy="118" r="4" fill="#ffb199"/>
        <g class="hat" transform="rotate(-10 100 54)">
          <rect x="66" y="48" width="68" height="10" rx="4" fill="#1d1424" stroke="${INK}" stroke-width="4"/>
          <rect x="76" y="10" width="48" height="42" rx="3" fill="#1d1424" stroke="${INK}" stroke-width="4"/>
          <rect x="76" y="38" width="48" height="8" fill="#c2183b"/>
        </g>
        ${eye(80, 104, 13, { pr: 6 })}${eye(120, 104, 13, { pr: 6 })}
        <circle cx="120" cy="104" r="17" fill="none" stroke="#f2c14e" stroke-width="3.5"/><path d="M136 110 q6 20 -2 36" fill="none" stroke="#f2c14e" stroke-width="2"/>
        <path class="m-mouth" d="M90 128 q5 5 10 0 q5 5 10 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      </g>`,
  },
  bat: {
    name: 'コウ', title: 'コウモリ',
    color: '#5d3f7a',
    lines: ['逆さまの方が落ち着く', '夜型なんで、よろしく', '超音波で挨拶したよ、聞こえた？', '血？トマトジュース派です', 'パタパタ…ちょっと休憩'],
    svg: () => `
      <g class="m-body">
        <g class="wing wing-l"><path d="M78 104 C52 70 22 74 6 96 C22 96 28 108 22 122 C36 112 46 120 50 132 C60 120 70 120 80 124 Z" fill="#3b2550" ${S}/></g>
        <g class="wing wing-r"><path d="M122 104 C148 70 178 74 194 96 C178 96 172 108 178 122 C164 112 154 120 150 132 C140 120 130 120 120 124 Z" fill="#3b2550" ${S}/></g>
        <path d="M72 88 L66 54 L90 76Z M128 88 L134 54 L110 76Z" fill="#3b2550" ${S}/>
        <circle cx="100" cy="112" r="36" fill="#4a2f66" ${S}/>
        <ellipse cx="100" cy="128" rx="20" ry="16" fill="#6b4a8c"/>
        ${eye(87, 106, 12, { pr: 6 })}${eye(113, 106, 12, { pr: 6 })}
        <path class="m-mouth" d="M90 126 q10 7 20 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
        <path d="M93 128 l3 7 l3 -6z M107 128 l-3 7 l-3 -6z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M88 148 l-4 12 M112 148 l4 12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      </g>`,
  },
  skull: {
    name: 'ホネタロウ', title: 'スケルトン',
    color: '#efe6d2',
    lines: ['カタカタ…笑ってるんだよ', '骨身を惜しまず働きます', '中身？とっくに無いよ', 'カルシウム、足りてる？', 'リボン、気づいてくれた？'],
    svg: () => `
      <g class="m-body">
        <path d="M42 104 C42 50 72 28 100 28 C128 28 158 50 158 104 C158 124 148 134 140 140 V150 H60 V140 C52 134 42 124 42 104Z" fill="#efe6d2" ${S}/>
        <path d="M120 36 l-6 14 l8 6 l-4 10" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
        <path d="M58 76 C62 58 74 46 90 42" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
        ${eye(76, 100, 20, { pr: 6, sclera: '#1a0f20', pupil: '#ffb347', glint: '#fff6d8', sw: 4 })}${eye(124, 100, 20, { pr: 6, sclera: '#1a0f20', pupil: '#ffb347', glint: '#fff6d8', sw: 4 })}
        <path d="M100 118 l-8 14 h16z" fill="#1a0f20" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <g class="jaw">
          <path d="M62 148 H138 V164 C138 176 128 184 116 184 H84 C72 184 62 176 62 164Z" fill="#e2d6bd" ${S}/>
          <path d="M80 148 v16 M93 148 v18 M107 148 v18 M120 148 v16" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
        </g>
        <g class="bow" transform="translate(64 28) rotate(-18)">
          <path d="M0 0 L-20 -12 L-20 12Z M0 0 L20 -12 L20 12Z" fill="#c2183b" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
          <circle r="6" fill="#ff4d6d" stroke="${INK}" stroke-width="3"/>
        </g>
      </g>`,
  },
  wisp: {
    name: 'ヒノタマ', title: 'ウィル・オ・ウィスプ',
    color: '#6ef3ff',
    lines: ['道案内なら任せて', 'ちょっと熱いけど許してね', '消えないように見守ってて', 'ゆらゆら〜', '迷ったら、ついてきて'],
    svg: () => `
      <g class="m-body">
        <path class="flame-o" d="M100 14 C122 56 162 80 162 130 C162 168 134 192 100 192 C66 192 38 168 38 130 C38 94 68 88 74 56 C86 74 92 80 96 76 C92 58 94 36 100 14Z" fill="#3aa8ff" ${S}/>
        <path class="flame-i" d="M100 64 C114 92 140 108 140 138 C140 162 122 178 100 178 C78 178 60 162 60 138 C60 116 80 110 86 90 C92 100 96 102 98 98 C96 86 96 76 100 64Z" fill="#9ff7ff"/>
        ${eye(84, 138, 10, { pr: 5 })}${eye(116, 138, 10, { pr: 5 })}
        <ellipse class="m-mouth" cx="100" cy="160" rx="6" ry="7" fill="${INK}"/>
        <ellipse cx="70" cy="154" rx="7" ry="4" fill="#ff8fb8" opacity=".6"/><ellipse cx="130" cy="154" rx="7" ry="4" fill="#ff8fb8" opacity=".6"/>
      </g>`,
  },
};

export const MONSTER_KEYS = Object.keys(MONSTERS);

/** モンスター要素を生成 */
export function createMonster(key, { cls = '', label = true } = {}) {
  const m = MONSTERS[key];
  const el = document.createElement('div');
  el.className = `monster m-${key} ${cls}`.trim();
  el.dataset.monster = key;
  el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">${m.svg()}</svg>${label ? `<span class="m-name">${m.name}<small>${m.title}</small></span>` : ''}`;
  autoPause(el);
  return el;
}

export function monsterSVG(key) {
  return `<svg viewBox="0 0 200 200" aria-hidden="true">${MONSTERS[key].svg()}</svg>`;
}
