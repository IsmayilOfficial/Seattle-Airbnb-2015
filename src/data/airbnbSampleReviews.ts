import { ReviewRecord } from '../types';
import { analyzeSentiment } from '../services/vaderSentiment';

const RAW_SEATTLE_REVIEWS = [
  // Pike Place Market Studio (listing: SEA-PIKE-101)
  { listingId: 'SEA-PIKE-101', comment: 'Absolutely incredible location right above Pike Place Market! The view of Puget Sound at sunset was breathtaking. Clean, comfortable, and the host left thoughtful coffee vouchers.' },
  { listingId: 'SEA-PIKE-101', comment: 'Fantastic apartment in the heart of downtown Seattle. Walking distance to everything. A bit noisy on weekend mornings when delivery trucks arrive, but earplugs were provided.' },
  { listingId: 'SEA-PIKE-101', comment: 'Super cute studio with high ceilings. Very clean and cozy bed. Host Sarah gave wonderful local restaurant tips. Will definitely book again next summer!' },
  { listingId: 'SEA-PIKE-101', comment: 'Great place, lovely decor and easy check-in. The water pressure in the shower was top notch and kitchen had everything needed for quick breakfasts.' },
  { listingId: 'SEA-PIKE-101', comment: 'Good stay overall. A bit overpriced for the size, but you are paying for the prime downtown location.' },

  // Capitol Hill Modern Loft (listing: SEA-CAP-204)
  { listingId: 'SEA-CAP-204', comment: 'Trendy, stylish loft in Capitol Hill surrounded by amazing cafes, bookshops, and nightlife. The light rail station is only a 4 minute walk away!' },
  { listingId: 'SEA-CAP-204', comment: 'We loved our weekend stay! The apartment is modern, spotless, and has great natural light. Fast Wi-Fi for working remotely.' },
  { listingId: 'SEA-CAP-204', comment: 'Host was responsive and kind. The bed was like sleeping on a cloud. Capitol Hill vibes were lively and fun.' },
  { listingId: 'SEA-CAP-204', comment: 'Nice apartment with modern appliances, though street parking in Capitol Hill was quite challenging if you bring a rental car.' },
  { listingId: 'SEA-CAP-204', comment: 'Great experience! Clean bathroom, fresh towels, quiet building despite being in a buzzing neighborhood.' },

  // Queen Anne Historic View Home (listing: SEA-QA-305)
  { listingId: 'SEA-QA-305', comment: 'Spectacular views of the Seattle Space Needle and Mt. Rainier! Historic charm with modern luxury touches. The garden patio is magical in the morning.' },
  { listingId: 'SEA-QA-305', comment: 'One of the best Airbnb experiences we have ever had. Spotless, spacious, quiet neighborhood, and our host James was delightful.' },
  { listingId: 'SEA-QA-305', comment: 'Charming vintage house on Queen Anne hill. Walking up the steep hills is a workout, but the panoramic views make it completely worth it.' },
  { listingId: 'SEA-QA-305', comment: 'Peaceful oasis in the city. Beds were very comfortable and the kitchen was fully stocked with spices and cookware.' },
  { listingId: 'SEA-QA-305', comment: 'Gorgeous historic home. A slight squeak in the floorboards as expected with older houses, but warm and inviting atmosphere.' },

  // Ballard Waterfront Cottage (listing: SEA-BAL-402)
  { listingId: 'SEA-BAL-402', comment: 'Charming cottage near Ballard Locks! Walked to great breweries and bakeries every evening. Very clean and thoughtfully equipped.' },
  { listingId: 'SEA-BAL-402', comment: 'Loved watching the boats and walking to Golden Gardens beach. Quiet retreat after bustling days touring Seattle sights.' },
  { listingId: 'SEA-BAL-402', comment: 'Wonderful cozy atmosphere with fireplace. The host provided bikes which made exploring Ballard so memorable.' },
  { listingId: 'SEA-BAL-402', comment: 'Clean and comfortable. The loft stairs are somewhat steep so be mindful with heavy luggage, but the cozy bedroom was great.' },
  { listingId: 'SEA-BAL-402', comment: 'Terrific stay, highly recommended for couples visiting the Pacific Northwest.' },

  // Fremont Artist Haven (listing: SEA-FRE-501)
  { listingId: 'SEA-FRE-501', comment: 'Fremont is such a quirky, fun neighborhood and this apartment fits it perfectly! Cool artwork, plants, and very comfortable furniture.' },
  { listingId: 'SEA-FRE-501', comment: 'Awesome location near the Fremont Troll and canal. Excellent food nearby. Clean, quiet, and friendly check-in.' },
  { listingId: 'SEA-FRE-501', comment: 'Decent stay. The apartment has character, but the bathroom is on the smaller side and water took a while to warm up.' },
  { listingId: 'SEA-FRE-501', comment: 'Very pleasant stay! Safe area, easy bus access to downtown Seattle, and great coffee shops around the block.' },
  { listingId: 'SEA-FRE-501', comment: 'Had a wonderful time here. Quiet at night, clean sheets, and host was quick to answer any questions.' },

  // South Lake Union Tech Studio (listing: SEA-SLU-602)
  { listingId: 'SEA-SLU-602', comment: 'Modern high-rise with fantastic gym and rooftop terrace overlooking Lake Union. Super convenient for business travelers.' },
  { listingId: 'SEA-SLU-602', comment: 'Very clean, sleek aesthetic, high-speed fiber internet. Easy digital lock entry and washer/dryer inside the unit.' },
  { listingId: 'SEA-SLU-602', comment: 'Functional and modern. Felt a bit generic corporate housing, but perfectly clean and zero complaints about amenities.' },
  { listingId: 'SEA-SLU-602', comment: 'Disappointed with check-in instructions as key fob pickup was confusing, but the apartment itself was clean and well kept.' },
  { listingId: 'SEA-SLU-602', comment: 'Good stay overall. Convenient to kayak rentals on Lake Union and great grocery stores nearby.' },

  // Pioneer Square Historic Loft (listing: SEA-PIO-703)
  { listingId: 'SEA-PIO-703', comment: 'Exposed brick, soaring timber beams, historic Seattle architecture at its finest! Walkable to ferry terminal and stadium.' },
  { listingId: 'SEA-PIO-703', comment: 'Beautiful interior design and photography books on the coffee table. Comfortable king bed and great espresso maker.' },
  { listingId: 'SEA-PIO-703', comment: 'The loft is gorgeous, but Pioneer Square neighborhood gets noisy at night with bars and late foot traffic. Bring earplugs.' },
  { listingId: 'SEA-PIO-703', comment: 'Host was gracious and allowed early luggage drop-off. The space is unique, spacious, and very memorable.' }
];

export const SEATTLE_AIRBNB_REVIEWS: ReviewRecord[] = RAW_SEATTLE_REVIEWS.map((item, idx) => {
  const analysis = analyzeSentiment(item.comment);
  return {
    id: `sea-${idx + 1}`,
    listingId: item.listingId,
    comment: item.comment,
    positive: analysis.pos,
    neutral: analysis.neu,
    negative: analysis.neg,
    compound: analysis.compound,
    sentiment: analysis.sentiment,
  };
});
