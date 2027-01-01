export class MidiParseError extends Error {
    constructor(message, options) {
        super(message, options);
        this.name = 'MidiParseError';
    }
}