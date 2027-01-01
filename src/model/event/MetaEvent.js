import ByteReader from "../../binary/ByteReader.js";
import ByteWriter from "../../binary/ByteWriter.js";
import { FRAME_CODES_TO_FPS, KEYS } from "../../constants.js";
import { MidiParseError } from "../../errors.js";
import { readVLQ, writeVLQ } from "../../utils/vlq.js";
import MidiEvent, { eventHandlers } from "./MidiEvent.js";

const frameCodes = Object.keys(FRAME_CODES_TO_FPS).map(Number);

export default class MetaEvent extends MidiEvent {
    static TYPE = Object.freeze({
        SEQUENCE_NUMBER: 0x00,
        TEXT: 0x01,
        COPYRIGHT_NOTICE: 0x02,
        NAME: 0x03,
        INSTRUMENT_NAME: 0x04,
        LYRIC: 0x05,
        MARKER: 0x06,
        CUE_POINT: 0x07,
        PROGRAM_NAME: 0x08,
        DEVICE_NAME: 0x09,
        CHANNEL_PREFIX: 0x20,
        END_OF_TRACK: 0x2f,
        TEMPO: 0x51,
        SMPTE_OFFSET: 0x54,
        TIME_SIGNATURE: 0x58,
        KEY_SIGNATURE: 0x59,
        SEQUENCER_SPECIFIC_META: 0x7f
    });

