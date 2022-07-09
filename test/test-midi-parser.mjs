import { createReadStream } from 'fs';
import { Readable } from 'stream';
import Midi, { readVarLenNum } from '../src/Midi.mjs';

const tests = [
  // async () => {
  //   const midi = await Midi.parse(
  //     createReadStream(process.cwd() + '/fanfare.mid')
  //   );
  //   console.log(midi);
  // },
  () => {
    const testCases = [
      [[0, 0], 0],
      [[0, 0x40], 40],
      [[0, 0x7f], 127],
      [[0x81, 0], 128],
      [[0xc0, 0], 8192],
      [[0xff, 0x7f], 16383],
      [[0x81, 0x80, 0], 16384],
      [[0xc0, 0x80, 0], 1048576],
      [[0xff, 0xff, 0x7f], 2097151],
      [[0x81, 0x80, 0x80, 0], 2097152],
      [[0xc0, 0x80, 0x80, 0], 134217728],
      [[0xff, 0xff, 0xff, 0x7f], 268435455]
    ];

    testCases.forEach(testCase => {
      const s = Readable.from(testCase[0]);
      s.on('readable', () => {
        console.log(`Expected: ${testCase[1]}, actual: ${readVarLenNum(s)}`);
      });
    });
  }
];

export { tests };
