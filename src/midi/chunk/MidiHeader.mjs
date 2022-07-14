class MidiHeader {
  format;
  numTracks;
  division;

  static type = 'MThd';
  static parse = buf =>
    new Promise(resolve => {
      const header = new MidiHeader();
      // Size of header, should always be 6
      if (buf.length !== 6)
        throw `Invalid MIDI header. Incorrent number of format elements ${size}`;

      // MIDI format, either 0, 1, or 2
      header.format = buf.readUInt16BE(0);

      // Number of tracks
      header.numTracks = buf.readUInt16BE(2);

      // MIDI type 0 should only have 1 track
      if (header.format === 0 && header.tracks !== 1)
        throw `Invalid MIDI header. Wrong number of tracks: ${header.tracks} (type 0 only has one track)`;

      // Get the note division
      // If left-most bit is a 1, delta times correspond to subdivisions of a second
      if (buf.readUInt8(4) >= 0x80) {
        header.division = {
          framesPerSecond: buf.readUInt8(4) - 0x80,
          ticksPerFrame: buf.readUInt8(5)
        };
      }
      // Otherwise, the value is ticks per beat
      else {
        header.division = {
          ticksPerBeat: buf.readUInt16BE(4)
        };
      }

      resolve(header);
    });
}

export default MidiHeader;
