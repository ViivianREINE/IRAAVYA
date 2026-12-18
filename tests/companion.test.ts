import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCrisis } from '../src/lib/crisis';

test('crisis language is caught in English and Indian languages', () => {
  for (const s of ['I want to die', 'thinking about suicide', 'मैं मरना चाहती हूँ', 'আত্মহত্যা করতে ইচ্ছে করছে', 'தற்கொலை எண்ணம்', 'خودکشی', 'ఆత్మహత్య']) assert.ok(isCrisis(s), s);
  for (const s of ['my period pain is bad', 'what helps PCOS cravings', 'dying to know my cycle day']) assert.equal(isCrisis(s), s.startsWith('dying') ? false : false, s);
});
