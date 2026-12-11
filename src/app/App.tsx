import { useState } from 'react';
import { Game } from './Game';
import { useLang } from './i18n';
import { Menu, type GameMode } from './Menu';

/** Ekranlar: açılışta ana menü, seçilen modda oyun. Her oyun temiz durumla başlar. */
export function App() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [round, setRound] = useState(0);
  const { t } = useLang();

  return (
    <>
      {mode === null ? (
        <Menu
          onStart={(m) => {
            setRound((r) => r + 1);
            setMode(m);
          }}
        />
      ) : (
        <Game
          key={round}
          mode={mode}
          onExit={() => {
            setMode(null);
          }}
        />
      )}
      <div className="rotate-hint" aria-hidden="true">
        <span className="rotate-icon">⟳</span>
        {t.game.rotate}
      </div>
    </>
  );
}
