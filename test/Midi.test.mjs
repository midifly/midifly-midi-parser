import Midi from '../src/midi/Midi.mjs';
import { createReadStream } from 'fs';

test('parse wouldntitbenice', async () => {
  const midi = await Midi.parse(
    createReadStream(`${__dirname}/wouldntitbenice.mid`)
  );

  expect(midi.tracks.lenth === midi.header.tracks);
});
