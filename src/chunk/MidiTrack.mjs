import { Readable } from 'stream';

class MidiTrack {
  events = [];

  static type = 'MTrk';
  static parse = buf =>
    new Promise(resolve => {
      const track = new MidiTrack();

      const stream = Readable.from(buf);
      let hasRead = false;
      stream.on('readable', async () => {
        stream.destroy();
      });

      resolve(track);

      // let i = 0;
      // while (i < buf.length) {
      //   let deltaTime = 0;
      //   let runningStatus = 0;

      //   // Get delta time
      //   // Delta times are represented by a variable-length number. Each digit's left-most bit will be set except for the
      //   // last digit. The last bit marks the end of the variable-length number.
      //   let dOffset = i;
      //   while (buf[dOffset] >= 0x80) {
      //     deltaTime = (deltaTime << 8) + buf[dOffset++] - 0x80;
      //   }
      //   // Add the last digit
      //   deltaTime = (deltaTime << 8) + buf[dOffset++];

      //   // Next bit should

      //   console.log(deltaTime);

      //   i += dOffset;
      // }
    });
}

export default MidiTrack;
