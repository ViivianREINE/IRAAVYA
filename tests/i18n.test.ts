import { test } from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/en';
import { TRANSLATIONS } from '../src/i18n/langs';

test('every Indian language translates every key and keeps every {placeholder}', () => {
  const keys = Object.keys(en) as (keyof typeof en)[];
  assert.equal(Object.keys(TRANSLATIONS).length, 15);
  for (const [code, t] of Object.entries(TRANSLATIONS)) {
    for (const k of keys) {
      const v = (t as Record<string, string>)[k];
      assert.ok(v && v.trim(), `${code} missing ${k}`);
      for (const ph of en[k].match(/\{\w+\}/g) ?? []) assert.ok(v.includes(ph), `${code}.${k} lost ${ph}`);
    }
  }
});
