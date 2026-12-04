import { useExit } from "./sim";

/* ════════════════════════════════════════════════════════════
   Nintendo Wii — two Windows XP windows
   1. an Explorer window with a big preview ("Aperçu")
   2. a Properties dialog with Général / Histoire / Impact tabs ("Détails")

   Purely presentational: the tour director (XpToIphone.tsx) decides
   which window is open, which one is in front and which tab is shown.
   Elements carry data-sim="…" so the fake cursor can find them.
   Copy is short museum text — check dates and figures before final.
   ════════════════════════════════════════════════════════════ */

export type WiiTab = "general" | "histoire" | "impact";
export type WiiWin = "explorer" | "props";

export interface WiiState {
  explorer: boolean;
  props: boolean;
  front: WiiWin;
  tab: WiiTab;
}

const TABS: { id: WiiTab; label: string }[] = [
  { id: "general", label: "Général" },
  { id: "histoire", label: "Histoire" },
  { id: "impact", label: "Impact" },
];

/* ── Standalone illustration ─────────────────────────────────
   Pure SVG, no dependencies: reusable later as the still gallery
   exhibit for the Wii (same art, no windows around it). */
export function WiiArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 220"
      role="img"
      aria-label="Console Nintendo Wii, Wii Remote et barre de détection"
    >
      <defs>
        <linearGradient id="wii-body" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f0f0f2" />
          <stop offset="1" stopColor="#d6d7db" />
        </linearGradient>
      </defs>

      {/* floor shadow */}
      <ellipse cx="120" cy="204" rx="108" ry="9" fill="rgba(0,0,0,0.13)" />

      {/* sensor bar */}
      <rect x="40" y="184" width="160" height="12" rx="6" fill="#26262a" />
      <rect x="40" y="184" width="160" height="4" rx="2" fill="rgba(255,255,255,0.12)" />
      <circle cx="52" cy="190" r="2.6" fill="#7a7a84" />
      <circle cx="188" cy="190" r="2.6" fill="#7a7a84" />

      {/* console, standing on its side */}
      <rect x="46" y="22" width="58" height="152" rx="10" fill="url(#wii-body)" stroke="#c6c7cc" />
      <rect x="54" y="64" width="42" height="5" rx="2.5" fill="#c4c8ce" />
      <rect x="56" y="65.5" width="38" height="2" rx="1" fill="#5ec8ff" />
      <text
        x="75" y="116" textAnchor="middle"
        fontFamily="Arial Black, Arial, sans-serif" fontWeight="700" fontSize="17" fill="#9ca2ab"
      >
        Wii
      </text>
      <circle cx="75" cy="152" r="5" fill="#dcdde0" stroke="#bcbdc2" />

      {/* Wii Remote */}
      <g transform="rotate(8 151 110)">
        <rect x="132" y="38" width="38" height="140" rx="15" fill="url(#wii-body)" stroke="#c6c7cc" />
        <circle cx="151" cy="53" r="4" fill="#e3e4e7" stroke="#bcbdc2" />
        <path
          d="M148 70h6v6h6v6h-6v6h-6v-6h-6v-6h6z"
          fill="#d7dade" stroke="#bcc0c6" strokeWidth="0.8"
        />
        <circle cx="151" cy="106" r="8" fill="#eceef1" stroke="#bcc0c6" />
        <circle cx="151" cy="128" r="4" fill="#dfe1e5" stroke="#bcc0c6" />
        <rect x="139" y="126" width="6" height="3" rx="1.5" fill="#c9ccd1" />
        <rect x="157" y="126" width="6" height="3" rx="1.5" fill="#c9ccd1" />
        <circle cx="151" cy="148" r="5" fill="#e3e4e7" stroke="#bcbdc2" />
        <circle cx="151" cy="164" r="5" fill="#e3e4e7" stroke="#bcbdc2" />
        <text x="151" y="150.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="7" fill="#8a8f98">1</text>
        <text x="151" y="166.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="7" fill="#8a8f98">2</text>
      </g>
    </svg>
  );
}

