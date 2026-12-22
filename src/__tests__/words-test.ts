import { change, count, finishNote } from '../words';

describe('count', () => {
  it('uses the singular for one', () => {
    expect(count(1, 'set')).toBe('1 set');
  });

  it('uses the plural for zero and for many', () => {
    expect(count(0, 'set')).toBe('0 sets');
    expect(count(3, 'workout')).toBe('3 workouts');
  });
});

describe('change', () => {
  it('signs a rise as a whole percent', () => {
    expect(change(60, 69.7)).toBe('+16%');
  });

  it('signs a fall', () => {
    expect(change(100, 97)).toBe('-3%');
  });

  it('shows a tiny or no change as 0%', () => {
    expect(change(50, 50)).toBe('0%');
    expect(change(100, 99.6)).toBe('0%');
  });

  it('has nothing to say when there is no starting value', () => {
    expect(change(0, 40)).toBeNull();
  });
});

describe('finishNote', () => {
  it('says one set is not ticked', () => {
    expect(finishNote(1, 4)).toBe("1 set isn't ticked and won't be saved.");
  });

  it('says several sets are not ticked', () => {
    expect(finishNote(3, 4)).toBe("3 sets aren't ticked and won't be saved.");
  });

  it('counts the logged sets when every set is ticked', () => {
    expect(finishNote(0, 1)).toBe('1 set logged.');
    expect(finishNote(0, 9)).toBe('9 sets logged.');
  });
});
