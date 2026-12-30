import { ReplyQualityCheck, ReviewRecord } from '../types';
import { scoreRawText } from './vaderSentiment';

const EMPATHY_PATTERNS = [
  /\bthank you\b/i,
  /\bthanks\b/i,
  /\bsorry\b/i,
  /\bapolog(ize|ies)\b/i,
  /\bappreciate\b/i,
  /\bunderstand\b/i,
  /\bhear(ing)?\b/i,
  /\bgrateful\b/i,
];

const ACTION_PATTERNS = [
  /\bfix(ed|ing)?\b/i,
  /\bcheck(ed|ing)?\b/i,
  /\bclean(ing|er|ers)?\b/i,
  /\bteam\b/i,
  /\breplac(e|ed|ing)\b/i,
  /\bupdat(e|ed|ing)\b/i,
  /\baddress(ed|ing)?\b/i,
  /\bfollow(ing)? up\b/i,
  /\bwelcome back\b/i,
  /\bnext stay\b/i,
];

const SIGNOFF_PATTERNS = [
  /\bbest\b/i,
  /\bwarmly\b/i,
  /\bcheers\b/i,
  /\bsincerely\b/i,
  /\bhope to host\b/i,
  /\bhope to welcome\b/i,
  /\bthank(s)? again\b/i,
  /[-—]\s*[A-Z]/,
];

const DEFENSIVE_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'Blaming guest ("you should have")', re: /\byou should have\b/i },
  { label: 'Dismissive ("not true" / "never happened")', re: /\b(not true|never happened|impossible|false)\b/i },
  { label: 'Defensive ("your fault" / "obviously")', re: /\b(your fault|obviously|clearly stated|read the listing)\b/i },
  { label: 'Sarcasm/caps', re: /\b[A-Z]{5,}\b/ },
];

export function analyzeReplyDraft(
  draft: string,
  guestReview?: ReviewRecord
): ReplyQualityCheck {
  const trimmed = draft.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const replyCompound = trimmed ? scoreRawText(trimmed).compound : 0;
  const isCriticalGuest =
    guestReview &&
    (guestReview.sentiment === 'negative' ||
      guestReview.compound < 0.05 ||
      (typeof guestReview.rating === 'number' && guestReview.rating <= 3));

  const hasEmpathy = EMPATHY_PATTERNS.some((re) => re.test(trimmed));
  const hasActionPlan = ACTION_PATTERNS.some((re) => re.test(trimmed));
  const hasSignOff = SIGNOFF_PATTERNS.some((re) => re.test(trimmed));
  const defensivePhrases = DEFENSIVE_PATTERNS.filter((p) => p.re.test(trimmed)).map(
    (p) => p.label
  );

  let score = 25;
  if (hasEmpathy) score += 25;
  if (hasActionPlan || !isCriticalGuest) score += 20;
  if (hasSignOff) score += 10;
  if (words >= 18 && words <= 130) score += 15;
  else if (words >= 10) score += 7;
  if (replyCompound >= 0.35) score += 10;
  else if (replyCompound >= 0.1) score += 5;

  score -= defensivePhrases.length * 25;
  score = Math.max(0, Math.min(100, score));

  const tips: string[] = [];
  if (!hasEmpathy) {
    tips.push('Open by thanking the guest or acknowledging their specific stay experience.');
  }
  if (isCriticalGuest && !hasActionPlan) {
    tips.push('Name one concrete step taken with cleaning, maintenance, or guest guidance.');
  }
  if (defensivePhrases.length > 0) {
    tips.push('Remove defensive phrasing—future guests read host replies closely.');
  }
  if (words < 18) {
    tips.push('Expand slightly (20–90 words) so the reply feels personal rather than automated.');
  } else if (words > 140) {
    tips.push('Trim slightly under 130 words for quicker scanning on Airbnb listing pages.');
  }
  if (!hasSignOff) {
    tips.push('Add a warm closing or host sign-off.');
  }

  const verdict: ReplyQualityCheck['verdict'] =
    score >= 80 && defensivePhrases.length === 0
      ? 'Strong'
      : score >= 55
      ? 'Good'
      : 'Needs polish';

  return {
    score,
    verdict,
    wordCount: words,
    replyCompound,
    hasEmpathy,
    hasActionPlan,
    hasSignOff,
    defensivePhrases,
    tips,
  };
}
