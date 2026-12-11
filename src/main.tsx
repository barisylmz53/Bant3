import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { LangProvider } from './app/LangProvider';
import { unlockAudio } from './app/sound';
import './styles.css';

// iOS Safari user-scalable=no'yu yok sayar: iki parmakla yakınlaştırmayı engelle.
document.addEventListener(
  'gesturestart',
  (e) => {
    e.preventDefault();
  },
  { passive: false },
);

// iOS Safari sesi ancak bir dokunuştan sonra açar: ilk dokunuşta kilidi aç.
const unlock = () => {
  unlockAudio();
  window.removeEventListener('pointerdown', unlock);
  window.removeEventListener('keydown', unlock);
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

const root = document.getElementById('root');
if (!root) throw new Error('#root bulunamadı');

createRoot(root).render(
  <StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </StrictMode>,
);
