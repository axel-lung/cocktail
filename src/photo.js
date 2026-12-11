// Prépare une image choisie par l'utilisateur : carré centré, réduit et compressé
// dans le navigateur. Une photo de téléphone de plusieurs Mo tombe autour de 100 ko.
const SIZE = 900;

const toBlob = (canvas, type) => new Promise((done) => { canvas.toBlob(done, type, 0.85); });

// bg : couleur de la carte, pour remplir les zones transparentes là où il le faut.
export async function preparePhoto(file, bg) {
  let img;
  try {
    img = await createImageBitmap(file);
  } catch {
    throw new Error('Cette image est illisible. Essaie avec un fichier JPG ou PNG.');
  }
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(side, SIZE);
  const g = canvas.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  img.close();

  let blob = await toBlob(canvas, 'image/webp');
  if (blob?.type !== 'image/webp') { // Safari ne sait pas créer de WebP ; le JPEG n'a pas de transparence
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = bg;
    g.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, 'image/jpeg');
  }
  if (!blob) throw new Error('Impossible de préparer cette image.');
  // Aperçu en data: (la politique de sécurité du site refuse les adresses blob:).
  const url = await new Promise((done, failed) => {
    const r = new FileReader();
    r.onload = () => done(r.result);
    r.onerror = () => failed(new Error('Impossible de préparer cette image.'));
    r.readAsDataURL(blob);
  });
  return { blob, url };
}
