import { createReadStream } from 'fs';
import { Readable } from 'stream';
import Midi, { readVarLenNum } from '../src/Midi.mjs';

const tests = [
  async () => {
    const midi = await Midi.parse(
      createReadStream(process.cwd() + '/fanfare.mid')
    );
    console.log('const midi =', JSON.stringify(midi, null, 2));
  }
  // () => {
  //   const testCases = [
  //     [[0], 0], // 0
  //     [[0x40], 0x40], // 64
  //     [[0x7f], 0x7f], // 127
  //     [[0x81, 0], 0x80], // 128
  //     [[0xc0, 0], 0x2000], // 8192
  //     [[0xff, 0x7f], 0x3fff], // 16383
  //     [[0x81, 0x80, 0], 0x4000], // 16384
  //     [[0xc0, 0x80, 0], 0x100000], // 1048576
  //     [[0xff, 0xff, 0x7f], 0x1fffff], // 2097151
  //     [[0x81, 0x80, 0x80, 0], 0x200000], // 2097152
  //     [[0xc0, 0x80, 0x80, 0], 0x8000000], // 134217728
  //     [[0xff, 0xff, 0xff, 0x7f], 0xfffffff] // 268435455
  //   ];

  //   testCases.forEach(testCase => {
  //     const s = Readable.from(Buffer.from(Uint16Array.from(testCase[0])), {
  //       objectMode: false
  //     });
  //     s.on('readable', () => {
  //       console.log(`Expected: ${testCase[1]}, actual: ${readVarLenNum(s)}`);
  //       s.destroy();
  //     });
  //   });
  // }
];

export { tests };
