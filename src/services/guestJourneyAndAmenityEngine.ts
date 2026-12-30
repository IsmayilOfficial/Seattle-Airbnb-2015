import {
  AmenityGapMetric,
  ComplaintCluster,
  ExecutiveTakeaway,
  GeneratedDisclaimer,
  GuestJourneyStageMetric,
  JourneyStageKey,
  ListingMeta,
  ListingMetrics,
  RevenueRiskSummary,
  ReviewRecord,
  SentimentOverview,
  SentimentThresholds,
  TriggeredAlert,
  UrgencySummary,
} from '../types';

const JOURNEY_STAGE_DEFS: Array<{
  stage: JourneyStageKey;
  label: string;
  subtitle: string;
  patterns: RegExp[];
  searchQuery: string;
}> = [
  {
    stage: 'booking',
    label: '1. Booking & pre-arrival',
    subtitle: 'Expectations, photos, listing accuracy & host responsiveness',
    patterns: [
      /\bbook(ed|ing)?\b/i,
      /\bcommunicat(e|ion|ing|ed)\b/i,
      /\brespon(d|ded|se|sive)\b/i,
      /\bphoto(s)?\b/i,
      /\bdescript(ion)?\b/i,
      /\blisting\b/i,
      /\bexpect(ed|ation|ations)?\b/i,
      /\binstruct(ion|ions)?\b/i,
      /\bmessage(s|d)?\b/i,
    ],
    searchQuery: 'booking OR communication OR responsive OR photos OR instructions',
  },
  {
    stage: 'checkin',
    label: '2. Arrival & check-in',
    subtitle: 'Parking, directions, lockbox/keypad entry & first impression',
    patterns: [
      /\bcheck[- ]?in\b/i,
      /\barriv(e|ed|al)\b/i,
      /\bkey(pad|s)?\b/i,
      /\block(box|ed)?\b/i,
      /\bcode\b/i,
      /\bentry\b/i,
      /\bparking\b/i,
      /\bpark(ed|ing)?\b/i,
      /\bself check/i,
      /\bdoor\b/i,
    ],
    searchQuery: '"check-in" OR "check in" OR keypad OR lockbox OR code OR parking',
  },
  {
    stage: 'stay',
    label: '3. In-stay experience',
    subtitle: 'Cleanliness, bed comfort, Wi-Fi, temperature, noise & kitchen',
    patterns: [
      /\bclean(liness|ed)?\b/i,
      /\bbed(s|ding)?\b/i,
      /\bsleep|slept\b/i,
      /\bquiet|noise|noisy|loud\b/i,
      /\bwi-?fi|internet\b/i,
      /\bkitchen|shower|bathroom|towel(s)?\b/i,
      /\bcomfort(able)?\b/i,
      /\bheat(ing|er)?|ac|air conditioning|warm|cold\b/i,
    ],
    searchQuery: 'clean OR bed OR noise OR wifi OR kitchen OR shower',
  },
  {
    stage: 'checkout',
    label: '4. Checkout & value wrap-up',
    subtitle: 'Departure flow, fees, refund fairness & repeat intent',
    patterns: [
      /\bcheck[- ]?out\b/i,
      /\bleav(e|ing)|depart(ure)?\b/i,
      /\bclean(ing)? fee\b/i,
      /\bvalue|worth|price|overpriced\b/i,
      /\brefund\b/i,
      /\breturn|stay again|recommend|back again\b/i,
    ],
    searchQuery: '"check-out" OR "check out" OR "cleaning fee" OR value OR "stay again"',
  },
];

export function computeGuestJourneyStages(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds
): GuestJourneyStageMetric[] {
  return JOURNEY_STAGE_DEFS.map((def) => {
    const matched = reviews.filter((r) => def.patterns.some((re) => re.test(r.comment)));
    const mentionCount = matched.length;
    const positiveCount = matched.filter((r) => r.sentiment === 'positive').length;
    const negativeCount = matched.filter(
      (r) => r.sentiment === 'negative' || r.compound <= thresholds.negative
    ).length;
    const avgCompound =
      mentionCount > 0
        ? Number((matched.reduce((s, r) => s + r.compound, 0) / mentionCount).toFixed(3))
        : 0;
    const positivePct = mentionCount > 0 ? Math.round((positiveCount / mentionCount) * 100) : 0;
    const negativePct = mentionCount > 0 ? Math.round((negativeCount / mentionCount) * 100) : 0;
    const delightIndex =
      mentionCount > 0 ? Math.max(0, Math.min(100, Math.round(((avgCompound + 1) / 2) * 100))) : 0;

    const sortedByScore = [...matched].sort((a, b) => a.compound - b.compound);
    const sampleFriction =
      sortedByScore[0] && sortedByScore[0].compound < thresholds.positive
        ? sortedByScore[0]
        : undefined;
    const samplePraise =
      sortedByScore.length > 0 && sortedByScore[sortedByScore.length - 1].compound >= thresholds.positive
        ? sortedByScore[sortedByScore.length - 1]
        : undefined;

    return {
      stage: def.stage,
      label: def.label,
      subtitle: def.subtitle,
      mentionCount,
      positiveCount,
      negativeCount,
      positivePct,
      negativePct,
      avgCompound,
      delightIndex,
      samplePraise,
      sampleFriction,
      reviewIds: matched.map((r) => r.id),
      searchQuery: def.searchQuery,
    };
  });
}

