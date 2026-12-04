/* ════════════════════════════════════════════════════════════
   Screens shown inside the iPad: home, Instagram, Siri.
   Purely presentational: IpadTour.tsx owns the state.
   data-sim="…" marks what the simulated finger can touch.
   Museum text and demo content are in French.
   ════════════════════════════════════════════════════════════ */

export type IgView = "feed" | "photo" | "explore" | "camera" | "activity" | "profile";
export type IgFilter = "normal" | "xpro" | "earlybird";
export type SiriAsk = "idle" | "meteo" | "rappel" | "ouvrir";

export interface SiriState {
  ask: SiriAsk;
  listening: boolean;
  heard: string;   // the visitor's sentence, appearing letter by letter
  answered: boolean;
}

/* ── Home screen ─────────────────────────────────────────── */
const APPS = [
  { label: "Safari", c: "#1a6a9a", g: "◎" },
  { label: "Mail", c: "#1a4a8a", g: "✉" },
  { label: "Photos", c: "#8a5a1a", g: "❁" },
  { label: "iPod", c: "#6a1a6a", g: "♫" },
  { label: "Plans", c: "#2a6a2a", g: "⌖" },
  { label: "Notes", c: "#8a7a1a", g: "✎" },
  { label: "Réglages", c: "#4a4a4a", g: "⚙" },
  { label: "App Store", c: "#1a4a7a", g: "A" },
  { label: "Calendrier", c: "#8a1a1a", g: "27" },
  { label: "Contacts", c: "#1a6a4a", g: "☺" },
  { label: "Vidéos", c: "#4a1a6a", g: "▶" },
  { label: "iTunes", c: "#7a1a1a", g: "♪" },
];
const DOCK = [APPS[0], APPS[1], APPS[2], APPS[3]];

export function HomeScreen() {
  return (
    <div className="ipt-home">
      <div className="ipt-apps">
        {APPS.map(a => (
          <div key={a.label} className="ipt-app">
            <div className="ipt-icon" style={{ background: a.c }}>{a.g}</div>
            <span>{a.label}</span>
          </div>
        ))}
        <div className="ipt-app" data-sim="app-instagram">
          <div className="ipt-icon ipt-icon--ig"><IgCamera /></div>
          <span>Instagram</span>
        </div>
      </div>
      <div className="ipt-dock">
        {DOCK.map(a => <div key={a.label} className="ipt-icon" style={{ background: a.c }}>{a.g}</div>)}
      </div>
    </div>
  );
}

function IgCamera() {
  return (
    <svg width="26" height="22" viewBox="0 0 18 15" aria-hidden="true">
      <rect x="0.8" y="2.5" width="16.4" height="11.7" rx="2.5" fill="none" stroke="#f0d8a0" strokeWidth="1.4" />
      <circle cx="9" cy="8.4" r="3.6" fill="none" stroke="#f0d8a0" strokeWidth="1.2" />
      <circle cx="9" cy="8.4" r="1.3" fill="#f0d8a0" />
      <rect x="12.4" y="0.4" width="4" height="2.6" rx="0.8" fill="#f0d8a0" />
    </svg>
  );
}

/* ── Instagram, in its iPhone-sized window ───────────────── */
const PHOTOS = [
  { sky: "#e8c890", land: "#8a6438", sun: "#fff0c0" },
  { sky: "#c8a078", land: "#5a3c28", sun: "#f8d8a0" },
  { sky: "#d8c098", land: "#7a6a40", sun: "#fff8e0" },
  { sky: "#b89070", land: "#4a3428", sun: "#e8b878" },
];

function Photo({ n, filter = "normal" }: { n: number; filter?: IgFilter }) {
  const p = PHOTOS[n % PHOTOS.length];
  return (
    <svg className={`ipt-photo ipt-filter-${filter}`} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="100" height="100" fill={p.sky} />
      <circle cx={28 + (n % 4) * 15} cy="32" r="11" fill={p.sun} />
      <path d={`M0 ${70 - n % 3 * 6}L30 48L52 66L74 44L100 ${68 + n % 2 * 6}V100H0Z`} fill={p.land} />
      <path d="M0 82Q40 70 100 86V100H0Z" fill="rgba(0,0,0,0.28)" />
      <rect width="100" height="100" fill="none" stroke="rgba(40,20,0,0.35)" strokeWidth="6" />
    </svg>
  );
}

const TABS: { view: IgView; label: string; g: string }[] = [
  { view: "feed", label: "Accueil", g: "⌂" },
  { view: "explore", label: "Explorer", g: "★" },
  { view: "camera", label: "Photo", g: "◉" },
  { view: "activity", label: "Activité", g: "♥" },
  { view: "profile", label: "Profil", g: "☺" },
];