/* ── The two windows ─────────────────────────────────────── */
export function WiiWindows({ s }: { s: WiiState }) {
  const ex = useExit(s.explorer ? true : null);
  const pr = useExit(s.props ? true : null);

  return (
    <>
      {ex.shown && (
        <div
          className={`wii-explorer${ex.leaving ? " win-leaving" : ""}`}
          style={{ zIndex: s.front === "explorer" ? 12 : 11 }}
        >
          <div className="ie-titlebar">
            <div className="wii-titlebar-left">
              <span className="wii-titlebar-icon" />
              <span className="ie-title">Nintendo Wii</span>
            </div>
            <div className="ie-winbtns">
              <span className="ie-btn ie-min">_</span>
              <span className="ie-btn ie-max">□</span>
              <span className="ie-btn ie-close" data-sim="wii-explorer-close">✕</span>
            </div>
          </div>

          <div className="ie-menubar">
            <span>Fichier</span><span>Edition</span><span>Affichage</span>
            <span>Favoris</span><span>Outils</span><span>?</span>
          </div>

          <div className="wii-toolbar">
            <span className="wii-tb">◀ Précédent</span>
            <span className="wii-tb wii-tb--dim">▶</span>
            <span className="wii-tb">▲</span>
            <span className="wii-tb-sep" />
            <span className="wii-tb">Rechercher</span>
            <span className="wii-tb">Dossiers</span>
          </div>

          <div className="wii-addrrow">
            <span className="ie-address-label">Adresse</span>
            <div className="ie-address-input">C:\Musée\Le Passé\2006\Nintendo Wii</div>
            <span className="ie-go">OK</span>
          </div>

          <div className="wii-body">
            <div className="wii-tasks">
              <div className="wii-task-group">
                <div className="wii-task-head">Autres emplacements</div>
                <ul>
                  <li>Salle 1 : Web 2.0</li>
                  <li>Le Passé</li>
                  <li>Poste de travail</li>
                </ul>
              </div>
              <div className="wii-task-group">
                <div className="wii-task-head">Détails</div>
                <div className="wii-task-det">
                  <b>Nintendo Wii</b>
                  <span>Console de jeu</span>
                  <span>Année : 2006</span>
                </div>
              </div>
            </div>

            <div className="wii-view">
              <figure className="wii-thumb" data-sim="wii-thumb">
                <WiiArt className="wii-thumb-art" />
                <figcaption>Nintendo Wii</figcaption>
              </figure>
            </div>
          </div>

          <div className="ie-statusbar">
            <span>1 objet(s) sélectionné(s)</span>
            <span className="ie-zone">Poste de travail</span>
          </div>
        </div>
      )}

      {pr.shown && (
        <div
          className={`wii-dialog${pr.leaving ? " win-leaving" : ""}`}
          style={{ zIndex: s.front === "props" ? 12 : 11 }}
        >
          <div className="ie-titlebar">
            <span className="ie-title">Propriétés de Nintendo Wii</span>
            <div className="ie-winbtns">
              <span className="ie-btn ie-min">?</span>
              <span className="ie-btn ie-close" data-sim="wii-props-close">✕</span>
            </div>
          </div>

          <div className="wii-dialog-body">
            <div className="wii-tabs">
              {TABS.map(t => (
                <div
                  key={t.id}
                  className={`wii-tab${s.tab === t.id ? " wii-tab--on" : ""}`}
                  data-sim={`wii-tab-${t.id}`}
                >
                  {t.label}
                </div>
              ))}
            </div>

            <div className="wii-tabpage">
              {s.tab === "general" && <GeneralTab />}
              {s.tab === "histoire" && <HistoireTab />}
              {s.tab === "impact" && <ImpactTab />}
            </div>

            <div className="wii-dialog-btns">
              <div className="wii-btn wii-btn--default" data-sim="wii-ok">OK</div>
              <div className="wii-btn">Annuler</div>
              <div className="wii-btn wii-btn--disabled">Appliquer</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── Tab pages ───────────────────────────────────────────── */
function GeneralTab() {
  return (
    <div className="wii-page">
      <div className="wii-gen-head">
        <div className="wii-gen-icon xp-ico-wii" />
        <div className="wii-gen-name">Nintendo Wii</div>
      </div>
      <hr className="wii-rule" />
      <table className="wii-props">
        <tbody>
          <tr><td>Type</td><td>Console de jeu de salon</td></tr>
          <tr><td>Fabricant</td><td>Nintendo</td></tr>
          <tr><td>Sortie</td><td>Novembre – décembre 2006</td></tr>
          <tr><td>Nom de code</td><td>Revolution</td></tr>
          <tr><td>Manette</td><td>Wii Remote, détecteur de mouvement</td></tr>
          <tr><td>Jeu phare</td><td>Wii Sports</td></tr>
        </tbody>
      </table>
      <hr className="wii-rule" />
      <div className="wii-check">
        <span className="wii-attr">Attributs :</span>
        <span className="wii-checkbox">✓</span> Pour toute la famille
      </div>
    </div>
  );
}

function HistoireTab() {
  return (
    <div className="wii-page">
      <h4>Une console qui ne court pas après la puissance</h4>
      <p>
        Annoncée sous le nom de code « Revolution », la Wii sort fin 2006. Nintendo
        choisit une console petite, abordable et pensée pour tout le monde.
      </p>
      <h4>Une manette qui se joue avec le bras</h4>
      <p>
        La Wii Remote détecte les mouvements et pointe vers l'écran. Wii Sports,
        fourni avec la console dans la plupart des pays, apprend ces gestes en quelques minutes.
      </p>
    </div>
  );
}

function ImpactTab() {
  return (
    <div className="wii-page">
      <h4>Jouer en bougeant</h4>
      <p>
        Le jeu vidéo quitte la manette à boutons : grands-parents, parents et enfants
        jouent ensemble sur le canapé.
      </p>
      <h4>Plus de 100 millions de consoles</h4>
      <p>
        En faisant du geste une façon naturelle de commander un écran, la Wii prépare
        le terrain aux écrans tactiles de la salle 3.
      </p>
    </div>
  );
}