export type AdviceInput = {
  city: string;
  heating: string;
  children: string;
  pm25: number | null;
  temp: number | null;
  hour: number;
  lang: "bs" | "en";
};

export type AdviceResult = { ok: boolean; text: string; error?: string };

const CYR_MAP: Record<string, string> = {
  а:"a",б:"b",в:"v",г:"g",д:"d",ђ:"đ",е:"e",ж:"ž",з:"z",и:"i",ј:"j",к:"k",л:"l",љ:"lj",м:"m",
  н:"n",њ:"nj",о:"o",п:"p",р:"r",с:"s",т:"t",ћ:"ć",у:"u",ф:"f",х:"h",ц:"c",ч:"č",џ:"dž",ш:"š",
  А:"A",Б:"B",В:"V",Г:"G",Д:"D",Ђ:"Đ",Е:"E",Ж:"Ž",З:"Z",И:"I",Ј:"J",К:"K",Л:"L",Љ:"Lj",М:"M",
  Н:"N",Њ:"Nj",О:"O",П:"P",Р:"R",С:"S",Т:"T",Ћ:"Ć",У:"U",Ф:"F",Х:"H",Ц:"C",Ч:"Č",Џ:"Dž",Ш:"Š",
};

function timeOfDay(hour: number, lang: "bs" | "en"): string {
  if (lang === "bs") {
    if (hour < 6) return "rano jutro";
    if (hour < 11) return "jutro";
    if (hour < 16) return "podne";
    if (hour < 20) return "popodne";
    return "večer";
  }
  if (hour < 6) return "early morning";
  if (hour < 11) return "morning";
  if (hour < 16) return "midday";
  if (hour < 20) return "afternoon";
  return "evening";
}

function cyrillicToLatin(text: string): string {
  return text.replace(/[\u0400-\u04FF]/g, (character) => CYR_MAP[character] ?? character);
}

