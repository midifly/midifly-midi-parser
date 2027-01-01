export const FRAME_CODES_TO_FPS = Object.freeze({
    // Film
    '-24': 24,
    // PAL/SECAM
    '-25': 25,
    // NTSC drop-frame
    '-29': 30000 / 1001,
    // NTSC non-drop
    '-30': 30
});

export const KEYS = [
    // Major
    'Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#',
    // Minor
    'Abm', 'Ebm', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm', 'Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'A#m'
];

export const PITCH_CLASSES = Object.freeze([
    'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'
]);