const AMENITY_DEFS: Array<{
  key: string;
  label: string;
  pattern: RegExp;
  searchQuery: string;
}> = [
  {
    key: 'wifi',
    label: 'Wi-Fi & remote work',
    pattern: /\b(wi-?fi|internet|router|slow connection|signal|desk|workspace)\b/i,
    searchQuery: 'wifi OR internet OR workspace OR signal',
  },
  {
    key: 'parking',
    label: 'Parking & street access',
    pattern: /\b(park(ing)?|garage|driveway|street parking|permit|car|tight spot)\b/i,
    searchQuery: 'parking OR garage OR driveway',
  },
  {
    key: 'ac_heating',
    label: 'A/C, heating & airflow',
    pattern: /\b(a\/c|air conditioning|ac unit|thermostat|heat(ing|er)?|stuffy|hot|freezing|fan)\b/i,
    searchQuery: 'heating OR thermostat OR "air conditioning" OR stuffy',
  },
  {
    key: 'noise_sound',
    label: 'Acoustic & street noise',
    pattern: /\b(noise|noisy|loud|thin walls|traffic|siren|construction|earplugs|footsteps)\b/i,
    searchQuery: 'noise OR noisy OR loud OR traffic',
  },
  {
    key: 'hot_water_bath',
    label: 'Shower, plumbing & hot water',
    pattern: /\b(hot water|water pressure|shower|drain|clog|toilet|bathroom|sink)\b/i,
    searchQuery: '"hot water" OR shower OR drain OR bathroom',
  },
  {
    key: 'kitchen_appliances',
    label: 'Kitchen & coffee gear',
    pattern: /\b(kitchen|coffee|fridge|stove|oven|microwave|utensils|pan|dishwasher)\b/i,
    searchQuery: 'kitchen OR coffee OR appliances',
  },
  {
    key: 'bed_linen',
    label: 'Mattress, pillows & linens',
    pattern: /\b(mattress|bed|pillow|linens|sheets|blanket|lumpy|firm|soft bed)\b/i,
    searchQuery: 'mattress OR pillow OR sheets OR bed',
  },
  {
    key: 'access_stairs',
    label: 'Stairs, elevator & entry code',
    pattern: /\b(stairs|flight(s)? of|walk-?up|keypad|lockbox|code|key)\b/i,
    searchQuery: 'stairs OR keypad OR lockbox',
  },
];

export function computeAmenityGaps(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta>,
  thresholds: SentimentThresholds
): AmenityGapMetric[] {
  const results: AmenityGapMetric[] = [];

  for (const def of AMENITY_DEFS) {
    const matched = reviews.filter((r) => def.pattern.test(r.comment));
    if (matched.length === 0) continue;

    const negatives = matched.filter(
      (r) => r.sentiment === 'negative' || r.compound <= thresholds.negative || (typeof r.rating === 'number' && r.rating <= 3)
    );
    const mentionCount = matched.length;
    const negativeCount = negatives.length;
    const negativePct = Math.round((negativeCount / mentionCount) * 100);
    const avgCompound = Number(
      (matched.reduce((s, r) => s + r.compound, 0) / mentionCount).toFixed(3)
    );

    const byListing = new Map<string, number>();
    for (const r of negatives) {
      byListing.set(r.listingId, (byListing.get(r.listingId) ?? 0) + 1);
    }
    const affectedListings = Array.from(byListing.entries())
      .map(([listingId, count]) => ({
        listingId,
        title: listingMetaMap[listingId]?.title ?? listingId,
        negativeCount: count,
      }))
      .sort((a, b) => b.negativeCount - a.negativeCount)
      .slice(0, 4);

    const severity: AmenityGapMetric['severity'] =
      negativeCount >= 3 || (negativePct >= 35 && mentionCount >= 3)
        ? 'high'
        : negativeCount >= 1 || avgCompound < thresholds.positive
        ? 'medium'
        : 'low';

    const sampleReview = [...matched].sort((a, b) => a.compound - b.compound)[0];

    results.push({
      key: def.key,
      label: def.label,
      mentionCount,
      negativeCount,
      negativePct,
      avgCompound,
      severity,
      affectedListings,
      sampleReview,
      searchQuery: def.searchQuery,
    });
  }

  const sevRank: Record<AmenityGapMetric['severity'], number> = { high: 3, medium: 2, low: 1 };
  return results.sort((a, b) => {
    if (sevRank[b.severity] !== sevRank[a.severity]) {
      return sevRank[b.severity] - sevRank[a.severity];
    }
    if (b.negativeCount !== a.negativeCount) return b.negativeCount - a.negativeCount;
    return a.avgCompound - b.avgCompound;
  });
}

