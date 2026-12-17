import { demo, seed } from '../../demo/data';
import { demoIds } from '../../demo/ids';
import { editDoc, getDoc, insertAfter, removePara, removeText, sections, strike } from '../docs';

const hub = demoIds.hub;
const find = async (text: string) => {
  const doc = await getDoc(hub);
  return { doc, para: doc.paras.find((p) => p.text.includes(text))! };
};

beforeEach(() => {
  seed(demo);
});

test('a section stops at the next heading of the same level', async () => {
  const [todo] = sections(await getDoc(hub), /to-?dos?/i);
  expect(todo.body[0].text).toMatch(/^Format/);
  expect(todo.body[todo.body.length - 1].text).toContain('Buy stamps');
});

test('a section keeps its deeper headings', async () => {
  const [entries] = sections(await getDoc(demoIds.journal), /^entries$/i);
  expect(entries.body.filter((p) => p.heading === 3)).toHaveLength(3);
});

test('a new bullet after a plain line leaves its neighbours alone', async () => {
  await editDoc(hub, (doc) => {
    const [s] = sections(doc, /quick capture/i);
    return insertAfter(s.body[s.body.length - 1], [{ text: 'Fri 18 Dec: buy milk 🥛', bullet: true }]);
  });
  const lines = demo.lines(hub);
  const at = lines.indexOf('Fri 18 Dec: buy milk 🥛');
  expect(lines[at - 1]).toBe('Inbox: dated bullets. Handled = delete.');
  expect(lines[at + 1]).toBe('Key info');
  const doc = await getDoc(hub);
  const [inbox, added, key] = doc.paras.slice(at - 1, at + 2);
  expect([inbox.bullet, added.bullet, key.bullet]).toEqual([null, 0, null]);
  expect([added.heading, key.heading]).toEqual([0, 2]);
});

test('text added under a heading is not a heading', async () => {
  await editDoc(hub, (doc) => insertAfter(sections(doc, /quick capture/i)[0].heading, [{ text: 'Day', heading: 3 }, { text: 'plain' }]));
  const { doc, para } = await find('plain');
  expect(para.heading).toBe(0);
  expect(doc.paras[doc.paras.indexOf(para) - 1].heading).toBe(3);
  expect(sections(doc, /quick capture/i)).toHaveLength(1);
});

test('text added after a struck line is not struck', async () => {
  const { para } = await find('Buy stamps');
  await editDoc(hub, () => insertAfter(para, [{ text: 'Fresh task', bullet: true }]));
  expect((await find('Fresh task')).para.struck).toBe(false);
  expect((await find('Buy stamps')).para.struck).toBe(true);
});

test('strike marks one line and can be taken back', async () => {
  await editDoc(hub, (doc) => strike(doc.paras.find((p) => p.text.includes('parcel'))!, true));
  expect((await getDoc(hub)).paras.filter((p) => p.struck).map((p) => p.text.split(': ')[1])).toEqual(['Return the parcel', 'Buy stamps']);
  await editDoc(hub, (doc) => strike(doc.paras.find((p) => p.text.includes('parcel'))!, false));
  expect((await find('parcel')).para.struck).toBe(false);
});

test('removing a line takes only that line', async () => {
  const before = demo.lines(hub);
  await editDoc(hub, (doc) => removePara(doc.paras.find((p) => p.text.includes('parcel'))!));
  expect(demo.lines(hub)).toEqual(before.filter((l) => !l.includes('parcel')));
});

test('removing the last line of the doc is allowed', async () => {
  await editDoc(hub, (doc) => removePara(doc.paras[doc.paras.length - 1]));
  expect(demo.lines(hub).join('\n')).not.toContain('Library card');
});

test('part of a line can be removed', async () => {
  await editDoc(hub, (doc) => {
    const p = doc.paras.find((x) => x.text.startsWith('This month:'))!;
    return removeText(p, 'This month:'.length);
  });
  expect(demo.lines(hub)).toContain('This month:');
});

test('an edit made elsewhere at the same moment is not overwritten', async () => {
  demo.beforeWrite = () => {
    const doc = demo.docs.get(hub)!;
    doc.units.unshift(...'Surprise'.split('').map((c) => ({ c, strike: false })), { c: '\n', strike: false, para: { heading: 0, list: false } });
    doc.revision += 1;
  };
  await editDoc(hub, (doc) => strike(doc.paras.find((p) => p.text.includes('parcel'))!, true));
  expect(demo.lines(hub)[0]).toBe('Surprise');
  expect((await find('parcel')).para.struck).toBe(true);
  expect((await find('Call the dentist')).para.struck).toBe(false);
});

test('removing a line above a table keeps the table and does not fail', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'Tasks', heading: 2 }, { text: 'One', bullet: true }, { text: 'Two', bullet: true, tableAfter: true }, { text: 'End' }]);
  await editDoc(hub, (doc) => removePara(doc.paras.find((p) => p.text === 'Two')!));
  expect(demo.lines(hub)).toEqual(['Tasks', 'One', '', 'End']);
});

test('part of a line with a smart chip is removed at the right place', async () => {
  demo.addDoc(hub, 'Hub', [{ chip: 'A long document name', text: ' this week: run', bullet: true }, { text: 'Next', bullet: true }]);
  await editDoc(hub, (doc) => removeText(doc.paras[0], doc.paras[0].text.indexOf(':') + 1));
  expect((await getDoc(hub)).paras.map((p) => p.text)).toEqual(['A long document name this week:', 'Next']);
});

test('characters Google strips from inserted text do not shift the styles onto the next line', async () => {
  await editDoc(hub, (doc) => insertAfter(sections(doc, /quick capture/i)[0].body[0], [{ text: 'icon \ue001\ue002\u0007 here\r', bullet: true }]));
  const { doc, para } = await find('icon');
  const next = doc.paras[doc.paras.indexOf(para) + 1];
  expect([para.text, next.text, next.heading, next.bullet]).toEqual(['icon  here', 'Key info', 2, null]);
});

test('text added after a nested bullet is a top level bullet, or a plain line with no indent', async () => {
  demo.addDoc(hub, 'Hub', [{ text: 'Parent', bullet: true }, { text: 'Child', bullet: true, level: 1 }]);
  await editDoc(hub, (doc) => insertAfter(doc.paras[1], [{ text: 'New', bullet: true }, { text: 'Plain' }]));
  expect((await getDoc(hub)).paras.map((p) => [p.text, p.bullet])).toEqual([
    ['Parent', 0],
    ['Child', 1],
    ['New', 0],
    ['Plain', null],
  ]);
  expect(demo.docs.get(hub)!.units.filter((u) => u.para?.indent)).toEqual([]);
});
