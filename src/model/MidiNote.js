import { noteNumberFor } from "../utils/pitch.js";
import ChannelEvent from "./event/ChannelEvent.js";

export default class MidiNote {
    #on;
    #off;

    constructor(on, off) {
        this.#on = on;
        this.#off = off;
    }

    get number() {
        return this.#on.note;
    }

    set number(noteNumber) {
        if (!Number.isInteger(noteNumber) || noteNumber < 0 || noteNumber > 127) {
            throw new RangeError('Note number must be between 0 and 127');
        }

        this.#on.note = noteNumber;
        this.#off.note = noteNumber;
    }

    get name() {
        return this.#on.noteName;
    }

    get pitchClass() {
        return this.#on.pitchClass;
    }

    set pitchClass(pitchClass) {
        this.number = noteNumberFor(pitchClass, this.octave);
    }

    get octave() {
        return this.#on.octave;
    }

    set octave(octave) {
        this.number = noteNumberFor(this.pitchClass, octave);
    }

    get frequency() {
        return this.#on.frequency;
    }

    get channel() {
        return this.#on.channel;
    }

    set channel(channel) {
        this.#on.channel = channel;
        this.#off.channel = channel;
    }

    get velocity() {
        return this.#on.velocity;
    }

    set velocity(velocity) {
        if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) {
            throw new RangeError('Attack velocity must be between 1 and 127');
        }

        this.#on.velocity = velocity;
    }

    get releaseVelocity() {
        return this.#off.type === ChannelEvent.TYPE.NOTE_OFF
            ? this.#off.velocity
            : undefined;
    }

    get tick() {
        return this.#on.tick;
    }

    set tick(tick) {
        // TODO
    }

    get endTick() {
        return this.#off.tick;
    }

    set endTick(tick) {
        // TODO
    }

    get duration() {
        return this.endTick - this.tick;
    }

    set duration(duration) {
        // TODO
    }
}