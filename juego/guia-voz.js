// Una indicación vigente por vez. Las pistas visuales funcionan incluso sin sintetizador.
const RITMO = 0.92;
export function crearGuiaVoz(alFallar) {
  const motor = window.speechSynthesis;
  const disponible = !!(motor && window.SpeechSynthesisUtterance);
  let clave = '', actual = null;
  function parar() {
    clave = '';
    if (!actual) return;
    actual = null;
    motor.cancel();
  }
  function decir(id, texto) {
    if (!disponible || clave === id) return;
    parar();
    clave = id;
    if (!texto) return;
    try {
      const frase = actual = new SpeechSynthesisUtterance(texto);
      const voces = motor.getVoices().filter(v => /^es([-_]|$)/i.test(v.lang));
      const voz = voces.find(v => v.localService) || voces[0];
      if (voz) frase.voice = voz;
      frase.lang = voz?.lang || 'es-VE';
      frase.rate = RITMO;
      frase.onend = () => { if (actual === frase) actual = null; };
      frase.onerror = () => { if (actual === frase) { actual = null; alFallar(); } };
      motor.speak(frase);
    } catch { actual = null; alFallar(); }
  }
  return { disponible, parar, decir };
}
