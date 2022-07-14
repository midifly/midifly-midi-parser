import MidiHeader from './chunk/MidiHeader.mjs';
import MidiTrack from './chunk/MidiTrack.mjs';

export default class Midi {
  header;
  tracks = [];

  static parse = readStream =>
    new Promise(resolve => {
      const midi = new Midi();

      const stream = readStream;
      stream.on('readable', async () => {
        let type;
        // Loop through chunks in stream
        while ((type = stream.read(4))) {
          type = type.toString();
          const size = stream.read(4).readUInt32BE();
          const buf = stream.read(size);

          // Header chunk
          if (type === MidiHeader.type) {
            // Only one header chunk
            if (midi.header) {
              throw 'Could not parse header chunk, header already exists';
            }

            midi.header = await MidiHeader.parse(buf);
          }

          // Track chunk
          else if (type === MidiTrack.type) {
            if (midi.tracks.length >= midi.header.numTracks) {
              console.warn(`Track length exceeds tracks defined in header`);
            }
            if (midi.tracks.length === 2 && midi.header.format === '0') {
              console.warn(`More than 1 track found for format 0 MIDI`);
            }
            midi.tracks.push(await MidiTrack.parse(buf));
          }

          // Some other chunk type found, or extraneous data
          else {
            throw `Unknown chunk type ${type}`;
          }
        }

        // Done reading the stream, close
        stream.destroy();

        // Resolve the promise
        resolve(midi);
      });
    });
}

/**
 * Read a variable length value from stream
 *
 * @param {Stream.Readable} stream the stream
 * @returns value of variable length value
 */
export const readVarLenNum = stream => {
  let vln = 0;
  let c;
  while ((c = stream.read(1).readUInt8()) >= 0x80) {
    vln = (vln << 7) + (c - 0x80);
  }
  return (vln << 7) + c;
};
