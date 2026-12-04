import { useEffect, useState, type ReactNode } from "react";
import { useExit } from "./sim";
import type { MuseumObjectData } from "./museum";
import { WiiWindows, type WiiState } from "./wii";

/* ── Shared types ──────────────────────────────────────────── */
export type FbTab = "feed" | "histoire" | "impact" | "chiffres";
export type DesktopIcon = "ie" | "iphone" | "wii";
export interface WorkspaceState {
  selected: DesktopIcon | null;  // highlighted desktop icon
  ie: "closed" | "loading" | "facebook";
  typed: string;                 // address bar while loading
  fbTab: FbTab;
  iphone: "closed" | "loading" | "page"; // the iPhone page, in its own IE window
  front: "ie" | "iphone";        // which window is on top
  wii: WiiState;                 // the Wii console windows (explorer, properties)
}

/* ── Clock ─────────────────────────────────────────────────── */
function fmt() {
  return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
function Clock() {
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setT(fmt()), 10000);
    return () => window.clearInterval(id);
  }, []);
  return <>{t}</>;
}

/* ── Windows XP logo (boot + welcome) ──────────────────────── */
function XpLogo({ size = 1 }: { size?: number }) {
  return (
    <div className="xp-logo" style={{ transform: `scale(${size})` }}>
      <div className="xp-flag">
        <span className="xp-flag-tl" />
        <span className="xp-flag-tr" />
        <span className="xp-flag-bl" />
        <span className="xp-flag-br" />
      </div>
      <div className="xp-wordmark">
        <span className="xp-windows">Microsoft<sup>®</sup></span>
        <span className="xp-windows xp-windows--big">Windows<span className="xp-xp">xp</span></span>
      </div>
    </div>
  );
}

/* ── 1. Boot ───────────────────────────────────────────────── */
export function XpBoot() {
  return (
    <div className="xp-boot xp-fade">
      <XpLogo />
      <div className="xp-progress-track" role="progressbar" aria-label="Démarrage de Windows">
        <div className="xp-progress-blocks">
          <span /><span /><span />
        </div>
      </div>
      <div className="xp-copyright">Copyright © Microsoft Corporation</div>
    </div>
  );
}

/* ── 2. Welcome / login ────────────────────────────────────── */
export function XpWelcome() {
  return (
    <div className="xp-welcome xp-fade">
      <div className="xp-welcome-band xp-welcome-band--top" />
      <div className="xp-welcome-main">
        <div className="xp-welcome-left">
          <XpLogo size={0.9} />
          <p>Pour commencer, cliquez sur votre nom d'utilisateur</p>
        </div>
        <div className="xp-welcome-user">
          <div className="xp-welcome-avatar" />
          <div>
            <div className="xp-welcome-name">Visiteur</div>
            <div className="xp-welcome-sub">Chargement de vos paramètres personnels…</div>
          </div>
        </div>
      </div>
      <div className="xp-welcome-band xp-welcome-band--bottom">
        <span>Éteindre l'ordinateur</span>
        <span>Après ouverture de session, tout le passé vous attend.</span>
      </div>
    </div>
  );
}

/* ── 3. Workspace: desktop, IE/Facebook and the iPhone window ── */
/* Purely presentational: XpToIphone.tsx owns the state. The visitor uses
   the desktop with their own mouse: elements carry data-sim="…", which
   XpToIphone.tsx reads to know what was clicked. */
