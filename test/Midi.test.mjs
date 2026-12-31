import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { test } from 'node:test';
import Midi from '../src/midi/Midi.mjs';

test('parses all 17 tracks declared in wouldntitbenice.mid', async () => {
  const file = new URL('./wouldntitbenice.mid', import.meta.url);
  const midi = await Midi.parse(createReadStream(file));

  assert.equal(midi.header.numTracks, 17);
  assert.equal(midi.tracks.length, midi.header.numTracks);
});
