// Extract excerpts, without rewriting the employer's words or judging eligibility.
const JDLines = (() => {
  const years = /\b(?:(?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten)\s*\+?\s*(?:(?:to|[-–—])\s*\d+\+?\s*)?(?:years?|yrs?|months?|mos?)\b|freshers?\b|entry[- ]level\b|no (?:prior |previous )?experience (?:is )?(?:needed|required))/i;
  const work = /\b(?:hybrid|fully remote|remote[- ](?:first|only|work(?:ing)?|role|position|job|option)|work(?:ing)? from (?:home|office|the office)|on[- ]?site|WFH|WFO|in[- ]office|days? (?:a week |per week )?(?:at|in) (?:the )?office)\b/i;
  const shift = /\b(?:shifts? (?:tim(?:e|ings?)s?|hours?|patterns?|work|schedule)|(?:day|night|evening|morning|late|weekend|rotating|rotational|flexible|overnight|split|US|UK|European|Australian|IST|EST|CST|PST) shifts?|working hours|work schedule|24\s*[x×/]\s*7|on[- ]call rotation)\b|\b\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\.?)?\s*(?:to|[-–—])\s*\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\.?|IST|EST|PST|UTC)\b/i;
  const categories = [
    ["Experience", s => years.test(s) && (
      /\b(?:experience|exp\.?|freshers?|entry[- ]level|worked|working|hands[- ]on|background|proficiency|expertise|testing|developing|building|programming|industry|professional)\b/i.test(s)
      || /^\s*(?:minimum |at least )?\d+\+?\s*(?:years?|yrs?)\s+(?:in|with|as|using)\b/i.test(s)
    ) && !/\b(?:we|our (?:team|company)|the company) (?:have|has|bring|brings|offer|offers)\b.*\byears?\b/i.test(s)],
    ["Work mode", s => work.test(s) || /^(?:(?:work (?:mode|model|arrangement)|location|workplace(?: type)?)\s*[:–-]\s*)?remote[.!]?$/i.test(s)
      || /\b(?:fully|100%|is|are|be|work|based|mostly|partially|completely) remote\b|[|·,(–-]\s*remote\b/i.test(s)],
    ["Shifts", s => shift.test(s) || /^shifts?\s*[:–-]/i.test(s)]
  ];

  function find(text) {
    const lines = [...new Set(text.split(/(?:[\r\n]+|(?<=[.!?])\s+(?=[A-Z0-9])|[•▪●])/u)
      .map(s => s.replace(/\s+/gu, " ").trim())
      .filter(Boolean))];
    return categories.map(([name, test]) => ({
      name, quotes: lines.filter(test)
    })).filter(group => group.quotes.length);
  }
  return { find };
})();
