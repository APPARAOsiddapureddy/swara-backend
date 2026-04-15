const ffmpegPath = require('ffmpeg-static');
const { spawn } = require('child_process');

/**
 * Convert arbitrary audio/video container bytes into a clean WAV buffer.
 * This allows call recordings (mp4/mov/3gp etc.) to be used for cloning.
 *
 * @param {Buffer} inputBuffer
 * @returns {Promise<Buffer>}
 */
async function toWavBuffer(inputBuffer) {
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static is not available to preprocess audio');
  }
  if (!inputBuffer || !Buffer.isBuffer(inputBuffer) || inputBuffer.length === 0) {
    throw new Error('Invalid input audio buffer');
  }

  return new Promise((resolve, reject) => {
    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      'pipe:0',
      '-vn',
      '-ac',
      '1',
      '-ar',
      '44100',
      '-f',
      'wav',
      'pipe:1',
    ];

    const ff = spawn(ffmpegPath, args, { stdio: ['pipe', 'pipe', 'pipe'] });

    const out = [];
    const err = [];

    ff.stdout.on('data', (d) => out.push(d));
    ff.stderr.on('data', (d) => err.push(d));
    ff.on('error', (e) => reject(new Error(`ffmpeg failed to start: ${e.message}`)));
    ff.on('close', (code) => {
      if (code !== 0) {
        const msg = Buffer.concat(err).toString('utf8') || `exit ${code}`;
        reject(new Error(`ffmpeg convert failed: ${msg}`));
        return;
      }
      const wav = Buffer.concat(out);
      if (!wav.length) {
        reject(new Error('ffmpeg produced empty output'));
        return;
      }
      resolve(wav);
    });

    ff.stdin.end(inputBuffer);
  });
}

module.exports = { toWavBuffer };

