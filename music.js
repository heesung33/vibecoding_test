class TetrisMusic {
    constructor() {
        this.audioCtx = null;
        this.playing = false;
        this.timeout = null;
        this.bpm = 140;
        this.noteIndex = 0;
    }

    init() {
        if (this.audioCtx) return;
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    // Korobeiniki melody (quarter note = 1 beat)
    getMelody() {
        // [note, duration in beats]
        // Notes as MIDI numbers
        return [
            [76, 1], [71, 0.5], [72, 0.5], [74, 1], [72, 0.5], [71, 0.5],
            [69, 1], [69, 0.5], [72, 0.5], [76, 1], [74, 0.5], [72, 0.5],
            [71, 1], [71, 0.5], [72, 0.5], [74, 1], [76, 1],
            [72, 1], [69, 1], [69, 1], [0, 1],

            [0, 0.5], [74, 1], [77, 0.5], [81, 1], [79, 0.5], [77, 0.5],
            [76, 1.5], [72, 0.5], [76, 1], [74, 0.5], [72, 0.5],
            [71, 1], [71, 0.5], [72, 0.5], [74, 1], [76, 1],
            [72, 1], [69, 1], [69, 1], [0, 1],
        ];
    }

    getBass() {
        return [
            [52, 2], [47, 2], [48, 2], [43, 2],
            [52, 2], [47, 2], [48, 2], [43, 2],
            [52, 2], [47, 2], [48, 2], [43, 2],
            [52, 2], [47, 2], [48, 2], [43, 2],
        ];
    }

    midiToFreq(midi) {
        if (midi === 0) return 0;
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    playNote(freq, duration, type, volume) {
        if (!this.audioCtx || freq === 0) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration * 0.9);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        osc.stop(this.audioCtx.currentTime + duration);
    }

    scheduleNext() {
        if (!this.playing) return;

        const melody = this.getMelody();
        const bass = this.getBass();
        const beatDuration = 60 / this.bpm;

        const melodyNote = melody[this.noteIndex % melody.length];
        const bassNote = bass[Math.floor(this.noteIndex / 2) % bass.length];

        const melodyFreq = this.midiToFreq(melodyNote[0]);
        const melodyDur = melodyNote[1] * beatDuration;

        if (melodyFreq > 0) {
            this.playNote(melodyFreq, melodyDur, 'square', 0.08);
        }

        if (this.noteIndex % 2 === 0) {
            const bassFreq = this.midiToFreq(bassNote[0]);
            const bassDur = bassNote[1] * beatDuration;
            if (bassFreq > 0) {
                this.playNote(bassFreq, bassDur, 'triangle', 0.12);
            }
        }

        this.noteIndex++;
        this.timeout = setTimeout(() => this.scheduleNext(), melodyDur * 1000);
    }

    start() {
        this.init();
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
        this.playing = true;
        this.noteIndex = 0;
        this.scheduleNext();
    }

    stop() {
        this.playing = false;
        if (this.timeout) {
            clearTimeout(this.timeout);
            this.timeout = null;
        }
    }

    toggle() {
        if (this.playing) {
            this.stop();
        } else {
            this.start();
        }
        return this.playing;
    }
}