    static #handlers = {
        [MetaEvent.TYPE.SEQUENCE_NUMBER]: eventHandlers.uint(2),
        [MetaEvent.TYPE.TEXT]: eventHandlers.text,
        [MetaEvent.TYPE.COPYRIGHT_NOTICE]: eventHandlers.text,
        [MetaEvent.TYPE.NAME]: eventHandlers.text,
        [MetaEvent.TYPE.INSTRUMENT_NAME]: eventHandlers.text,
        [MetaEvent.TYPE.LYRIC]: eventHandlers.text,
        [MetaEvent.TYPE.MARKER]: eventHandlers.text,
        [MetaEvent.TYPE.CUE_POINT]: eventHandlers.text,
        [MetaEvent.TYPE.PROGRAM_NAME]: eventHandlers.text,
        [MetaEvent.TYPE.DEVICE_NAME]: eventHandlers.text,
        [MetaEvent.TYPE.CHANNEL_PREFIX]: {
            ...eventHandlers.uint(1),
            validate({ value }) {
                if (value > 15) {
                    throw new MidiParseError(`Invalid channel prefix: ${value}`);
                }
            }
        },
        [MetaEvent.TYPE.END_OF_TRACK]: eventHandlers.empty,
        [MetaEvent.TYPE.TEMPO]: {
            ...eventHandlers.uint(3),
            validate({ value }) {
                if (value === 0) {
                    throw new MidiParseError('Tempo must be greater than zero');
                }
            },
            props: {
                bpm: {
                    get() {
                        return this.value > 0 ? 60_000_000 / this.value : undefined
                    },
                    set(bpm) {
                        if (!Number.isFinite(bpm) || bpm <= 0) {
                            throw new RangeError('BPM must be positive and finite');
                        }

                        const micros = Math.round(60_000_000 / bpm);

                        if (micros < 1 || micros > 0xffffff) {
                            throw new RangeError('Tempo outside the MIDI range');
                        }

                        this.value = micros;
                    }
                }
            }
        },
        [MetaEvent.TYPE.SMPTE_OFFSET]: {
            ...eventHandlers.uint8Fields([
                'hoursAndRate',
                'minutes',
                'seconds',
                'frames',
                'frameFractions'
            ]),
            validate(e) {
                if (e.hoursAndRate & 0x80) {
                    throw new MidiParseError('Invalid SMPTE hours byte');
                }
                if (e.hours > 23) {
                    throw new MidiParseError('Invalid SMPTE hours');
                }
                if (e.minutes > 59) {
                    throw new MidiParseError('Invalid SMPTE minutes');
                }
                if (e.seconds > 59) {
                    throw new MidiParseError('Invalid SMPTE seconds');
                }
                if (e.frames >= Math.ceil(e.fps)) {
                    throw new MidiParseError('Invalid SMPTE frame number');
                }
                if (e.fps > 99) {
                    throw new MidiParseError('Invalid SMPTE frame fraction');
                }
            },
            props: {
                hours: {
                    get() {
                        if (this.hoursAndRate === undefined) {
                            return undefined;
                        }
                        return this.hoursAndRate & 0x1f;
                    },
                    set(hours) {
                        if (!Number.isInteger(hours) || hours < 0 || hours > 23) {
                            throw new RangeError('Hours must be between 0 and 23');
                        }
                        this.hoursAndRate = (this.hoursAndRate & 0xe0) | hours;
                    }
                },
                frameCode: {
                    get() {
                        if (this.hoursAndRate === undefined) {
                            return undefined;
                        }
                        return frameCodes[(this.hoursAndRate >>> 5) & 0x03];
                    },
                    set(frameCode) {
                        const i = frameCodes.indexOf(frameCode);
                        if (i === -1) {
                            throw new RangeError(`Invalid frame code: ${frameCode}`);
                        }

                        this.hoursAndRate = (this.hoursAndRate & 0x9f) | (i << 5);
                    }
                },
                fps: {
                    get() {
                        return FRAME_CODES_TO_FPS[this.frameCode];
                    }
                }
            }
        },
        [MetaEvent.TYPE.TIME_SIGNATURE]: {
            ...eventHandlers.uint8Fields([
                'numerator',
                'denominatorExponent',
                'clocksPerClick',
                'thirtySecondsPerQuarter'
            ]),
            validate({ numerator }) {
                if (numerator === 0) {
                    throw new MidiParseError('Time signature numerator must be positive');
                }
            },
            props: {
                denominator: {
                    get() {
                        return this.denominatorExponent === undefined ? undefined : 2 ** this.denominatorExponent;
                    },
                    set(denominator) {
                        const exp = Math.log2(denominator);

                        if (!Number.isInteger(exp) || exp < 0 || exp > 255 || 2 ** exp !== denominator) {
                            throw new RangeError('Denominator must be a representable positive power of two');
                        }

                        this.denominatorExponent = exp;
                    }
                }
            }
        },
        [MetaEvent.TYPE.KEY_SIGNATURE]: {
            byteLength: 2,
            read: reader => ({
                sharpsFlats: reader.readInt8(),
                minor: reader.readUint8()
            }),
            write(writer, { sharpsFlats, minor }) {
                writer.writeInt8(sharpsFlats);
                writer.writeUint8(minor);
            },
            validate({ sharpsFlats, minor }) {
                if (sharpsFlats < -7 || sharpsFlats > 7) {
                    throw new MidiParseError(`Invalid key signature: ${sharpsFlats}`);
                }
                if (minor !== 0 && minor !== 1) {
                    throw new MidiParseError(`Invalid minor flag: ${minor}`);
                }
            },
            props: {
                key: {
                    get() {
                        if (this.sharpsFlats < -7 || this.sharpsFlats > 7) {
                            return undefined;
                        }

                        return KEYS[this.minor * 15 + this.sharpsFlats + 7]
                    },
                    set(key) {
                        const normalizedKey = key[0].toUpperCase() + key.slice(1).toLowerCase();
                        const i = KEYS.indexOf(normalizedKey);

                        if (i === -1) {
                            throw new RangeError(`Invalid key signature: ${normalizedKey}`);
                        }

                        this.minor = Math.floor(i / 15);
                        this.sharpsFlats = (i % 15) - 7;
                    }
                }
            }
        },
        [MetaEvent.TYPE.SEQUENCER_SPECIFIC_META]: eventHandlers.bytes
    }

    #type;
    value;
    extraData;

    constructor(type) {
        super();
        this.#type = type;
        
        const props = MetaEvent.#handlers[type]?.props;
        if (props) {
            Object.defineProperties(this, props);
        }
    }
    
    get status() {
        return 0xff;
    }

    get type() {
        return this.#type;
    }

    static supportsStatus(status) {
        return status === 0xff;
    }

    static readBody(reader, status, options) {
        if (reader.eof) {
            throw new MidiParseError('Missing meta event type');
        }

        // Get type
        const type = reader.readUint8();

        // Validate type
        if (type > this.TYPE.SEQUENCER_SPECIFIC_META) {
            throw new MidiParseError('Invalid meta event type');
        }

        // Get length and handler
        const length = readVLQ(reader);
        const handler = MetaEvent.#handlers[type] ?? eventHandlers.bytes;

        // Validate
        if (length > reader.remaining) {
            throw new MidiParseError('Truncated meta event');
        }
        if (handler.byteLength !== undefined && length < handler.byteLength) {
            throw new MidiParseError('Meta event payload is too short');
        }

        // Create bounded sub-reader for event body
        const eventReader = ByteReader.from(reader.readBytes(length));

        // Pass to handler
        const event = new MetaEvent(type);
        Object.assign(event, handler.read(eventReader));

        // Validate event
        if (options?.strict) {
            handler.validate?.(event);
        }

        // Preserve any extra stuff
        if (!eventReader.eof) {
            event.extraData = eventReader.readBytes(eventReader.remaining);
        }

        return event;
    }

    writeBody(writer) {
        // Write type
        writer.writeUint8(this.type);

        // Grab handler
        const handler = MetaEvent.#handlers[this.type] ?? eventHandlers.bytes;

        // Write from handler
        const eventWriter = new ByteWriter(handler.byteLength ?? 64);
        handler.write(eventWriter, this);

        // Write back any extra stuff
        if (this.extraData) {
            eventWriter.writeBytes(this.extraData);
        }

        // Write length and body
        writeVLQ(writer, eventWriter.position);
        writer.writeBytes(eventWriter.toBytes());
    }
}