export function Instagram({ view, liked, filter }: { view: IgView; liked: boolean; filter: IgFilter }) {
  const current = view === "photo" ? "feed" : view;
  return (
    <div className="ipt-compat">
      <div className="ig">
        <div className="ig-head">Instagram</div>
        <div className="ig-main" key={view}>
          {view === "feed" && (
            <div className="ig-grid ig-grid--2">
              {[0, 1, 2, 3].map(n => (
                <div key={n} data-sim={n === 0 ? "ig-photo" : undefined}>
                  <Photo n={n} />
                  <small>♥ {18 + n * 11} · {3 + n * 2} comm.</small>
                </div>
              ))}
            </div>
          )}
          {view === "photo" && (
            <div className="ig-post">
              <div className="ig-user"><i />visiteur<span>il y a 2 h</span></div>
              <Photo n={0} />
              <div className="ig-actions">
                <span className={`ig-like${liked ? " ig-like--on" : ""}`} data-sim="ig-like">♥ J'aime</span>
                <span>Commenter</span>
              </div>
              <p><b>{liked ? 19 : 18} J'aime</b></p>
              <p><b>visiteur</b> Soirée au bord de l'eau.</p>
            </div>
          )}
          {view === "explore" && (
            <div className="ig-grid ig-grid--3">
              {Array.from({ length: 12 }, (_, n) => <Photo key={n} n={n} />)}
            </div>
          )}
          {view === "camera" && (
            <div className="ig-camera">
              <Photo n={2} filter={filter} />
              <div className="ig-filters">
                {([["normal", "Normal"], ["xpro", "X-Pro II"], ["earlybird", "Earlybird"]] as const).map(([id, label]) => (
                  <div key={id} className={`ig-filter${filter === id ? " ig-filter--on" : ""}`} data-sim={`ig-filter-${id}`}>
                    <Photo n={2} filter={id} />
                    <small>{label}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
          {view === "activity" && (
            <ul className="ig-list">
              {["sophie a aimé votre photo.", "thomas vous suit.", "marie : « Quelle lumière ! »", "pierre a aimé votre photo."].map((t, n) => (
                <li key={t}><i />{t}<Photo n={n} /></li>
              ))}
            </ul>
          )}
          {view === "profile" && (
            <div className="ig-profile">
              <div className="ig-user ig-user--big"><i />visiteur</div>
              <div className="ig-stats"><span><b>9</b>photos</span><span><b>42</b>abonnés</span><span><b>37</b>abonnements</span></div>
              <div className="ig-grid ig-grid--3">
                {Array.from({ length: 9 }, (_, n) => <Photo key={n} n={n + 1} />)}
              </div>
            </div>
          )}
        </div>
        <div className="ig-nav">
          {TABS.map(t => (
            <div key={t.view} className={current === t.view ? "on" : ""} data-sim={`ig-tab-${t.view}`}>
              <b>{t.g}</b>{t.label}
            </div>
          ))}
        </div>
      </div>
      <div className="ipt-2x">2×</div>
    </div>
  );
}

/* ── Siri panel (rises from the bottom of the screen) ────── */
export function Siri({ s }: { s: SiriState }) {
  return (
    <>
      <div className="siri-conv">
        {!s.heard && !s.listening && <div className="siri-say">Que puis-je faire pour vous ?</div>}
        {s.heard && <div className="siri-you">{s.heard}</div>}
        {s.answered && s.ask === "meteo" && (
          <div className="siri-say">
            Voici la météo à Paris.
            <div className="siri-card"><b>☀ 18°</b><span>Paris · exemple de démonstration</span></div>
          </div>
        )}
        {s.answered && s.ask === "rappel" && (
          <div className="siri-say">
            C'est noté.
            <div className="siri-card"><b>☐ Visiter le musée</b><span>Rappel · demain</span></div>
          </div>
        )}
        {s.answered && s.ask === "ouvrir" && <div className="siri-say">J'ouvre Instagram.</div>}
      </div>
      <div className="siri-bottom">
        <div className={`siri-wave${s.listening ? " siri-wave--on" : ""}`}>
          {[14, 24, 18, 32, 22, 32, 18, 24, 14].map((h, i) => (
            <i key={i} style={{ height: h, animationDelay: `${i * 0.07}s`, background: `hsl(${218 + i * 6},65%,${52 + i * 2}%)` }} />
          ))}
        </div>
        <div className={`siri-mic${s.listening ? " siri-mic--on" : ""}`} data-sim="siri-mic">
          <svg width="22" height="30" viewBox="46 92 20 30" aria-hidden="true">
            <rect x="52" y="94" width="8" height="14" rx="4" fill="#8ab0ff" />
            <path d="M48 106Q48 116 56 116T64 106M56 116V120M52 120H60" fill="none" stroke="#8ab0ff" strokeWidth="1.8" />
          </svg>
        </div>
      </div>
    </>
  );
}