const DISCLAIMER_TEMPLATES: Array<{
  id: string;
  topicLabel: string;
  title: string;
  pattern: RegExp;
  warmText: string;
  conciseText: string;
}> = [
  {
    id: 'disc-noise',
    topicLabel: 'Noise & neighborhood',
    title: 'Urban ambiance & white-noise note',
    pattern: /\b(noise|noisy|loud|traffic|siren|street|walls)\b/i,
    warmText:
      'Because this home sits in a lively Seattle neighborhood close to dining and transit, light street sounds can occasionally be heard—we stock complimentary earplugs and bedside white-noise machines for light sleepers.',
    conciseText:
      'Heads-up: lively city street nearby; bedside sound machines and earplugs are provided.',
  },
  {
    id: 'disc-parking',
    topicLabel: 'Parking',
    title: 'Street parking & vehicle sizing note',
    pattern: /\b(park(ing)?|garage|driveway|tight|permit)\b/i,
    warmText:
      'Street parking in this block is shared with neighbors and can fill up after 7 PM. Compact cars fit easiest; we also share a neighborhood transit & garage map right after booking.',
    conciseText:
      'Shared neighborhood street parking (can fill in evenings); compact vehicles recommended.',
  },
  {
    id: 'disc-stairs',
    topicLabel: 'Access & stairs',
    title: 'Stairs & self check-in guidance',
    pattern: /\b(stairs|walk-?up|steps|lockbox|keypad|code|luggage)\b/i,
    warmText:
      'Access includes stairs without an elevator, so let us know in advance if you are traveling with heavy luggage. Step-by-step keypad photos arrive 24 hours before check-in.',
    conciseText:
      'Walk-up access via stairs (no elevator). Photo entry guide sent 24h prior to arrival.',
  },
  {
    id: 'disc-climate',
    topicLabel: 'Climate & airflow',
    title: 'Seasonal cooling & heating expectation',
    pattern: /\b(a\/c|air conditioning|ac|heat|hot|stuffy|cold|thermostat)\b/i,
    warmText:
      'Like many historic Pacific Northwest homes, this property uses high-efficiency portable A/C and cross-breeze windows during warm summer weeks rather than central air.',
    conciseText:
      'Historic Seattle build: seasonal portable A/C + high-output fans provided in summer months.',
  },
  {
    key: 'disc-wifi',
    id: 'disc-wifi',
    topicLabel: 'Wi-Fi & remote work',
    title: 'Wi-Fi coverage & workspace note',
    pattern: /\b(wi-?fi|internet|router|slow|signal|zoom)\b/i,
    warmText:
      'High-speed fiber Wi-Fi is included throughout the main living area; if you plan multi-person video calls, reach out before arrival so we can verify speed and ethernet adapter availability.',
    conciseText:
      'Primary Wi-Fi router is in the living room; ask us ahead if you need wired ethernet for calls.',
  } as {
    id: string;
    topicLabel: string;
    title: string;
    pattern: RegExp;
    warmText: string;
    conciseText: string;
  },
  {
    id: 'disc-cleanliness',
    topicLabel: 'Inspection & hygiene',
    title: 'Pre-arrival quality promise',
    pattern: /\b(clean|dust|hair|stain|smell|mold|drain|shower)\b/i,
    warmText:
      'Our housekeeping team follows a photo-verified turnover checklist before every stay. If anything feels short of spotless when you arrive, message us within 2 hours for an immediate refresh.',
    conciseText:
      'Photo-verified turnover prior to every stay; immediate touch-up team on call upon arrival.',
  },
];

