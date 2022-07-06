const fs = require('fs');
const fsp = fs.promises;

parseFile = async path => {
  const b = [...(await fsp.readFile(path))];
  let i = 0;

  const readBytes = n => b.slice(i, (i += n));
  const toText = b => b.map(c => String.fromCharCode(c)).join('');
  const toi = b => b.reduce((i, c) => i * 256 + c, 0);
  const u16 = () => toi(readBytes(2));
  const u32 = () => toi(readBytes(4));
  const getChunk = () => {};

  const chunks = [];

  // Get header
  const header = {};
  let type = toText(readBytes(4));
  if (type !== 'MThd') throw 'Invalid MIDI file, missing header chunk';
  if (u32() !== 6) throw 'Invalid MIDI file, invalid format length';
  header.format = u16();
  header.ntrks = u16();
  header.division = u16();

  console.log(header);
};

// fs.read('./fanfare.mid').then(buff => {});

parseFile('./fanfare.mid');
