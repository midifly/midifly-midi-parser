import { PITCH_CLASSES } from "../constants.js";

export function noteNumberFor(pitchClass, octave) {
    const pc = PITCH_CLASSES.indexOf(pitchClass);

    if (pc === -1) {
        throw new RangeError(`Invalid pitch class: ${pitchClass}`);
    }
    if (!Number.isInteger(octave)) {
        throw new RangeError('Octave must be an integer');
    }

    const note = (octave + 1) * 12 + pc;

    if (note < 0 || note > 127) {
        throw new RangeError(`Invalid MIDI note: ${pitchClass}${octave}`);
    }

    return note;
}

export function noteToName(note) {
    if (note === undefined) {
        return undefined;
    }

    return `${noteToPitchClass(note)}${noteToOctave(note)}`;
}

export function nameToNote(name) {
    // todo
}

export function noteToFrequency(note, tuning = 440) {
    if (note === undefined) {
        return undefined;
    }
    
    return tuning * 2 ** ((note - 69) / 12);
}

export function frequencyToNote(frequency, tuning = 440) {
    // todo
}

export function noteToOctave(note) {
    if (note === undefined) {
        return undefined;
    }

    return Math.floor(note / 12) - 1;
}

export function noteToPitchClass(note) {
    if (note === undefined) {
        return undefined;
    }

    return PITCH_CLASSES[note % 12];
}