export function XpWorkspace({ s, iphone }: { s: WorkspaceState; iphone: MuseumObjectData }) {
  const ie = useExit(s.ie === "closed" ? null : s.ie);
  const phone = useExit(s.iphone === "closed" ? null : s.iphone);

  return (
    <div className="xp-desktop">
      <div className="xp-bliss" />

      <div className="xp-icons">
        <XpIcon label="Poste de travail" cls="xp-ico-pc" />
        <XpIcon label="Mes documents" cls="xp-ico-docs" />
        <XpIcon label="Corbeille" cls="xp-ico-trash" />
        <XpIcon label="Internet Explorer" cls="xp-ico-ie" sim="icon-ie" selected={s.selected === "ie"} />
        <XpIcon label="iPhone" cls="xp-ico-iphone" sim="icon-iphone" selected={s.selected === "iphone"} />
        <XpIcon label="Nintendo Wii" cls="xp-ico-wii" sim="icon-wii" selected={s.selected === "wii"} />
      </div>

      {ie.shown && (
        <IeWindow
          leaving={ie.leaving}
          front={s.front === "ie"}
          title={ie.shown === "facebook" ? "facebook — Microsoft Internet Explorer" : "Microsoft Internet Explorer"}
          address={ie.shown === "facebook" ? "http://www.facebook.com" : s.typed}
          typing={ie.shown === "loading"}
          status={ie.shown === "facebook" ? "Terminé" : "Chargement de la page…"}
          loading={ie.shown === "loading"}
        >
          {ie.shown === "loading" ? (
            <div className="ie-content">
              <div className="ie-loading">Connexion à www.facebook.com…</div>
            </div>
          ) : (
            <FacebookPage tab={s.fbTab} />
          )}
        </IeWindow>
      )}

      {phone.shown && (
        <IeWindow
          leaving={phone.leaving}
          front={s.front === "iphone"}
          fermer="iphone-close"
          title={phone.shown === "page" ? "Apple - iPhone — Microsoft Internet Explorer" : "Microsoft Internet Explorer"}
          address={phone.shown === "page" ? "http://www.apple.com/fr/iphone/" : s.typed}
          typing={phone.shown === "loading"}
          status={phone.shown === "page" ? "Terminé" : "Chargement de la page…"}
          loading={phone.shown === "loading"}
        >
          {phone.shown === "loading" ? (
            <div className="ie-content">
              <div className="ie-loading">Connexion à www.apple.com…</div>
            </div>
          ) : (
            <IphonePage plaque={iphone} />
          )}
        </IeWindow>
      )}

      <WiiWindows s={s.wii} />

      <XpTaskbar
        tasks={[
          s.ie !== "closed" && "Internet Explorer",
          s.iphone !== "closed" && "Apple - iPhone",
          s.wii.explorer && "Nintendo Wii",
          s.wii.props && "Propriétés de Nintendo Wii",
        ]}
      />
    </div>
  );
}

function XpIcon({
  label, cls, sim, selected,
}: { label: string; cls: string; sim?: string; selected?: boolean }) {
  return (
    <div className={`xp-icon${selected ? " xp-icon--selected" : ""}`} data-sim={sim}>
      <div className={`xp-icon-img ${cls}`} />
      <span>{label}</span>
    </div>
  );
}

function XpTaskbar({ tasks }: { tasks: (string | false)[] }) {
  return (
    <div className="xp-taskbar">
      <div className="xp-taskbar-left">
        <div className="xp-start-btn">
          <span className="xp-start-logo" />
          <span className="xp-start-text">démarrer</span>
        </div>
        <div className="xp-taskbar-divider" />
        {tasks.map(label => label && (
          <div key={label} className="xp-task">
            <span className="xp-task-ico" />
            <span className="xp-task-label">{label}</span>
          </div>
        ))}
      </div>
      <div className="xp-systray">
        <span className="xp-systray-icon xp-systray-vol" />
        <span className="xp-systray-icon xp-systray-net" />
        <div className="xp-clock"><Clock /></div>
      </div>
    </div>
  );
}

/* ── IE6 window ────────────────────────────────────────────── */
function IeWindow({
  title, address, typing, status, loading, leaving, front, fermer = "ie-close", children,
}: {
  leaving: boolean; front: boolean; fermer?: string; title: string; address: string; typing: boolean; status: string; loading: boolean; children: ReactNode;
}) {
  return (
    <div className={`ie-window${leaving ? " win-leaving" : ""}`} style={{ zIndex: front ? 12 : 11 }}>
      <div className="ie-titlebar">
        <span className="ie-title">{title}</span>
        <div className="ie-winbtns">
          <span className="ie-btn ie-min">_</span>
          <span className="ie-btn ie-max">□</span>
          <span className="ie-btn ie-close" data-sim={fermer}>✕</span>
        </div>
      </div>
      <div className="ie-menubar">
        <span>Fichier</span><span>Edition</span><span>Affichage</span>
        <span>Favoris</span><span>Outils</span><span>?</span>
      </div>
      <div className="ie-toolbar">
        <span className="ie-navbtn">◀</span>
        <span className="ie-navbtn">▶</span>
        <span className="ie-navbtn ie-stop">✕</span>
        <span className="ie-navbtn">↻</span>
        <span className="ie-navbtn ie-home">⌂</span>
        <div className="ie-addressbar">
          <span className="ie-address-label">Adresse</span>
          <div className="ie-address-input">
            {address}
            {typing && <span className="ie-cursor">|</span>}
          </div>
          <span className="ie-go">OK</span>
        </div>
      </div>
      {children}
      <div className="ie-statusbar">
        <span>{status}</span>
        {loading ? (
          <div className="ie-progress-bar"><div className="ie-progress-fill" /></div>
        ) : (
          <span className="ie-zone">Internet</span>
        )}
      </div>
    </div>
  );
}

