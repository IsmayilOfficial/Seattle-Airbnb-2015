import { ListingMeta, RawReviewRecord, ReviewRecord } from '../types';
import { enrichRawReviews } from '../services/textAnalytics';
import { DEFAULT_THRESHOLDS } from '../services/vaderSentiment';

export const SEATTLE_LISTING_META: Record<string, ListingMeta> = {
  'SEA-PIKE-101': {
    listingId: 'SEA-PIKE-101',
    title: 'Pike Place Market View Studio',
    neighborhood: 'Downtown',
    roomType: 'Entire apartment',
    nightlyPrice: 165,
    hostName: 'Sarah',
  },
  'SEA-CAP-204': {
    listingId: 'SEA-CAP-204',
    title: 'Capitol Hill Corner Loft',
    neighborhood: 'Capitol Hill',
    roomType: 'Entire loft',
    nightlyPrice: 148,
    hostName: 'Marcus',
  },
  'SEA-QA-305': {
    listingId: 'SEA-QA-305',
    title: 'Queen Anne Historic Hilltop Home',
    neighborhood: 'Queen Anne',
    roomType: 'Entire house',
    nightlyPrice: 235,
    hostName: 'James',
  },
  'SEA-BAL-402': {
    listingId: 'SEA-BAL-402',
    title: 'Ballard Locks Cedar Cottage',
    neighborhood: 'Ballard',
    roomType: 'Entire cottage',
    nightlyPrice: 158,
    hostName: 'Hannah',
  },
  'SEA-FRE-501': {
    listingId: 'SEA-FRE-501',
    title: 'Fremont Canal Artist Flat',
    neighborhood: 'Fremont',
    roomType: 'Entire apartment',
    nightlyPrice: 129,
    hostName: 'Devon',
  },
  'SEA-SLU-602': {
    listingId: 'SEA-SLU-602',
    title: 'South Lake Union Glass Studio',
    neighborhood: 'South Lake Union',
    roomType: 'Entire studio',
    nightlyPrice: 172,
    hostName: 'Claire',
  },
  'SEA-PIO-703': {
    listingId: 'SEA-PIO-703',
    title: 'Pioneer Square Timber Loft',
    neighborhood: 'Pioneer Square',
    roomType: 'Entire loft',
    nightlyPrice: 155,
    hostName: 'Nolan',
  },
  'SEA-WAL-808': {
    listingId: 'SEA-WAL-808',
    title: 'Wallingford Craftsman Bungalow',
    neighborhood: 'Wallingford',
    roomType: 'Entire house',
    nightlyPrice: 184,
    hostName: 'Tessa',
  },
  'SEA-ALK-904': {
    listingId: 'SEA-ALK-904',
    title: 'Alki Beach Waterfront Suite',
    neighborhood: 'West Seattle',
    roomType: 'Guest suite',
    nightlyPrice: 162,
    hostName: 'Owen',
  },
  'SEA-MAD-112': {
    listingId: 'SEA-MAD-112',
    title: 'Madison Park Garden Carriage House',
    neighborhood: 'Madison Park',
    roomType: 'Carriage house',
    nightlyPrice: 198,
    hostName: 'Miriam',
  },
  'SEA-UNI-215': {
    listingId: 'SEA-UNI-215',
    title: 'University District Quiet Townhouse',
    neighborhood: 'University District',
    roomType: 'Entire townhouse',
    nightlyPrice: 118,
    hostName: 'Kenji',
  },
  'SEA-BEL-319': {
    listingId: 'SEA-BEL-319',
    title: 'Belltown Terrace Penthouse',
    neighborhood: 'Belltown',
    roomType: 'Entire apartment',
    nightlyPrice: 215,
    hostName: 'Priya',
  },
};

