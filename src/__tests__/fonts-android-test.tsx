import { act } from 'react';
import { createRoot } from 'test-renderer';
import { useAppFonts } from '../fonts.android';

test('Android does not wait for fonts at startup', async () => {
  let ready: boolean | undefined;
  function Probe() {
    ready = useAppFonts();
    return null;
  }
  const root = createRoot();
  await act(async () => root.render(<Probe />));
  expect(ready).toBe(true);
  await act(async () => root.unmount());
});