function hasUnexpectedScript(text: string): boolean {
  return /[\u0370-\u03FF\u0400-\u04FF\u0590-\u08FF\u0900-\u0DFF\u0E00-\u0FFF\u1100-\u11FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/u.test(text);
}

function hasExpectedList(text: string): boolean {
  const lines = text.split(/\n+/).filter((line) => line.trim().length > 0);
  return lines.length === 3 && lines.every((line, index) => new RegExp(`^\\s*${index + 1}[.)]\\s+`).test(line));
}

function fallbackAdvice(data: AdviceInput): string {
  const isGood = data.pm25 != null && data.pm25 < 15;
  const isHigh = data.pm25 != null && data.pm25 > 35;

  if (data.lang === "en") {
    if (isGood) return "1. Best time outdoors: today, without special restrictions.\n2. Ventilate: when it suits your household.\n3. Evening: regular outdoor plans are suitable.";
    if (isHigh) return "1. If you go out with children, choose a shorter stay and quieter streets.\n2. Ventilate: briefly when air values improve.\n3. Evening: check the latest reading before going out.";
    return "1. If you go out, choose quieter streets and a shorter stay.\n2. Ventilate: briefly when air values are lower.\n3. Evening: check the latest reading before planning.";
  }

  if (isGood) return "1. Najbolje vrijeme za vani: danas, bez posebnih ograničenja.\n2. Provjetravanje: kada odgovara vašem domaćinstvu.\n3. Večer: uobičajene aktivnosti na otvorenom su prikladne.";
  if (isHigh) return "1. Ako izlazite s djecom, birajte kraći boravak i mirnije ulice.\n2. Provjetravanje: kratko, kada se vrijednosti poboljšaju.\n3. Večer: provjerite najnovije vrijednosti prije izlaska.";
  return "1. Ako izlazite, birajte mirnije ulice i kraći boravak.\n2. Provjetravanje: kratko, kada su vrijednosti niže.\n3. Večer: provjerite najnovije vrijednosti prije planiranja.";
}

function buildPrompt(data: AdviceInput, retry: boolean): string {
  const isEn = data.lang === "en";
  const pm = data.pm25 != null ? data.pm25.toFixed(0) : (isEn ? "unknown" : "nepoznato");
  const temp = data.temp != null ? `${data.temp}°C` : (isEn ? "unknown" : "nepoznata");
  const heatingBs: Record<string, string> = {
    coal: "ugalj ili drvo",
    gas: "plin",
    district: "daljinsko grijanje",
    unsure: "nepoznato",
  };
  const childrenBs: Record<string, string> = {
    young: "mala djeca",
    older: "starija djeca",
    none: "bez djece",
  };
  const heating = isEn ? data.heating : (heatingBs[data.heating] ?? "nepoznato");
  const children = isEn ? data.children : (childrenBs[data.children] ?? "bez podatka");
  const retryRule = retry
    ? isEn
      ? "Your previous answer used the wrong language or script. Rewrite it using English words and Latin letters only."
      : "Prethodni odgovor je sadržavao pogrešan jezik ili pismo. Prepiši ga samo bosanskim riječima i bosanskom latinicom."
    : "";

  if (isEn) {
    return `You are Buri, an air-quality assistant for Bosnia and Herzegovina. PM2.5 in ${data.city} is ${pm} µg/m³, temperature is ${temp}, time is ${timeOfDay(data.hour, data.lang)}, heating is ${heating}, and children are ${children}.
${retryRule}
LANGUAGE: Respond only in English. Use Latin letters only. Never use Chinese, Japanese, Cyrillic, German, Bosnian, Croatian, Serbian, or words from another language.
Write exactly three short numbered guidance items. Item 1 is the most important action and must be under 14 words. Items 2 and 3 must be under 12 words. Use calm conditional guidance, not commands. Do not make medical claims or explain why. Do not use an em dash. Return only lines numbered 1. 2. 3.`;
  }

  return `Ti si Buri, asistent za kvalitet zraka u Bosni i Hercegovini. PM2.5 u ${data.city} je ${pm} µg/m³, temperatura je ${temp}, doba dana je ${timeOfDay(data.hour, data.lang)}, grijanje je ${heating}, a podatak o djeci je ${children}.
${retryRule}
JEZIK: Odgovori samo na bosanskom jeziku i bosanskom latinicom. Dozvoljena su slova A do Z, a do z, č, ć, š, ž i đ. Nikada ne koristi kineske, japanske, ćirilične, njemačke, engleske, hrvatske ili srpske riječi.
Napiši tačno tri kratka numerisana savjeta. Stavka 1 je najvažnija i ima najviše 14 riječi. Stavke 2 i 3 imaju najviše 12 riječi. Koristi mirne, uvjetne formulacije, a ne naredbe. Bez medicinskih tvrdnji i bez objašnjenja zašto. Ne koristi dugu crticu. Vrati samo redove označene sa 1. 2. 3.`;
}

async function requestAdvice(key: string, data: AdviceInput, retry: boolean): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 350,
      messages: [{ role: "user", content: buildPrompt(data, retry) }],
    }),
  });

  if (!response.ok) throw new Error(`Advice service returned ${response.status}`);
  const payload = await response.json() as { content?: Array<{ text?: string }> };
  return cyrillicToLatin(payload.content?.[0]?.text?.trim() ?? "");
}

export async function generateAdvice(data: AdviceInput): Promise<AdviceResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: true, text: fallbackAdvice(data) };

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const text = await requestAdvice(key, data, attempt === 1);
      if (text && !hasUnexpectedScript(text) && hasExpectedList(text)) {
        return { ok: true, text };
      }
    }
    return { ok: true, text: fallbackAdvice(data) };
  } catch (error) {
    console.error("[advice] Generation failed", error);
    return { ok: true, text: fallbackAdvice(data) };
  }
}