const RAW_SEATTLE_REVIEWS: RawReviewRecord[] = [
  // SEA-PIKE-101 — Pike Place Market View Studio (10 reviews)
  { id: 'sea-1', listingId: 'SEA-PIKE-101', date: '2015-03-14', rating: 5, reviewerName: 'Elena R.', comment: 'Absolutely incredible location right above Pike Place Market! The view of Puget Sound at sunset was breathtaking. Spotless apartment and host Sarah left thoughtful coffee vouchers.' },
  { id: 'sea-2', listingId: 'SEA-PIKE-101', date: '2015-04-02', rating: 4, reviewerName: 'Ben T.', comment: 'Fantastic downtown location within walking distance to restaurants, ferry terminal, and shops. Delivery trucks on the street made mornings slightly noisy, though earplugs were provided.' },
  { id: 'sea-3', listingId: 'SEA-PIKE-101', date: '2015-05-19', rating: 5, reviewerName: 'Nadia P.', comment: 'Super clean studio with high ceilings and fresh towels. Sarah was so welcoming and gave wonderful local recommendations for brunch and bakeries.' },
  { id: 'sea-4', listingId: 'SEA-PIKE-101', date: '2015-06-08', rating: 5, reviewerName: 'Lucas M.', comment: 'Great place, lovely decor and effortless check-in instructions. Bathroom shower pressure was awesome and the kitchen had everything for quick breakfasts.' },
  { id: 'sea-5', listingId: 'SEA-PIKE-101', date: '2015-06-27', rating: 3, reviewerName: 'Greg H.', comment: 'Central location, but honestly overpriced for a small studio and street traffic noise stayed loud past midnight.' },
  { id: 'sea-6', listingId: 'SEA-PIKE-101', date: '2015-07-15', rating: 5, reviewerName: 'Maya L.', comment: 'Woke up to ferries crossing the sound and fresh flowers from the market downstairs. Clean, comfortable, and responsive host communication throughout.' },
  { id: 'sea-7', listingId: 'SEA-PIKE-101', date: '2015-08-03', rating: 4, reviewerName: 'Aaron K.', comment: 'Walkable to everywhere downtown. Tidy kitchen and crisp linens. Check-in lockbox worked smoothly even after our delayed evening flight.' },
  { id: 'sea-8', listingId: 'SEA-PIKE-101', date: '2015-09-12', rating: 4, reviewerName: 'Sophie W.', comment: 'The apartment matches every photo and felt very clean. Slightly noisy sirens from First Avenue occasionally, yet the view makes up for it.' },
  { id: 'sea-9', listingId: 'SEA-PIKE-101', date: '2015-10-04', rating: 5, reviewerName: 'Daniel C.', comment: 'Best weekend getaway in Seattle. Sarah replied within five minutes when we asked about transit to the Space Needle.' },
  { id: 'sea-10', listingId: 'SEA-PIKE-101', date: '2015-11-21', rating: 4, reviewerName: 'Rachel D.', comment: 'Cozy rainy-day retreat right next to great cafes. Clean sheets and well-stocked kitchen.' },

  // SEA-CAP-204 — Capitol Hill Corner Loft (10 reviews)
  { id: 'sea-11', listingId: 'SEA-CAP-204', date: '2015-02-18', rating: 5, reviewerName: 'Toby S.', comment: 'Trendy, stylish loft in Capitol Hill surrounded by cafes, bookshops, and restaurants. The transit bus stop is only two blocks away.' },
  { id: 'sea-12', listingId: 'SEA-CAP-204', date: '2015-03-29', rating: 5, reviewerName: 'Lauren G.', comment: 'We loved our stay! The apartment was immaculate with great natural light, fast Wi-Fi, and a super comfortable mattress.' },
  { id: 'sea-13', listingId: 'SEA-CAP-204', date: '2015-04-21', rating: 5, reviewerName: 'Omar F.', comment: 'Marcus is a kind, attentive host who checked in to make sure our arrival went smoothly. Spotless bathroom and thoughtful touches.' },
  { id: 'sea-14', listingId: 'SEA-CAP-204', date: '2015-05-10', rating: 3, reviewerName: 'Jessica B.', comment: 'Clean loft with nice appliances, but street parking was frustrating and bars nearby created noticeable weekend noise.' },
  { id: 'sea-15', listingId: 'SEA-CAP-204', date: '2015-06-14', rating: 5, reviewerName: 'Noah J.', comment: 'Unbeatable walkability in one of Seattle’s liveliest neighborhoods. Great fresh coffee just around the corner and easy self check-in.' },
  { id: 'sea-16', listingId: 'SEA-CAP-204', date: '2015-07-22', rating: 4, reviewerName: 'Kira N.', comment: 'Bright corner windows and crisp, tidy interior. A bit warm in July without AC, though the box fan helped us sleep.' },
  { id: 'sea-17', listingId: 'SEA-CAP-204', date: '2015-08-19', rating: 5, reviewerName: 'Victor A.', comment: 'Everything was spotless when we arrived, fresh towels neatly stacked, and Marcus shared an awesome map of local restaurants.' },
  { id: 'sea-18', listingId: 'SEA-CAP-204', date: '2015-09-05', rating: 4, reviewerName: 'Chloe V.', comment: 'Fun neighborhood vibe and clean modern kitchen. Slight footstep noise from the upstairs neighbors early Saturday.' },
  { id: 'sea-19', listingId: 'SEA-CAP-204', date: '2015-10-16', rating: 2, reviewerName: 'Derek P.', comment: 'Disappointed by the late-night street noise and loud music outside. Also noticed dust behind the nightstand and hair in the shower.' },
  { id: 'sea-20', listingId: 'SEA-CAP-204', date: '2015-12-01', rating: 5, reviewerName: 'Mei Z.', comment: 'Lovely modern loft with effortless check-in. Clean, cozy, and very close to downtown bus routes.' },

  // SEA-QA-305 — Queen Anne Historic Hilltop Home (10 reviews)
  { id: 'sea-21', listingId: 'SEA-QA-305', date: '2015-01-24', rating: 5, reviewerName: 'Arthur B.', comment: 'Spectacular views of the Space Needle and Mt. Rainier! Historic charm paired with spotless modern comfort and a peaceful garden patio.' },
  { id: 'sea-22', listingId: 'SEA-QA-305', date: '2015-03-08', rating: 5, reviewerName: 'Fiona M.', comment: 'Easily one of the best stays we have ever booked. Quiet residential street, immaculate kitchen, and host James was genuinely gracious.' },
  { id: 'sea-23', listingId: 'SEA-QA-305', date: '2015-04-17', rating: 4, reviewerName: 'Sanjay R.', comment: 'Charming vintage home on Queen Anne hill. Walking up the steep street is a workout, but the panoramic views and calm silence make it worth it.' },
  { id: 'sea-24', listingId: 'SEA-QA-305', date: '2015-05-25', rating: 5, reviewerName: 'Grace K.', comment: 'Peaceful oasis in the city with wonderfully comfortable beds, sparkling bathrooms, and warm hospitality from James.' },
  { id: 'sea-25', listingId: 'SEA-QA-305', date: '2015-06-30', rating: 4, reviewerName: 'Paul N.', comment: 'Gorgeous historic house. A minor squeak in the old floorboards when walking at night, otherwise quiet, clean, and inviting.' },
  { id: 'sea-26', listingId: 'SEA-QA-305', date: '2015-07-18', rating: 5, reviewerName: 'Celine T.', comment: 'Loved morning coffee overlooking Puget Sound! James gave fantastic park and bakery recommendations.' },
  { id: 'sea-27', listingId: 'SEA-QA-305', date: '2015-08-29', rating: 5, reviewerName: 'Henry W.', comment: 'Super quiet at night, effortless sleep, and every room looked immaculate. Ideal home base for visiting family.' },
  { id: 'sea-28', listingId: 'SEA-QA-305', date: '2015-09-20', rating: 5, reviewerName: 'Isabelle L.', comment: 'Spotless linens, well-organized kitchen, and short walk to Kerry Park sunset views. Check-in was seamless.' },
  { id: 'sea-29', listingId: 'SEA-QA-305', date: '2015-10-30', rating: 5, reviewerName: 'Mateo D.', comment: 'Friendly, responsive host and a remarkably calm, tidy house. We felt right at home immediately.' },
  { id: 'sea-30', listingId: 'SEA-QA-305', date: '2015-11-15', rating: 4, reviewerName: 'Nora E.', comment: 'Warm fireplace for chilly Seattle evenings, super clean throughout, and easy bus access down the hill.' },

  // SEA-BAL-402 — Ballard Locks Cedar Cottage (9 reviews)
  { id: 'sea-31', listingId: 'SEA-BAL-402', date: '2015-02-11', rating: 5, reviewerName: 'Leo C.', comment: 'Charming cedar cottage near Ballard Locks! We walked to fantastic breweries and bakeries every evening. Very clean and thoughtfully equipped.' },
  { id: 'sea-32', listingId: 'SEA-BAL-402', date: '2015-03-22', rating: 5, reviewerName: 'Talia H.', comment: 'Quiet retreat after busy days touring Seattle sights. Loved walking to Golden Gardens beach and the Sunday farmers market.' },
  { id: 'sea-33', listingId: 'SEA-BAL-402', date: '2015-04-30', rating: 5, reviewerName: 'Gavin R.', comment: 'Wonderful cozy atmosphere. Host Hannah left fresh local sourdough and clear check-in instructions, making us feel completely welcomed.' },
  { id: 'sea-34', listingId: 'SEA-BAL-402', date: '2015-06-05', rating: 4, reviewerName: 'Priyanka V.', comment: 'Spotless cottage and peaceful neighborhood. Loft stairs are somewhat steep for heavy luggage, though the bedroom itself was restful.' },
  { id: 'sea-35', listingId: 'SEA-BAL-402', date: '2015-07-11', rating: 5, reviewerName: 'Ethan O.', comment: 'Terrific stay! Peaceful garden, immaculate bathroom, and very responsive host when we asked about bike routes.' },
  { id: 'sea-36', listingId: 'SEA-BAL-402', date: '2015-08-14', rating: 4, reviewerName: 'Anika S.', comment: 'Great Ballard location near coffee shops and restaurants. Faint barking dog next door one afternoon, otherwise silent and serene.' },
  { id: 'sea-37', listingId: 'SEA-BAL-402', date: '2015-09-25', rating: 5, reviewerName: 'Julian P.', comment: 'Clean sheets, fluffy towels, charming wood accents, and effortless self check-in. Would gladly return next autumn.' },
  { id: 'sea-38', listingId: 'SEA-BAL-402', date: '2015-10-19', rating: 5, reviewerName: 'Mina K.', comment: 'Best little cottage in the Pacific Northwest. Hannah is a warm, thoughtful host and everything smelled fresh and clean.' },
  { id: 'sea-39', listingId: 'SEA-BAL-402', date: '2015-12-09', rating: 4, reviewerName: 'Samir B.', comment: 'Warm and cozy despite winter rain. Walkable neighborhood and tidy kitchen with good espresso gear.' },

  // SEA-FRE-501 — Fremont Canal Artist Flat (9 reviews)
  { id: 'sea-40', listingId: 'SEA-FRE-501', date: '2015-02-27', rating: 5, reviewerName: 'Jules M.', comment: 'Quirky, creative apartment that fits Fremont perfectly! Loved the local artwork, sunny plants, and comfortable sofa.' },
  { id: 'sea-41', listingId: 'SEA-FRE-501', date: '2015-04-06', rating: 5, reviewerName: 'Camila R.', comment: 'Awesome walkable location near the canal, Fremont Troll, and great cafes. Quiet at night and friendly host communication.' },
  { id: 'sea-42', listingId: 'SEA-FRE-501', date: '2015-05-14', rating: 3, reviewerName: 'Trevor L.', comment: 'Decent stay with personality, though the bathroom is tiny and hot water in the shower took a long time to arrive.' },
  { id: 'sea-43', listingId: 'SEA-FRE-501', date: '2015-06-21', rating: 5, reviewerName: 'Yuki T.', comment: 'Safe neighborhood, quick bus ride downtown, and sparkling clean kitchen. Devon gave excellent bakery tips.' },
  { id: 'sea-44', listingId: 'SEA-FRE-501', date: '2015-07-09', rating: 4, reviewerName: 'Brett G.', comment: 'Relaxed flat with easy lockbox check-in. Clean linens and peaceful street for sleeping.' },
  { id: 'sea-45', listingId: 'SEA-FRE-501', date: '2015-08-08', rating: 2, reviewerName: 'Paula W.', comment: 'Not as spotless as expected. Found crumbs in the kitchen drawer and dusty vents, and traffic noise came through the front window.' },
  { id: 'sea-46', listingId: 'SEA-FRE-501', date: '2015-09-18', rating: 4, reviewerName: 'Isaac D.', comment: 'Good value close to parks and breweries. Host was responsive and accommodated our earlier bag drop.' },
  { id: 'sea-47', listingId: 'SEA-FRE-501', date: '2015-10-25', rating: 5, reviewerName: 'Sonia F.', comment: 'Very pleasant, clean, and cozy stay! Loved the quiet canal trail walks right outside.' },
  { id: 'sea-48', listingId: 'SEA-FRE-501', date: '2015-11-29', rating: 4, reviewerName: 'Max H.', comment: 'Charming Fremont vibe and helpful host instructions. Bed was comfy and wifi worked reliably.' },

  // SEA-SLU-602 — South Lake Union Glass Studio (9 reviews)
  { id: 'sea-49', listingId: 'SEA-SLU-602', date: '2015-01-30', rating: 5, reviewerName: 'Ryan K.', comment: 'Modern high-rise with a fantastic rooftop terrace overlooking Lake Union. Spotless, convenient location for business travel.' },
  { id: 'sea-50', listingId: 'SEA-SLU-602', date: '2015-03-11', rating: 4, reviewerName: 'Diana C.', comment: 'Very clean, sleek aesthetic, high-speed internet, and convenient in-unit laundry. Digital lock check-in was simple.' },
  { id: 'sea-51', listingId: 'SEA-SLU-602', date: '2015-04-26', rating: 3, reviewerName: 'Keith O.', comment: 'Functional and clean, feels somewhat like generic corporate housing with minimal neighborhood charm.' },
  { id: 'sea-52', listingId: 'SEA-SLU-602', date: '2015-05-31', rating: 2, reviewerName: 'Monica S.', comment: 'Disappointed with the confusing check-in instructions for key fob pickup. Host was slow to reply when we arrived late.' },
  { id: 'sea-53', listingId: 'SEA-SLU-602', date: '2015-07-04', rating: 4, reviewerName: 'Liam N.', comment: 'Close to kayak rentals on Lake Union, clean grocery stores nearby, and quiet upper-floor sleep.' },
  { id: 'sea-54', listingId: 'SEA-SLU-602', date: '2015-08-22', rating: 4, reviewerName: 'Eva G.', comment: 'Immaculate bathroom and tidy studio layout. Light construction humming outside during weekday mornings.' },
  { id: 'sea-55', listingId: 'SEA-SLU-602', date: '2015-09-29', rating: 5, reviewerName: 'Tariq Z.', comment: 'Smooth stay from booking to checkout. Claire gave clear transit directions and the studio was spotless.' },
  { id: 'sea-56', listingId: 'SEA-SLU-602', date: '2015-10-12', rating: 3, reviewerName: 'Hannah J.', comment: 'Clean enough, decent location, though nearby construction noise woke us before 8am on Tuesday.' },
  { id: 'sea-57', listingId: 'SEA-SLU-602', date: '2015-11-18', rating: 5, reviewerName: 'David P.', comment: 'Loved the lake view from the rooftop and easy walkable access to downtown offices.' },

  // SEA-PIO-703 — Pioneer Square Timber Loft (9 reviews)
  { id: 'sea-58', listingId: 'SEA-PIO-703', date: '2015-02-05', rating: 5, reviewerName: 'Clara B.', comment: 'Exposed brick, soaring timber beams, historic Seattle architecture at its best! Easy walk to the ferry terminal and stadium.' },
  { id: 'sea-59', listingId: 'SEA-PIO-703', date: '2015-03-19', rating: 4, reviewerName: 'Simon T.', comment: 'Beautiful loft design, spotless kitchen, comfortable king bed, and great espresso maker.' },
  { id: 'sea-60', listingId: 'SEA-PIO-703', date: '2015-04-12', rating: 2, reviewerName: 'Janet W.', comment: 'Pioneer Square bars made it painfully noisy until 2am. Sirens and loud foot traffic ruined our sleep despite earplugs.' },
  { id: 'sea-61', listingId: 'SEA-PIO-703', date: '2015-05-22', rating: 4, reviewerName: 'Carlos M.', comment: 'Host Nolan was gracious and responsive, letting us drop bags early. Clean, spacious, and genuinely memorable space.' },
  { id: 'sea-62', listingId: 'SEA-PIO-703', date: '2015-06-18', rating: 2, reviewerName: 'Heather K.', comment: 'Cool interior, horrible street noise at night and a slight musty smell inside the hallway.' },
  { id: 'sea-63', listingId: 'SEA-PIO-703', date: '2015-07-29', rating: 3, reviewerName: 'Neil A.', comment: 'Convenient central location for train and ferry access, tidy bathroom, though definitely loud on game days.' },
  { id: 'sea-64', listingId: 'SEA-PIO-703', date: '2015-09-02', rating: 4, reviewerName: 'Avery R.', comment: 'Striking brick loft and friendly check-in. Clean throughout with thoughtful local coffee tips.' },
  { id: 'sea-65', listingId: 'SEA-PIO-703', date: '2015-10-08', rating: 1, reviewerName: 'Frank D.', comment: 'Terrible sleep quality due to loud street rowdy crowds, plus the shower drain was clogged and host ignored my message until noon.' },
  { id: 'sea-66', listingId: 'SEA-PIO-703', date: '2015-11-26', rating: 4, reviewerName: 'Lydia S.', comment: 'Gorgeous historic charm, very clean sheets, and unbeatable proximity to restaurants and galleries.' },

  // SEA-WAL-808 — Wallingford Craftsman Bungalow (9 reviews)
  { id: 'sea-67', listingId: 'SEA-WAL-808', date: '2015-02-14', rating: 5, reviewerName: 'Peter H.', comment: 'Spotless Craftsman bungalow on a quiet tree-lined street. Short walk to Gas Works Park and cozy neighborhood cafes.' },
  { id: 'sea-68', listingId: 'SEA-WAL-808', date: '2015-03-31', rating: 5, reviewerName: 'Melissa G.', comment: 'Tessa is the kindest host! Sparkling kitchen, fresh towels, and peaceful sleep every single night.' },
  { id: 'sea-69', listingId: 'SEA-WAL-808', date: '2015-05-03', rating: 5, reviewerName: 'Andrew F.', comment: 'Loved how silent and calm the neighborhood felt while still being walkable to restaurants and transit.' },
  { id: 'sea-70', listingId: 'SEA-WAL-808', date: '2015-06-11', rating: 5, reviewerName: 'Brooke L.', comment: 'Immaculate inside and out. Wonderful porch for morning coffee and thoughtful hospitality throughout.' },
  { id: 'sea-71', listingId: 'SEA-WAL-808', date: '2015-07-26', rating: 4, reviewerName: 'Wesley C.', comment: 'Very clean and well-kept classic house. Minor creak on the stairs, yet otherwise quiet and relaxing.' },
  { id: 'sea-72', listingId: 'SEA-WAL-808', date: '2015-08-30', rating: 5, reviewerName: 'Simone N.', comment: 'Perfect family stay! Spacious living area, stocked kitchen, responsive communication, and safe quiet street.' },
  { id: 'sea-73', listingId: 'SEA-WAL-808', date: '2015-09-22', rating: 5, reviewerName: 'Grant E.', comment: 'Crisp clean linens, friendly check-in tips, and easy walk down to Lake Union.' },
  { id: 'sea-74', listingId: 'SEA-WAL-808', date: '2015-10-28', rating: 4, reviewerName: 'Kara V.', comment: 'Cozy craftsman aesthetic and great local eateries nearby. Spotless bathroom.' },
  { id: 'sea-75', listingId: 'SEA-WAL-808', date: '2015-12-14', rating: 5, reviewerName: 'Jordan P.', comment: 'Peaceful winter stay with warm heating, spotless rooms, and super accommodating host.' },

  // SEA-ALK-904 — Alki Beach Waterfront Suite (9 reviews)
  { id: 'sea-76', listingId: 'SEA-ALK-904', date: '2015-03-04', rating: 5, reviewerName: 'Natalie M.', comment: 'Unbelievable waterfront views across Puget Sound toward the downtown skyline! Clean, serene, and steps from Alki Beach.' },
  { id: 'sea-77', listingId: 'SEA-ALK-904', date: '2015-04-15', rating: 5, reviewerName: 'Chris D.', comment: 'Peaceful ocean-side suite with spotless finishes. Owen was friendly, responsive, and gave great ferry tips.' },
  { id: 'sea-78', listingId: 'SEA-ALK-904', date: '2015-05-28', rating: 4, reviewerName: 'Alina K.', comment: 'Lovely beach walks right outside the door. Clean kitchen and cozy bed; parking fills up on sunny weekends.' },
  { id: 'sea-79', listingId: 'SEA-ALK-904', date: '2015-07-02', rating: 5, reviewerName: 'Rob S.', comment: 'Watching sunset over the water from the patio was pure magic. Quiet at night and sparkling clean.' },
  { id: 'sea-80', listingId: 'SEA-ALK-904', date: '2015-07-24', rating: 3, reviewerName: 'Denise B.', comment: 'Gorgeous view and clean interior, though summer beach crowds brought noticeable street noise on Saturday night.' },
  { id: 'sea-81', listingId: 'SEA-ALK-904', date: '2015-08-17', rating: 5, reviewerName: 'Kevin T.', comment: 'Easy check-in, super thoughtful host, and immaculate suite. Water taxi to downtown was a highlight.' },
  { id: 'sea-82', listingId: 'SEA-ALK-904', date: '2015-09-14', rating: 4, reviewerName: 'Molly J.', comment: 'Tidy, comfortable, and bright with great cafes along the beach trail.' },
  { id: 'sea-83', listingId: 'SEA-ALK-904', date: '2015-10-21', rating: 5, reviewerName: 'Haruto Y.', comment: 'Calm waves, fresh sea air, spotless bathroom, and very welcoming communication from Owen.' },
  { id: 'sea-84', listingId: 'SEA-ALK-904', date: '2015-11-11', rating: 4, reviewerName: 'Stacey W.', comment: 'Great storm-watching perch with clean warm linens and easy bus link.' },

  // SEA-MAD-112 — Madison Park Garden Carriage House (8 reviews)
  { id: 'sea-85', listingId: 'SEA-MAD-112', date: '2015-03-09', rating: 5, reviewerName: 'Laura P.', comment: 'An immaculate, tranquil garden hideaway! Miriam is a gracious, attentive host and the bed linens felt like a luxury hotel.' },
  { id: 'sea-86', listingId: 'SEA-MAD-112', date: '2015-04-29', rating: 5, reviewerName: 'Stephen R.', comment: 'Whisper-quiet neighborhood near Lake Washington park and charming cafes. Spotless from floor to ceiling.' },
  { id: 'sea-87', listingId: 'SEA-MAD-112', date: '2015-06-02', rating: 5, reviewerName: 'Brianna C.', comment: 'Everything was sparkling clean, calm, and private. Wonderful local bakery recommendations and smooth check-in.' },
  { id: 'sea-88', listingId: 'SEA-MAD-112', date: '2015-07-16', rating: 5, reviewerName: 'Adam L.', comment: 'So peaceful we slept ten hours straight. Well-maintained garden, thoughtful coffee setup, and kind hospitality.' },
  { id: 'sea-89', listingId: 'SEA-MAD-112', date: '2015-08-26', rating: 5, reviewerName: 'Mei-Ling W.', comment: 'Immaculate carriage house with effortless access to the Arboretum trail. Quiet and wonderfully cozy.' },
  { id: 'sea-90', listingId: 'SEA-MAD-112', date: '2015-09-27', rating: 4, reviewerName: 'Joel F.', comment: 'Slightly removed from downtown transit, though the calm silence, cleanliness, and warm host made it ideal.' },
  { id: 'sea-91', listingId: 'SEA-MAD-112', date: '2015-10-31', rating: 5, reviewerName: 'Valerie H.', comment: 'Pristine bathroom, fresh flowers, zero street noise, and responsive communication.' },
  { id: 'sea-92', listingId: 'SEA-MAD-112', date: '2015-12-05', rating: 5, reviewerName: 'Colin G.', comment: 'Our favorite Seattle stay ever. Spotless, peaceful, and welcoming from start to finish.' },

  // SEA-UNI-215 — University District Quiet Townhouse (8 reviews)
  { id: 'sea-93', listingId: 'SEA-UNI-215', date: '2015-01-19', rating: 4, reviewerName: 'Grace L.', comment: 'Very affordable and clean townhouse within walking distance to campus and transit buses. Host Kenji was polite and helpful.' },
  { id: 'sea-94', listingId: 'SEA-UNI-215', date: '2015-03-16', rating: 4, reviewerName: 'Dylan M.', comment: 'Tidy rooms and easy check-in instructions. Peaceful side street off the main avenue.' },
  { id: 'sea-95', listingId: 'SEA-UNI-215', date: '2015-04-24', rating: 3, reviewerName: 'Rina S.', comment: 'Good basic spot for visiting the university. Kitchen could be cleaner and walls between bedrooms are somewhat thin.' },
  { id: 'sea-96', listingId: 'SEA-UNI-215', date: '2015-05-29', rating: 4, reviewerName: 'Tom B.', comment: 'Clean towels, fast wifi, convenient restaurants along the Ave, and friendly communication.' },
  { id: 'sea-97', listingId: 'SEA-UNI-215', date: '2015-07-08', rating: 2, reviewerName: 'Sandra P.', comment: 'Bathroom had grime near the tub and smelled slightly damp. Also some loud student party noise Friday evening.' },
  { id: 'sea-98', listingId: 'SEA-UNI-215', date: '2015-08-21', rating: 4, reviewerName: 'Noah K.', comment: 'Great value for Seattle, quiet during weekdays, and responsive host when we asked for extra blankets.' },
  { id: 'sea-99', listingId: 'SEA-UNI-215', date: '2015-10-03', rating: 5, reviewerName: 'Amy C.', comment: 'Spotless stay, great coffee nearby, smooth self check-in, and helpful campus directions.' },
  { id: 'sea-100', listingId: 'SEA-UNI-215', date: '2015-11-09', rating: 3, reviewerName: 'Eric W.', comment: 'Simple, clean bedroom and convenient bus access. A few footsteps heard upstairs early morning.' },

  // SEA-BEL-319 — Belltown Terrace Penthouse (8 reviews)
  { id: 'sea-101', listingId: 'SEA-BEL-319', date: '2015-02-22', rating: 5, reviewerName: 'Vanessa D.', comment: 'Stunning terrace view of the Space Needle and bay! Immaculate penthouse, thoughtful host Priya, and walkable to Pike Place.' },
  { id: 'sea-102', listingId: 'SEA-BEL-319', date: '2015-04-09', rating: 4, reviewerName: 'Mark J.', comment: 'Sleek, spotless apartment right near top restaurants. Friday nightlife noise carried up slightly, though bedroom stayed comfortable.' },
  { id: 'sea-103', listingId: 'SEA-BEL-319', date: '2015-05-17', rating: 3, reviewerName: 'Tiffany H.', comment: 'Great location and clean design, but confusing elevator key instructions and loud street traffic after midnight.' },
  { id: 'sea-104', listingId: 'SEA-BEL-319', date: '2015-06-24', rating: 5, reviewerName: 'Victor P.', comment: 'Incredible sunset terrace, responsive host communication, and sparkling modern bathroom.' },
  { id: 'sea-105', listingId: 'SEA-BEL-319', date: '2015-08-05', rating: 2, reviewerName: 'Rachelle N.', comment: 'Overpriced and very noisy construction next door started at 7am every weekday. Bathroom mirror was dusty too.' },
  { id: 'sea-106', listingId: 'SEA-BEL-319', date: '2015-09-16', rating: 4, reviewerName: 'Alex T.', comment: 'Clean luxury vibe with unbeatable views and quick walk downtown. Priya left clear restaurant recommendations.' },
  { id: 'sea-107', listingId: 'SEA-BEL-319', date: '2015-10-22', rating: 4, reviewerName: 'Samantha R.', comment: 'Comfortable king bed, tidy kitchen, friendly check-in, and vibrant dining steps away.' },
  { id: 'sea-108', listingId: 'SEA-BEL-319', date: '2015-12-12', rating: 3, reviewerName: 'Greg M.', comment: 'Nice terrace view and clean towels, yet city sirens and bar noise kept us awake on Saturday.' },
];

export const SEATTLE_RAW_REVIEWS: RawReviewRecord[] = RAW_SEATTLE_REVIEWS;

export const SEATTLE_AIRBNB_REVIEWS: ReviewRecord[] = enrichRawReviews(
  RAW_SEATTLE_REVIEWS,
  DEFAULT_THRESHOLDS
);
