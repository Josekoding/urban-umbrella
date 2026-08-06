export type AudioSourceKind = 'microphone' | 'file';

/**
 * Thin wrapper around the Web Audio API that can pipe either a microphone stream or an
 * <audio> element (playing a user-selected file) into an AnalyserNode. Only one source is
 * live at a time; switching sources tears down the previous graph.
 */
export class AudioEngine {
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private freqBuffer: Float32Array<ArrayBuffer> | null = null;

  private ensureContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 4096;
      this.analyser.smoothingTimeConstant = 0.4;
      this.freqBuffer = new Float32Array(this.analyser.frequencyBinCount);
    }
    return this.context;
  }

  get sampleRate(): number {
    return this.context?.sampleRate ?? 44100;
  }

  get fftSize(): number {
    return this.analyser?.fftSize ?? 4096;
  }

  private disconnectSource(): void {
    this.sourceNode?.disconnect();
    this.sourceNode = null;
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) track.stop();
      this.micStream = null;
    }
  }

  async useMicrophone(): Promise<void> {
    const context = this.ensureContext();
    await context.resume();
    this.disconnectSource();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.micStream = stream;
    const node = context.createMediaStreamSource(stream);
    node.connect(this.analyser!);
    this.sourceNode = node;
  }

  /** Route an <audio> element's output (and speakers) through the analyser. */
  async useAudioElement(element: HTMLAudioElement): Promise<void> {
    const context = this.ensureContext();
    await context.resume();
    this.disconnectSource();
    const node = context.createMediaElementSource(element);
    node.connect(this.analyser!);
    node.connect(context.destination);
    this.sourceNode = node;
  }

  /** Read the current spectrum snapshot (dB magnitudes). Reuses an internal buffer. */
  getFrequencyData(): Float32Array {
    if (!this.analyser || !this.freqBuffer) return new Float32Array(0);
    this.analyser.getFloatFrequencyData(this.freqBuffer);
    return this.freqBuffer;
  }

  stop(): void {
    this.disconnectSource();
  }

  async close(): Promise<void> {
    this.disconnectSource();
    if (this.context) {
      await this.context.close();
      this.context = null;
      this.analyser = null;
      this.freqBuffer = null;
    }
  }
}
