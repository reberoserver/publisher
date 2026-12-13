import assert from 'node:assert/strict';
import test from 'node:test';
import { wrapLinkedInHeadline } from './linkedinImage.ts';

test('wraps a LinkedIn headline into a maximum of three readable lines', () => {
  const wrapped = wrapLinkedInHeadline(
    'Charge District Africa launches smart charging and digital advertising service in Uganda',
  );
  const lines = wrapped.split('\\n');
  assert.ok(lines.length <= 3);
  assert.ok(lines.every((line) => line.length <= 25));
});

test('keeps short headlines intact', () => {
  assert.equal(wrapLinkedInHeadline('News+ reports from Kigali'), 'News+ reports from Kigali');
});

test('truncates very long headlines with an ellipsis instead of overflowing the image', () => {
  const wrapped = wrapLinkedInHeadline(
    'A very long headline describing an important breaking development across several African countries today',
  );
  const lines = wrapped.split('\\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[2].endsWith('…'));
});
