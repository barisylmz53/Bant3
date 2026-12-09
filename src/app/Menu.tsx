import { useState } from 'react';

export type GameMode = 'training' | 'versus';

interface ModeCard {
  readonly id: GameMode | 'online';
  readonly title: string;
  readonly subtitle: string;
  readonly tag: string;
  readonly accent: string;
  readonly icon: 'target' | 'duel' | 'globe';
}

const MODES: readonly ModeCard[] = [
  {
    id: 'training',
    title: 'Antrenman',
    subtitle: 'Topları istediğin yere koy, atışı tekrar dene',
    tag: 'Tek kişilik',
    accent: '#4fd18b',
    icon: 'target',
  },
  {
    id: 'versus',
    title: '1v1 Offline',
    subtitle: 'Aynı cihazda sırayla, 15 sayıya',
    tag: 'İki kişilik',
    accent: '#3fa9f5',
    icon: 'duel',
  },
  {
    id: 'online',
    title: 'Online',
    subtitle: 'Arkadaşınla ya da rakip bularak oyna',
    tag: 'Yakında',
    accent: '#b58cff',
    icon: 'globe',
  },
];

/** Açılış menüsü: oyun modu seçimi ve kısa kurallar. */
export function Menu({ onStart }: { onStart: (mode: GameMode) => void }) {
  const [help, setHelp] = useState(false);

  return (
    <main className="menu-screen" data-testid="main-menu">
      <div className="menu-glow" aria-hidden="true" />
      <header className="menu-head">
        <div className="logo" aria-hidden="true">
          <span className="logo-ball white" />
          <span className="logo-ball yellow" />
          <span className="logo-ball red" />
        </div>
        <h1>Bant3</h1>
        <p>3 bant karambol · gerçek fizik</p>
      </header>

      <nav className="modes" aria-label="Oyun modları">
        {MODES.map((m) => {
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
          Nasıl oynanır?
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
            aria-label="Nasıl oynanır"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <h2>Nasıl oynanır?</h2>
            <ul>
              <li>
                <b>Sayı:</b> ıstaka topun diğer iki topa da değmeli ve ikinci topa değmeden önce en
                az <b>3 banda</b> çarpmalı.
              </li>
              <li>
                <b>Nişan:</b> masaya dokun ya da sürükle. Hayalet top nereye değeceğini, alttaki
                gösterge ne kadar dolu vuracağını söyler.
              </li>
              <li>
                <b>Falso:</b> sol alttaki topa dokun. Üst takip, alt geri, yanlar sağ/sol falso.
              </li>
              <li>
                <b>Güç ve vuruş:</b> sağdaki çubukla gücü ayarla, VUR'a bas.
              </li>
              <li>
                <b>Antrenman:</b> Taşı ile topları istediğin yere koy, Tekrar ile son atışı yeniden
                dene.
              </li>
            </ul>
            <button
              type="button"
              className="shoot"
              onClick={() => {
                setHelp(false);
              }}
            >
              Anladım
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
