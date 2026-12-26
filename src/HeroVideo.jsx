import { useEffect, useRef, useState } from 'react';
import { Icon, IC } from './components.jsx';

const DELAY = 3000; // temps d'affichage de la photo, au début puis entre deux lectures

// Animations réduites ou économie de données : la vidéo attend qu'on la lance.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean(navigator.connection?.saveData);

// Vidéo muette posée sur la photo de la recette : photo, vidéo, photo, vidéo…
// Elle n'apparaît qu'une fois la lecture vraiment commencée ; en cas de souci, la photo reste.
export default function HeroVideo({ src }) {
  const ref = useRef(null);
  const delay = useRef(DELAY);
  const [auto, setAuto] = useState(() => !calm());
  const [visible, setVisible] = useState(true);
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const running = auto && visible;

  // En pause quand on a fait défiler la page plus bas.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    if (!running) { v.pause(); return undefined; }
    const play = () => {
      delay.current = DELAY;
      // Refusée par le navigateur (iPhone en mode économie d'énergie) : reste le bouton.
      v.play().catch((e) => { if (e.name === 'NotAllowedError') setAuto(false); });
    };
    if (shown) { play(); return undefined; } // reprise là où elle en était
    const t = setTimeout(play, delay.current);
    return () => clearTimeout(t);
  }, [running, shown]);

  if (failed) return null;
  const toggle = () => { delay.current = 0; setAuto(!auto); };
  return (
    <>
      <video ref={ref} src={src} muted playsInline preload={auto ? 'auto' : 'none'} tabIndex={-1} aria-hidden="true"
        className={`hero-video${shown ? ' on' : ''}`}
        onPlaying={() => setShown(true)} onEnded={() => setShown(false)} onError={() => setFailed(true)} />
      <button type="button" className="icon-btn hero-play" aria-label={auto ? 'Mettre la vidéo en pause' : 'Lire la vidéo'} onClick={toggle}>
        <Icon d={auto ? IC.pause : IC.play} size={20} sw={2.6} />
      </button>
    </>
  );
}
