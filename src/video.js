import { LIMITS } from '../shared/catalog.js';

const BAD = 'Cette vidéo est illisible. Il faut un fichier MP4 (H.264).';

// Vérifie une vidéo choisie par l'utilisateur : elle est envoyée telle quelle, on
// s'assure donc avant l'envoi qu'elle n'est pas trop lourde et que le navigateur la lit.
// url : adresse blob: pour l'aperçu, à libérer avec URL.revokeObjectURL.
export async function prepareVideo(file) {
  if (file.size > LIMITS.video) {
    throw new Error(`Cette vidéo est trop lourde (${Math.ceil(file.size / 1024 / 1024)} Mo, ${LIMITS.video / 1024 / 1024} Mo maximum).`);
  }
  const blob = new Blob([file], { type: 'video/mp4' });
  const url = URL.createObjectURL(blob);
  const v = document.createElement('video');
  try {
    await new Promise((done, failed) => {
      const t = setTimeout(failed, 15_000);
      v.onloadedmetadata = () => { clearTimeout(t); if (v.videoWidth) done(); else failed(); };
      v.onerror = () => { clearTimeout(t); failed(); };
      v.preload = 'metadata';
      v.muted = true;
      v.src = url;
    });
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(BAD);
  } finally {
    v.onloadedmetadata = v.onerror = null;
    v.removeAttribute('src');
    v.load();
  }
  return { blob, url };
}
