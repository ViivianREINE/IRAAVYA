// Detects crisis language on the phone, before anything is sent anywhere.
const CRISIS = [
  /suicid/i, /kill (myself|me)/i, /end (my|it all|my life)/i, /want to die/i, /better off dead/i, /hurt(ing)? myself/i, /self[- ]?harm/i, /no reason to live/i, /cut myself/i,
  /आत्महत्या/, /मर जा/, /मरना चाहती/, /जीना नहीं/, /खुद को (नुकसान|चोट)/, /ख़ुदकुशी|खुदकुशी/,
  /আত্মহত্যা/, /মরে যেতে/, /ఆత్మహత్య/, /చనిపో/, /आत्महत्या/, /தற்கொலை/, /சாக/, /خودکشی/, /مرنا چاہ/, /આત્મહત્યા/, /ಆತ್ಮಹತ್ಯೆ/, /ആത്മഹത്യ/, /ଆତ୍ମହତ୍ୟା/, /ਖੁਦਕੁਸ਼ੀ/, /ਆਤਮਹੱਤਿਆ/, /আত্মহত্যা/,
];
export const isCrisis = (text: string) => CRISIS.some((re) => re.test(text));
