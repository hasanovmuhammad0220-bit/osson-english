// ElevenLabs ovoz worklet'larini sayt bilan bir domendan beradi: qattiq CSP (script-src 'self') buzilmaydi.
// Fayllar har build'da node_modules'dan ko'chiriladi, shuning uchun SDK versiyasi bilan doim mos keladi.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "vendor", "elevenlabs");
mkdirSync(out, { recursive: true });
const files = {
  "raw-audio-processor.js": "node_modules/@elevenlabs/client/worklets/rawAudioProcessor.js",
  "audio-concat-processor.js": "node_modules/@elevenlabs/client/worklets/audioConcatProcessor.js",
  "libsamplerate.worklet.js": "node_modules/@alexanderolsen/libsamplerate-js/dist/libsamplerate.worklet.js",
};
for (const [name, src] of Object.entries(files)) copyFileSync(join(root, src), join(out, name));
console.log(`vendor: ${Object.keys(files).length} ta fayl ko'chirildi`);
