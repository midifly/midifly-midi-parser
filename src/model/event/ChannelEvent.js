import { PITCH_CLASSES } from "../../constants.js";
import { MidiParseError } from "../../errors.js";
import { noteNumberFor, noteToFrequency, noteToName, noteToOctave, noteToPitchClass } from "../../utils/pitch.js";
import MidiEvent, { eventHandlers } from "./MidiEvent.js";

const noteProps = {
    octave: {
        get() {
            return noteToOctave(this.note);
        },
        set(octave) {
            this.note = noteNumberFor(this.pitchClass, octave);
        }
    },
    pitchClass: {
        get() {
            return noteToPitchClass(this.note);
        },
        set(pitchClass) {
            this.note = noteNumberFor(pitchClass, this.octave);
        }
    },
    noteName: {
        get() {
            return noteToName(this.note);
        }
    },
    frequency: {
        get() {
            return noteToFrequency(this.note);
        }
    }
};

const noteHandler = {
    ...eventHandlers.uint7Fields(['note', 'velocity']),

    props: {
        ...noteProps,
        isRelease: {
            get() {
                return this.type === ChannelEvent.TYPE.NOTE_OFF || this.velocity === 0;
            }
        }
    }
};

export default class ChannelEvent extends MidiEvent {
    static supportsRunningStatus = true;

    static TYPE = Object.freeze({
        NOTE_OFF: 0x8,
        NOTE_ON: 0x9,
        POLY_KEY_PRESSURE: 0xa,
        CONTROLLER_CHANGE: 0xb,
        PROGRAM_CHANGE: 0xc,
        CHANNEL_PRESSURE: 0xd,
        PITCH_BEND: 0xe
    });

    static CONTROLLER = Object.freeze({
        BANK_SELECT: 0,
        MODULATION: 1,
        VOLUME: 7,
        PAN: 10,
        EXPRESSION: 11,
        SUSTAIN: 64,
        // ...
        ALL_SOUND_OFF: 120,
        RESET_ALL_CONTROLLERS: 121,
        LOCAL_CONTROL: 122,
        ALL_NOTES_OFF: 123,
        OMNI_MODE_OFF: 124,
        OMNI_MODE_ON: 125,
        MONO_MODE_ON: 126,
        POLY_MODE_ON: 127
    });

    static #handlers = {
        [ChannelEvent.TYPE.NOTE_OFF]: noteHandler,
        [ChannelEvent.TYPE.NOTE_ON]: noteHandler,
        [ChannelEvent.TYPE.POLY_KEY_PRESSURE]: {
            ...eventHandlers.uint7Fields(['note', 'pressure']),
            props: noteProps
        },
        [ChannelEvent.TYPE.CONTROLLER_CHANGE]: {
            ...eventHandlers.uint7Fields(['controller', 'value']),
            props: {
                isChannelMode: {
                    get() {
                        return this.controller >= ChannelEvent.CONTROLLER.ALL_SOUND_OFF;
                    }
                }
            },
            validate({ controller, value }) {
                if (controller < ChannelEvent.CONTROLLER.ALL_SOUND_OFF) {
                    return;
                }
                if (controller === ChannelEvent.CONTROLLER.LOCAL_CONTROL) {
                    if (value !== 0 && value !== 127) {
                        throw new MidiParseError('Local control must be either 0 or 127');
                    }
                } else if (controller === ChannelEvent.CONTROLLER.MONO_MODE_ON) {
                    if (value > 16) {
                        throw new MidiParseError('Mono mode cannot exceed 16 channels');
                    }
                } else if (value !== 0) {
                    throw new MidiParseError(`Controller ${controller} requires a value of 0`);
                }
            }
        },
        [ChannelEvent.TYPE.PROGRAM_CHANGE]: eventHandlers.uint7Fields(['program']),
        [ChannelEvent.TYPE.CHANNEL_PRESSURE]: eventHandlers.uint7Fields(['pressure']),
        [ChannelEvent.TYPE.PITCH_BEND]: {
            ...eventHandlers.uint7Fields(['lsb', 'msb']),
            props: {
                value: {
                    get() {
                        if (this.lsb === undefined || this.msb === undefined) {
                            return undefined;
                        }

                        return (this.msb << 7) | this.lsb;
                    },
                    set(value) {
                        if (!Number.isInteger(value) || value < 0 || value > 0x3fff) {
                            throw new RangeError('Pitch bend must be between 0 and 16383');
                        }

                        this.lsb = value & 0x7f;
                        this.msb = value >>> 7;
                    }
                },
                normalized: {
                    get() {
                        if (this.value === undefined) {
                            return undefined;
                        }

                        const offset = this.value - 0x2000;
                        return offset / (offset < 0 ? 0x2000 : 0x1fff);
                    },
                    set(value) {
                        if (!Number.isFinite(value) || value < -1 || value > 1) {
                            throw new RangeError('Normalized pitch bend must be between -1 and 1');
                        }

                        this.value = Math.round(value * (value < 0 ? 0x2000 : 0x1fff)) + 0x2000;
                    }
                }
            }
        }
    }

    #status;

    constructor(status) {
        super();

        if (!ChannelEvent.supportsStatus(status)) {
            throw new RangeError(`Invalid channel status: ${status}`);
        }

        this.#status = status;

        const props = ChannelEvent.#handlers[status >>> 4]?.props;
        if (props) {
            Object.defineProperties(this, props);
        }
    }

    get status() {
        return this.#status;
    }

    get channel() {
        return this.#status & 0x0f;
    }

    set channel(channel) {
        if (!Number.isInteger(channel) || channel < 0 || channel > 15) {
            throw new RangeError('Channel must be between 0 and 15');
        }

        this.#status = (this.status & 0xf0) | channel;
    }
    
    get type() {
        return this.#status >>> 4;
    }
    
    static supportsStatus(status) {
        return Number.isInteger(status) && status >= 0x80 && status < 0xf0;
    }

    static readBody(reader, status, options) {
        const event = new ChannelEvent(status);
        const handler = ChannelEvent.#handlers[event.type];

        if (!handler) {
            throw new MidiParseError('Unsupported channel event');
        }
        if (reader.remaining < handler.byteLength) {
            throw new MidiParseError(`Truncated channel event. Expected ${handler.byteLength} bytes, only ${reader.remaining} available`);
        }

        // Read event body
        Object.assign(event, handler.read(reader));

        // Validate event
        if (options?.strict) {
            handler.validate?.(event);
        }

        return event;
    }

    writeBody(writer) {
        ChannelEvent.#handlers[this.type].write(writer, this);
    }
}