/* ── Facebook 2006 ─────────────────────────────────────────── */
const FB_TABS: { id: FbTab; label: string }[] = [
  { id: "feed", label: "Fil d'actualité" },
  { id: "histoire", label: "Histoire" },
  { id: "impact", label: "Impact" },
  { id: "chiffres", label: "En chiffres" },
];

// Les amis en ligne : l'équipe qui a créé le musée (les crédits de l'accueil)
const EQUIPE = ["Nassima A.", "Ahmed Yasser A.", "Elliot B.", "Lucas C.", "Inès M.", "Gabriel R.", "Hugo S."];

function FacebookPage({ tab }: { tab: FbTab }) {
  return (
    <div className="fb-page">
      <div className="fb-header">
        <span className="fb-logo-text">facebook</span>
        <div className="fb-header-right">
          <span className="fb-search">Rechercher des personnes</span>
          <span className="fb-header-link">Accueil</span>
          <span className="fb-header-sep">·</span>
          <span className="fb-header-link">Déconnexion</span>
        </div>
      </div>

      <div className="fb-body">
        <div className="fb-left-col">
          <div className="fb-left-profile">
            <FbAvatar seed={0} size={40} />
            <div>
              <div className="fb-left-name">Visiteur</div>
              <div className="fb-left-sub">Voir mon profil</div>
            </div>
          </div>
          <div className="fb-left-nav" role="tablist" aria-label="Sections">
            {FB_TABS.map(t => (
              <div
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                className={`fb-left-item${tab === t.id ? " fb-left-item--active" : ""}`}
                data-sim={`fb-tab-${t.id}`}
              >
                {t.label}
              </div>
            ))}
            {["Messages", "Photos", "Groupes"].map(l => (
              <div key={l} className="fb-left-item fb-left-item--inert">{l}</div>
            ))}
          </div>
          <div className="fb-left-box">
            <div className="fb-left-box-title">Amis en ligne <span className="fb-online-count">{EQUIPE.length}</span></div>
            {EQUIPE.map((n, i) => ({ n, s: i })).map(f => (
              <div key={f.n} className="fb-online-friend">
                <span className="fb-online-dot" />
                <FbAvatar seed={f.s} size={16} />
                <span>{f.n}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="fb-feed">
          {tab === "feed" ? <FbFeed /> : <FbInfo key={tab} tab={tab} />}
        </div>

        <div className="fb-right-col">
          <div className="fb-right-box">
            <div className="fb-right-box-title">Suggestions d'amis</div>
            {[{ n: "Pierre Dupont", m: "3 amis en commun", s: 4 }, { n: "Marie Durand", m: "5 amis en commun", s: 5 }].map(s => (
              <div key={s.n} className="fb-suggestion">
                <FbAvatar seed={s.s} size={28} />
                <div className="fb-sug-info">
                  <div className="fb-sug-name">{s.n}</div>
                  <div className="fb-sug-mutual">{s.m}</div>
                </div>
                <span className="fb-add-btn">+ Ajouter</span>
              </div>
            ))}
          </div>
          <div className="fb-right-box">
            <div className="fb-right-box-title">Anniversaires</div>
            <div className="fb-birthday"><strong>Marie D.</strong> fête son anniversaire aujourd'hui.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FbFeed() {
  return (
    <>
      <div className="fb-publisher">
        <FbAvatar seed={0} size={32} />
        <span className="fb-publisher-input">Quoi de neuf ?</span>
        <span className="fb-share-btn">Partager</span>
      </div>
      <FbPost seed={1} name="L'équipe Facebook" time="il y a 2 h"
        text="Bienvenue sur Facebook. Retrouvez vos amis, partagez vos photos et suivez leurs nouvelles."
        likes={1204} comments={38} />
      <FbPost seed={2} name="Sophie Lefebvre" time="il y a 4 h"
        text="Incroyable, tout le monde est sur Facebook maintenant ! Le monde devient vraiment connecté."
        likes={47} comments={6} />
      <FbPost seed={3} name="Jean-Pierre Martin" time="hier"
        text="J'ai retrouvé des amis perdus de vue depuis le lycée grâce à ce site. Merci Facebook !"
        likes={89} comments={12} />
    </>
  );
}

/* Short museum copy — check dates and figures before final. */
function FbInfo({ tab }: { tab: Exclude<FbTab, "feed"> }) {
  if (tab === "histoire") {
    return (
      <div className="fb-panel">
        <h3>Histoire</h3>
        <ul className="fb-timeline">
          <li><b>2004</b> Facebook naît à Harvard, d'abord réservé aux étudiants.</li>
          <li><b>2006</b> Le Fil d'actualité arrive : les nouvelles de vos amis viennent à vous.</li>
          <li><b>2006</b> Le site s'ouvre à toute personne de 13 ans et plus.</li>
        </ul>
      </div>
    );
  }
  if (tab === "impact") {
    return (
      <div className="fb-panel">
        <h3>Impact</h3>
        <ul className="fb-bullets">
          <li>Le web devient social : on y retrouve des personnes, pas seulement des pages.</li>
          <li>Profil, mur, « poke » : de nouveaux gestes pour se parler en ligne.</li>
          <li>L'information circule d'ami en ami, sans qu'on la cherche.</li>
        </ul>
      </div>
    );
  }
  return (
    <div className="fb-panel">
      <h3>En chiffres</h3>
      <div className="fb-stats">
        <div className="fb-stat"><b>2004</b><span>année de création</span></div>
        <div className="fb-stat"><b>≈ 12 M</b><span>utilisateurs fin 2006</span></div>
        <div className="fb-stat"><b>1 Md</b><span>utilisateurs en 2012</span></div>
      </div>
    </div>
  );
}

/* tiny deterministic avatar — shapes from a seed, no images */
function FbAvatar({ seed, size }: { seed: number; size: number }) {
  const hues = [210, 340, 120, 30, 270, 180, 50];
  const h = hues[seed % hues.length];
  const r = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }} aria-hidden="true">
      <rect width={size} height={size} fill={`hsl(${h},40%,72%)`} />
      <ellipse cx={r} cy={size * 0.78} rx={r * 0.7} ry={r * 0.45} fill={`hsl(${h},35%,55%)`} />
      <circle cx={r} cy={size * 0.38} r={r * 0.38} fill={`hsl(${h},30%,82%)`} />
    </svg>
  );
}

function FbPost({ seed, name, time, text, likes, comments }:
  { seed: number; name: string; time: string; text: string; likes: number; comments: number }) {
  return (
    <div className="fb-post">
      <FbAvatar seed={seed} size={36} />
      <div className="fb-post-body">
        <div className="fb-post-meta">
          <span className="fb-post-name">{name}</span>
          <span className="fb-post-time">{time}</span>
        </div>
        <div className="fb-post-text">{text}</div>
        <div className="fb-post-actions">
          <span className="fb-action fb-action--like">J'aime · {likes}</span>
          <span className="fb-action">{comments} commentaires</span>
          <span className="fb-action">Partager</span>
        </div>
      </div>
    </div>
  );
}

/* ── The iPhone page, as it looked on the web in 2007 ─────────
   Brushed-silver navigation bar, a big white product page, the phone on
   the left, and the museum label in the right-hand column. */
const APPLE_NAV = ["Store", "Mac", "iPod + iTunes", "iPhone", "Téléchargements", "Assistance"];

function IphonePage({ plaque }: { plaque: MuseumObjectData }) {
  return (
    <div className="ap-page">
      <div className="ap-nav">
        <span className="ap-nav-logo" aria-hidden="true" />
        {APPLE_NAV.map(l => (
          <span key={l} className={`ap-nav-item${l === "iPhone" ? " ap-nav-item--on" : ""}`}>{l}</span>
        ))}
        <span className="ap-nav-search">Rechercher</span>
      </div>

      <div className="ap-hero">
        <div className="ap-hero-phone">
          <div className="xpi-phone">
            <span className="xpi-speaker" />
            <div className="xpi-screen">
              <IphoneScreen baseDelay={0.3} />
            </div>
            <span className="xpi-home" />
          </div>
        </div>

        <div className="ap-hero-text">
          <h2>iPhone</h2>
          <p className="ap-tagline">Apple réinvente le téléphone.</p>
          <div className="ap-features">
            <div><b>Un téléphone révolutionnaire</b><span>Appeler en touchant un nom ou une photo.</span></div>
            <div><b>Un iPod à écran large</b><span>Musique et vidéos sur un écran de 3,5 pouces.</span></div>
            <div><b>Internet dans la poche</b><span>Le vrai web, le courrier et les plans, du bout des doigts.</span></div>
          </div>

          <aside className="ap-cartel" aria-label={`Cartel : ${plaque.name}`}>
            <div className="ap-cartel-head">
              <span>{plaque.inventoryNumber}</span>
              <span>{plaque.year}</span>
            </div>
            <p>{plaque.plaque.descriptionHistorique}</p>
            <p><em>{plaque.plaque.pourquoiCestImportant}</em></p>
          </aside>
        </div>
      </div>

      <div className="ap-footer">Copyright © 2007 · Tous droits réservés · Plan du site</div>
    </div>
  );
}

/* ── iPhone 2G home screen ─────────────────────────────────── */
interface AppDef { label: string; glyph: string; from: string; to: string; ink?: string }

// The 2007 home screen: twelve apps in the grid, the four classics in the dock.
const GRID_APPS: AppDef[] = [
  { label: "SMS",         glyph: "✉", from: "#7ee06a", to: "#2fa83a" },
  { label: "Calendrier",  glyph: "27", from: "#ffffff", to: "#dcdcdc", ink: "#d9342b" },
  { label: "Photos",      glyph: "❁", from: "#ffd45c", to: "#f08a1c" },
  { label: "Appareil",    glyph: "◉", from: "#9aa3ad", to: "#4b535c" },
  { label: "YouTube",     glyph: "▶", from: "#f05a4f", to: "#b5160c" },
  { label: "Bourse",      glyph: "↗", from: "#3a3f46", to: "#0f1114" },
  { label: "Plans",       glyph: "⌖", from: "#7fd37a", to: "#2d8bd6" },
  { label: "Météo",       glyph: "☀", from: "#5db7f5", to: "#1d6fd1" },
  { label: "Horloge",     glyph: "◔", from: "#3a3a3c", to: "#0a0a0b" },
  { label: "Calculette",  glyph: "±", from: "#8a8f96", to: "#3a3d42" },
  { label: "Notes",       glyph: "✎", from: "#fff08a", to: "#f2c935", ink: "#6b5200" },
  { label: "Réglages",    glyph: "⚙", from: "#c4c9cf", to: "#7b8189" },
];
const DOCK_APPS: AppDef[] = [
  { label: "Téléphone", glyph: "☎", from: "#7ee06a", to: "#2fa83a" },
  { label: "Mail",      glyph: "✉", from: "#6cc0ff", to: "#1b6fe0" },
  { label: "Safari",    glyph: "◎", from: "#7ccaff", to: "#2a7be0" },
  { label: "iPod",      glyph: "♫", from: "#ffb24d", to: "#e0620e" },
];

function AppIcon({ app, className }: { app: AppDef; className: string }) {
  return (
    <div
      className={className}
      style={{ background: `linear-gradient(to bottom, ${app.from}, ${app.to})`, color: app.ink ?? "#fff" }}
    >
      <span className="iphone-glyph">{app.glyph}</span>
      <div className="iphone-app-gloss" />
    </div>
  );
}

/** baseDelay: seconds before the icons start popping in (matches the morph timeline). */
export function IphoneScreen({ baseDelay = 3.6 }: { baseDelay?: number }) {
  return (
    <div className="iphone-screen">
      <div className="iphone-status">
        <span>Orange F</span>
        <span className="iphone-time">9:42</span>
        <span className="iphone-battery" />
      </div>
      <div className="iphone-icons">
        {GRID_APPS.map((app, i) => (
          <div key={app.label} className="iphone-app" style={{ animationDelay: `${baseDelay + i * 0.05}s` }}>
            <AppIcon app={app} className="iphone-app-icon" />
            <span className="iphone-app-label">{app.label}</span>
          </div>
        ))}
      </div>
      <div className="iphone-dots"><i className="on" /><i /><i /><i /></div>
      <div className="iphone-dock">
        {DOCK_APPS.map(app => (
          <AppIcon key={app.label} app={app} className="iphone-dock-icon" />
        ))}
      </div>
    </div>
  );
}