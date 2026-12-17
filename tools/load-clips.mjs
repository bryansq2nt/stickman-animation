import fs from 'node:fs';
export const loadClips = () => ({
  walk: JSON.parse(fs.readFileSync(new URL('../motion-library/clips/cmu-16_34.json', import.meta.url))),
  sit: JSON.parse(fs.readFileSync(new URL('../motion-library/clips/cmu-75_17.json', import.meta.url))),
});
