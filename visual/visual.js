const container = document.getElementById('midi');
console.log(midi);

const metaEvents = midi.tracks[0].events;
const timeSigs = metaEvents.filter(e => e.event === 'TimeSignature');
console.log(timeSigs);

// Get number of measures

// Build keyboard
const keyboard = document.createElement('table');
keyboard.classList.add('keyboard');
container.appendChild(keyboard);

const thead = document.createElement('thead');
keyboard.appendChild(thead);

const tempoRow = document.createElement('tr');
tempoRow.classList.add('tempo-row');
thead.appendChild(tempoRow);
const tempoRowHeader = document.createElement('th');
tempoRow.appendChild(tempoRowHeader);
tempoRowHeader.innerHTML = 'Tempo';

const timeSigRow = document.createElement('tr');
timeSigRow.classList.add('timesig-row');
thead.appendChild(timeSigRow);
const timeSigRowHeader = document.createElement('th');
timeSigRow.appendChild(timeSigRowHeader);
timeSigRowHeader.innerHTML = 'Time Signature';

const tbody = document.createElement('tbody');
keyboard.appendChild(tbody);

for (let i = 127; i >= 0; i--) {
  const row = document.createElement('tr');
  row.classList.add(`note-${i}`);
  row.classList.add([1, 3, 6, 8, 10].includes(i % 12) ? 'black' : 'white');
  tbody.appendChild(row);

  const key = document.createElement('th');
  row.appendChild(key);
  if (i % 12 === 0) {
    key.innerText = `C${i / 12 - 1}`;
  }

  for (j = 0; j < 96; j++) {
    const beat = document.createElement('td');
    row.appendChild(beat);
  }
}
