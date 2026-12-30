import { ReviewRecord } from '../types';

export type ReplyTone = 'warm' | 'concise' | 'recovery';

const TOPIC_ACKNOWLEDGEMENTS: Record<string, { positive: string; issue: string }> = {
  location: {
    positive: 'We are glad you enjoyed the neighborhood walkability and easy access around Seattle.',
    issue: 'We will make sure our arrival guide and local transit notes set clearer expectations for getting around.',
  },
  cleanliness: {
    positive: 'Our cleaning team will be thrilled to hear the space felt spotless for your stay.',
    issue: 'We are addressing this immediately with our housekeeping team so every corner meets our standard before the next arrival.',
  },
  host: {
    positive: 'It was genuinely a pleasure hosting you and sharing a few favorite neighborhood spots.',
    issue: 'We take communication seriously and are tightening our check-in and message response checklist.',
  },
  noise: {
    positive: 'We are happy the home felt quiet and restful throughout your visit.',
    issue: 'Thank you for flagging the noise—we are adding extra white-noise support and checking soundproofing for light sleepers.',
  },
};

export function generateHostReplyDraft(params: {
  review: ReviewRecord;
  listingTitle: string;
  tone: ReplyTone;
}): string {
  const { review, listingTitle, tone } = params;
  const firstName = review.reviewerName?.trim().split(/\s+/)[0] || 'there';
  const greeting = firstName === 'there' ? 'Hi there,' : `Hi ${firstName},`;

  const primaryTopic = review.topics[0] ?? '';
  const topicNote = TOPIC_ACKNOWLEDGEMENTS[primaryTopic];

  if (tone === 'recovery' || review.sentiment === 'negative') {
    const specificIssue =
      topicNote?.issue ??
      'We have reviewed your note carefully with our team and are making updates to prevent this for future guests.';
    if (tone === 'concise') {
      return `${greeting} thank you for sharing candid feedback on ${listingTitle}. I am sorry parts of your stay fell short. ${specificIssue} Please reach out directly before your next trip so we can take great care of you.`;
    }
    return `${greeting}\n\nThank you for taking the time to review ${listingTitle}. I am truly sorry that your stay did not meet expectations. ${specificIssue}\n\nFeedback like yours helps us improve quickly. If your travels bring you back to Seattle, I would welcome the chance to host you again and make things right.`;
  }

  if (review.sentiment === 'neutral') {
    const note =
      topicNote?.issue ??
      'We appreciate your balanced notes and are using them to refine the guest experience.';
    if (tone === 'concise') {
      return `${greeting} thanks for staying at ${listingTitle} and sharing honest feedback. ${note} Safe travels and we hope to welcome you back to Seattle.`;
    }
    return `${greeting}\n\nThank you for staying at ${listingTitle} and sharing your thoughtful feedback. ${note}\n\nWe are always working to make our home more comfortable, and we hope to host you again on your next visit to Seattle.`;
  }

  // Positive review
  const praiseNote =
    topicNote?.positive ??
    'We loved reading that you felt right at home during your stay.';
  if (tone === 'concise') {
    return `${greeting} thank you so much for the kind review of ${listingTitle}! ${praiseNote} We would love to host you again anytime.`;
  }
  return `${greeting}\n\nThank you so much for staying at ${listingTitle} and leaving such a thoughtful review. ${praiseNote}\n\nYou were a wonderful guest, and you are always welcome back whenever you return to Seattle!`;
}

export function renderCustomReplyTemplate(
  templateBody: string,
  review: ReviewRecord,
  listingTitle: string
): string {
  const firstName = review.reviewerName?.trim().split(/\s+/)[0] || 'there';
  const topic = review.topics[0] || 'stay';
  return templateBody
    .replace(/\{\{\s*guest\s*\}\}/gi, firstName)
    .replace(/\{\{\s*listing\s*\}\}/gi, listingTitle)
    .replace(/\{\{\s*topic\s*\}\}/gi, topic);
}
