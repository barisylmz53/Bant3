import { useState } from 'react';
import { LANGS, useLang, type Dict } from './i18n';

export type GameMode = 'training' | 'versus';

interface ModeCard {
  readonly id: GameMode | 'online';
  readonly title: string;
  readonly subtitle: string;
  readonly tag: string;
  readonly accent: string;
  readonly icon: 'target' | 'duel' | 'globe';
}

function modes(t: Dict): readonly ModeCard[] {
  return [
    {
      id: 'training',
      title: t.menu.trainingTitle,
      subtitle: t.menu.trainingSub,
      tag: t.menu.trainingTag,
      accent: '#4fd18b',
      icon: 'target',
    },
    {
      id: 'versus',
      title: t.menu.versusTitle,
      subtitle: t.menu.versusSub,
      tag: t.menu.versusTag,
      accent: '#3fa9f5',
      icon: 'duel',
    },
    {
      id: 'online',
      title: t.menu.onlineTitle,
      subtitle: t.menu.onlineSub,
      tag: t.menu.onlineTag,
      accent: '#b58cff',
      icon: 'globe',
    },
  ];
}

/** Açılış menüsü: oyun modu seçimi ve kısa kurallar. */
export function Menu({ onStart }: { onStart: (mode: GameMode) => void }) {
  const [help, setHelp] = useState(false);
  const { t, lang, setLang } = useLang();

  return (
    <main className="menu-screen" data-testid="main-menu">
      <div className="menu-glow" aria-hidden="true" />
      <div className="lang-switch" role="group" aria-label={t.menu.language}>
        {LANGS.map((l) => (
          <button
            key={l}
            type="button"
            className={l === lang ? 'on' : undefined}
            aria-pressed={l === lang}
            data-testid={`lang-${l}`}
            onClick={() => {
              setLang(l);
            }}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <header className="menu-head">
        <div className="logo" aria-hidden="true">
          <span className="logo-ball white" />
          <span className="logo-ball yellow" />
          <span className="logo-ball red" />
        </div>
        <h1>Bant3</h1>
        <p>{t.menu.tagline}</p>
      </header>

      <nav className="modes" aria-label={t.menu.modes}>
        {modes(t).map((m) => {
          const soon = m.id === 'online';
          return (
            <button
              key={m.id}
              type="button"
              className={soon ? 'mode-card soon' : 'mode-card'}
              style={{ ['--accent' as string]: m.accent }}
              disabled={soon}
              aria-describedby={`mode-${m.id}-desc`}
              data-testid={`mode-${m.id}`}
              onClick={() => {
                if (m.id !== 'online') onStart(m.id);
              }}
            >
              <span className="mode-icon" aria-hidden="true">
                <Icon kind={m.icon} />
              </span>
              <span className="mode-title">{m.title}</span>
              <span className="mode-sub" id={`mode-${m.id}-desc`}>
                {m.subtitle}
              </span>
              <span className="mode-tag">{m.tag}</span>
            </button>
          );
        })}
      </nav>

      <footer className="menu-foot">
        <button
          type="button"
          className="ghost"
          onClick={() => {
            setHelp(true);
          }}
        >
          {t.menu.howTo}
        </button>
      </footer>

      {help && (
        <div
          className="sheet-backdrop"
          role="presentation"
          onClick={() => {
            setHelp(false);
          }}
        >
          <section
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t.menu.howTo}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <h2>{t.menu.howTo}</h2>
            <ul>
              {t.menu.help.map(([title, text]) => (
                <li key={title}>
                  <b>{title}</b> {text}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="shoot"
              onClick={() => {
                setHelp(false);
              }}
            >
              {t.menu.gotIt}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

function Icon({ kind }: { kind: ModeCard['icon'] }) {
  const common = {
    width: 30,
    height: 30,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
  };
  if (kind === 'target') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </svg>
    );
  }
  if (kind === 'duel') {
    return (
      <svg {...common}>
        <circle cx="8" cy="12" r="4.5" />
        <circle cx="16" cy="12" r="4.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17" />
    </svg>
  );
}
