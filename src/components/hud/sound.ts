/**
 * Ambiente sonoro generado con Web Audio (sin archivos): un pad grave con filtro.
 * - Tres osciladores ligeramente desafinados + una octava grave, por un paso bajo que "respira" (LFO).
 * - Cada capítulo cambia la nota base (escala pentatónica menor) con un deslizamiento suave.
 * - Empieza apagado; solo se crea el AudioContext cuando la persona lo activa (requisito del navegador).
 */

// La menor pentatónica, en la zona grave (Hz): una nota por capítulo
const NOTES = [55, 65.41, 73.42, 82.41, 98, 110, 82.41, 73.42, 65.41, 61.74, 55];

class Ambient {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private ratios = [1, 1.0045, 0.9955, 0.5]; // desafinado leve + octava grave
  private chapter = 1;
  on = false;

  private build() {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    // El filtro respira muy despacio
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    const base = NOTES[this.chapter % NOTES.length];
    this.oscs = this.ratios.map((r, i) => {
      const o = ctx.createOscillator();
      o.type = i === 3 ? "sine" : "sawtooth";
      o.frequency.value = base * r;
      const g = ctx.createGain();
      g.gain.value = i === 3 ? 0.5 : 0.22;
      o.connect(g).connect(filter);
      o.start();
      return o;
    });
    filter.connect(master).connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
  }

  async toggle(): Promise<boolean> {
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    if (ctx.state === "suspended") await ctx.resume();
    this.on = !this.on;
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(this.on ? 0.045 : 0, ctx.currentTime, this.on ? 0.8 : 0.25);
    return this.on;
  }

  /** Cambio de capítulo: la nota base se desliza en ~1,5 s. */
  setChapter(index: number) {
    if (index === this.chapter) return;
    this.chapter = index;
    if (!this.ctx) return;
    const base = NOTES[index % NOTES.length];
    this.oscs.forEach((o, i) => o.frequency.setTargetAtTime(base * this.ratios[i], this.ctx!.currentTime, 0.5));
  }
}

export const ambient = new Ambient();