export function generateListingDisclaimers(
  reviews: ReviewRecord[],
  clusters: ComplaintCluster[],
  listingId: string
): GeneratedDisclaimer[] {
  const scoped = listingId ? reviews.filter((r) => r.listingId === listingId) : reviews;
  const critical = scoped.filter(
    (r) => r.sentiment === 'negative' || r.compound < 0.25 || (typeof r.rating === 'number' && r.rating <= 4)
  );

  const items: GeneratedDisclaimer[] = [];
  for (const tpl of DISCLAIMER_TEMPLATES) {
    const matched = critical.filter((r) => tpl.pattern.test(r.comment));
    if (matched.length === 0) continue;
    const avgCompound = Number(
      (matched.reduce((s, r) => s + r.compound, 0) / matched.length).toFixed(3)
    );
    items.push({
      id: tpl.id,
      topicLabel: tpl.topicLabel,
      title: tpl.title,
      warmText: tpl.warmText,
      conciseText: tpl.conciseText,
      mentionCount: matched.length,
      avgCompound,
    });
  }

  // Fallback from complaint clusters if template hits are sparse
  if (items.length === 0 && clusters.length > 0) {
    for (const c of clusters.slice(0, 3)) {
      items.push({
        id: `cluster-${c.id}`,
        topicLabel: c.label,
        title: `Set expectations around "${c.phrase}"`,
        warmText: `To keep guest expectations transparent around ${c.label.toLowerCase()} ("${c.phrase}"), add a brief upfront note in your House Rules & Listing Space overview explaining what to expect and how your team supports guests.`,
        conciseText: `Upfront listing note: clarify "${c.phrase}" expectations before booking.`,
        mentionCount: c.count,
        avgCompound: c.avgCompound,
      });
    }
  }

  return items.sort((a, b) => b.mentionCount - a.mentionCount);
}

export function buildSlackNotionMarkdownDigest(params: {
  datasetLabel: string;
  overview: SentimentOverview;
  takeaway: ExecutiveTakeaway;
  urgency: UrgencySummary;
  triggeredAlerts: TriggeredAlert[];
  revenueRisk: RevenueRiskSummary;
  clusters: ComplaintCluster[];
  topListings: ListingMetrics[];
  openFollowUpCount: number;
}): string {
  const {
    datasetLabel,
    overview,
    takeaway,
    urgency,
    triggeredAlerts,
    revenueRisk,
    clusters,
    topListings,
    openFollowUpCount,
  } = params;

  const avgText =
    overview.avgCompound > 0 ? `+${overview.avgCompound.toFixed(3)}` : overview.avgCompound.toFixed(3);
  const ratingText = overview.avgRating !== null ? `${overview.avgRating.toFixed(2)}★` : 'N/A';

  const lines: string[] = [
    `## Seattle Stays — Weekly Hospitality Sentiment Brief (${datasetLabel})`,
    '',
    `> **Headline:** ${takeaway.headline}`,
    '',
    '### Portfolio Snapshot',
    `- **Reviews analyzed:** ${overview.total.toLocaleString()} (${overview.positivePct}% positive · ${overview.neutralPct}% neutral · ${overview.negativePct}% negative)`,
    `- **Mean VADER polarity:** \`${avgText}\` | **Avg star rating:** \`${ratingText}\``,
    `- **Open Follow-ups:** ${openFollowUpCount} | **Urgent flags:** ${urgency.totalFlagged} (${urgency.criticalCount} critical)`,
    `- **Monthly revenue-at-risk:** $${revenueRisk.totalMonthlyRisk.toLocaleString()}/mo across ${revenueRisk.atRiskListingsCount} at-risk properties`,
    '',
  ];

  if (triggeredAlerts.length > 0) {
    lines.push('### Active Watchlist Alerts');
    for (const a of triggeredAlerts.slice(0, 4)) {
      lines.push(`- **${a.ruleName}** — ${a.subjectLabel}: ${a.message}`);
    }
    lines.push('');
  }

  if (clusters.length > 0) {
    lines.push('### Top Recurring Complaint Clusters');
    for (const c of clusters.slice(0, 4)) {
      lines.push(
        `- **${c.label}** ("${c.phrase}") — ${c.count} mentions (${c.shareOfCriticalPct}% of critical feedback, avg \`${c.avgCompound.toFixed(2)}\`)`
      );
    }
    lines.push('');
  }

  if (topListings.length > 0) {
    lines.push('### Property Spotlight');
    for (const l of topListings.slice(0, 3)) {
      const score = l.avgCompound > 0 ? `+${l.avgCompound.toFixed(2)}` : l.avgCompound.toFixed(2);
      lines.push(
        `- **${l.title}** (${l.neighborhood || 'Seattle'}): \`${score}\` VADER · ${l.positivePct}% positive · ${l.reviewCount} reviews`
      );
    }
  }

  return lines.join('\n');
}
