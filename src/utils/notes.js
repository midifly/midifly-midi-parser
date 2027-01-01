import ChannelEvent from "../model/event/ChannelEvent.js";
import MidiNote from "../model/MidiNote.js";

const { NOTE_ON, NOTE_OFF } = ChannelEvent.TYPE;

/**
 * Determines whether an event represents a note attack or release.
 *
 * @param {unknown} event
 * @returns {event is ChannelEvent & {
 *     note: number,
 *     isRelease: boolean
 * }}
 */
export function isNoteEvent(event) {
    return event instanceof ChannelEvent &&
        (event.type === NOTE_ON || event.type === NOTE_OFF);
}

/**
 * Pairs note attacks and releases in chronological event order.
 *
 * @returns {MidiNote[]}
 */
export function pairNotes(events) {
    const pending = new Map();
    const notes = [];

    events.forEach(event => {
        if (!isNoteEvent(event)) {
            return;
        }

        const channelNote = (event.channel << 7) | event.note;

        let queue = pending.get(channelNote);

        // Note attack
        if (!event.isRelease) {
            if (!queue) {
                queue = {
                    starts: [],
                    head: 0
                };
                pending.set(channelNote, queue);
            }

            // Reserve the note's position in attack order
            queue.starts.push({
                event,
                index: notes.length
            });

            notes.push(undefined);
        }

        // Note release
        else if (queue) {
            const start = queue.starts[queue.head++];

            notes[start.index] = new MidiNote(start.event, event);

            // Remove the exhausted queue
            if (queue.head === queue.starts.length) {
                pending.delete(channelNote);
            }
        }
    });

    // Remove unmatched note attacks
    return notes.filter(note => note !== undefined);
}

export function notesInRange(notes, startTick, endTick) {
    if (endTick <= startTick) {
        return [];
    }

    return notes.filter(note =>
        note.tick < endTick &&
        note.endTick > startTick &&
        note.duration > 0
    );
}