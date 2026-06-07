/**
 * Verifies exiftool-vendored starts and returns a version (no UI).
 */
import { exiftool } from 'exiftool-vendored';

const v = await exiftool.version();
console.log('exiftool-vendored OK, version:', v);
await exiftool.end();
process.exit(0);
