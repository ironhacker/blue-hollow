// Writes the Android project for the Quest store app into an empty folder outside this repository.
//   node project.mjs <folder with node_modules> <output folder> [icon address]
// The first folder needs `npm i @meta-quest/bubblewrap-core`. Then, in the output folder: ./gradlew assembleRelease, and sign the APK.
// Meta's tool still writes older settings than its upload rules ask for, so they are corrected here:
// https://developers.meta.com/horizon/resources/publish-mobile-manifest/
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'; import { resolve, join } from 'node:path';
const [,, modules, out, icon] = process.argv; if (!modules || !out) throw Error('Usage: node project.mjs <folder with node_modules> <output folder> [icon address]');
const { TwaGenerator, TwaManifest, ConsoleLog } = createRequire(join(resolve(modules),'x.js'))('@meta-quest/bubblewrap-core');
mkdirSync(out,{ recursive: true }); if (readdirSync(out).length) throw Error(`${out} is not empty`);
const data = JSON.parse(readFileSync(new URL('twa-manifest.json',import.meta.url),'utf8')); if (icon) { data.iconUrl = icon; delete data.webManifestUrl; }   // before a release, the icon is not on the site yet
await new TwaGenerator().createTwaProject(resolve(out), new TwaManifest(data), new ConsoleLog('quest'));

function fix(file, ...changes) {
  let s = readFileSync(join(out,file),'utf8'); for (const [from, to] of changes) { if (!from.test(s)) throw Error(`${file}: nothing matches ${from}. Has Meta's tool changed?`); s = s.replace(from,to); } writeFileSync(join(out,file),s);
}
fix('app/src/main/AndroidManifest.xml',
  [/(android\.hardware\.vr\.headtracking"\s+android:required=)"false"/, '$1"true"'],                    // a VR app, not a flat one
  [/(<application[^>]*>)/, '$1\n        <meta-data android:name="com.oculus.supportedDevices" android:value="quest2|questpro|quest3|quest3s" />'],
  [/(<activity android:name="LauncherActivity")/, '$1\n            android:excludeFromRecents="true"']);
fix('app/build.gradle', [/compileSdkVersion 32/, 'compileSdkVersion 34'], [/targetSdkVersion 32/, 'targetSdkVersion 34 // the version Meta asks for\n        //noinspection ExpiredTargetSdkVersion']);
fix('build.gradle', [/jcenter\(\)/g, 'mavenCentral()']);
console.log(`Project ready in ${out}`);
