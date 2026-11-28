import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { DestinationRecord } from './types.ts';

const MODEL_NAME = 'gemini-4-hydrogen';
const REQUEST_TIMEOUT_MS = 25000;

function hasValidApiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(promise: Promise<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Gemini request timed out. Please try again.'));
    }, ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface DiscoveryInterpretation {
  mode: 'live' | 'demo';
  notice?: string;
  extracted_interests: string[];
  extracted_region: string;
  budget_inr: number | null;
  editorial_note: string;
}

export async function interpretDiscoveryQuery(
  query: string
): Promise<DiscoveryInterpretation> {
  const cleanQuery = query.trim().slice(0, 400);

  if (!hasValidApiKey()) {
    const q = cleanQuery.toLowerCase();
    const interests: string[] = [];
    if (q.includes('food') || q.includes('cuisine') || q.includes('eat')) interests.push('culinary');
    if (q.includes('temple') || q.includes('fort') || q.includes('history') || q.includes('palace')) interests.push('heritage');
    if (q.includes('craft') || q.includes('art') || q.includes('village') || q.includes('festival')) interests.push('culture');
    if (q.includes('hill') || q.includes('river') || q.includes('forest') || q.includes('valley') || q.includes('nature')) interests.push('nature');
    if (q.includes('spiritual') || q.includes('ghat') || q.includes('monastery')) interests.push('spirituality');
    if (interests.length === 0) interests.push('culture', 'heritage');

    let region = 'all';
    if (q.includes('northeast') || q.includes('assam') || q.includes('arunachal') || q.includes('meghalaya') || q.includes('nagaland')) {
      region = 'Northeast India';
    } else if (q.includes('south') || q.includes('kerala') || q.includes('tamil') || q.includes('karnataka')) {
      region = 'South India';
    } else if (q.includes('central') || q.includes('madhya') || q.includes('orchha') || q.includes('mandu')) {
      region = 'Central India';
    } else if (q.includes('west') || q.includes('rajasthan') || q.includes('barmer')) {
      region = 'West India';
    } else if (q.includes('east') || q.includes('odisha') || q.includes('bihar')) {
      region = 'East India';
    } else if (q.includes('north') || q.includes('uttar') || q.includes('chitrakoot') || q.includes('dudhwa')) {
      region = 'North India';
    }

    return {
      mode: 'demo',
      notice: 'Demo mode active (GEMINI_API_KEY is not configured). Showing deterministic intent matching.',
      extracted_interests: interests,
      extracted_region: region,
      budget_inr: null,
      editorial_note: `Interpreted "${cleanQuery}" using deterministic theme and region matching, ranked by LokVista’s 5-factor Python recommendation engine.`,
    };
  }

  const ai = getAiClient();
  const response = await withTimeout(
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Analyze this Indian travel discovery query and extract structured preferences: "${cleanQuery}"`,
      config: {
        systemInstruction:
          'You are LokVista AI’s cultural travel curator. Extract themes from [nature, heritage, culture, spirituality, adventure, culinary] and region from [all, North India, South India, East India, West India, Northeast India, Central India]. Keep editorial_note concise (1-2 sentences) and grounded without inventing statistics.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extracted_interests: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            extracted_region: { type: Type.STRING },
            budget_inr: { type: Type.INTEGER, nullable: true },
            editorial_note: { type: Type.STRING },
          },
          required: ['extracted_interests', 'extracted_region', 'editorial_note'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<DiscoveryInterpretation>;
  return {
    mode: 'live',
    extracted_interests: Array.isArray(parsed.extracted_interests) ? parsed.extracted_interests : ['culture'],
    extracted_region: parsed.extracted_region || 'all',
    budget_inr: typeof parsed.budget_inr === 'number' ? parsed.budget_inr : null,
    editorial_note: parsed.editorial_note || 'Curated recommendations ranked by cultural relevance and hidden-gem balance.',
  };
}

export interface CultureStoryOutput {
  mode: 'live' | 'demo';
  notice?: string;
  story_mode: 'short_story' | 'detailed_guide';
  title: string;
  narrative: string;
  interesting_facts: string[];
  suggested_experiences: string[];
  verified_sources_note: string;
}

export async function generateCultureStory(
  dest: DestinationRecord,
  storyMode: 'short_story' | 'detailed_guide',
  communityNotes: string[]
): Promise<CultureStoryOutput> {
  if (!hasValidApiKey()) {
    return {
      mode: 'demo',
      notice: 'Demo mode active (GEMINI_API_KEY is not configured). Displaying structured verified cultural archive.',
      story_mode: storyMode,
      title:
        storyMode === 'short_story'
          ? `Morning Light in ${dest.name}: ${dest.folk_art}`
          : `Curatorial Cultural Monograph: ${dest.name}, ${dest.state}`,
      narrative:
        storyMode === 'short_story'
          ? `At first light in ${dest.name}, daily rhythms still trace lines shaped centuries ago. ${dest.history_summary} Along quiet lanes, elders and artisans keep ${dest.folk_art.toLowerCase()} alive alongside regional flavors like ${dest.food_highlights[0] || 'local grain dishes'}.`
          : `${dest.description}\n\nHistorical Context: ${dest.history_summary}\n\nLiving Traditions: ${dest.traditions.join('; ')}. Celebrations such as ${dest.festivals.join(', ')} anchor the seasonal calendar, spoken across ${dest.regional_languages}.`,
      interesting_facts: [
        `Regional languages spoken: ${dest.regional_languages}`,
        `Signature crafts: ${dest.handicrafts}`,
        `Best cultural window: ${dest.best_season}`,
      ],
      suggested_experiences: dest.cultural_highlights,
      verified_sources_note: `Grounded in verified archive: ${dest.source_attribution}${
        communityNotes.length > 0 ? ' (Community stories shown separately below.)' : ''
      }`,
    };
  }

  const ai = getAiClient();
  const prompt = `
Destination: ${dest.name}, ${dest.state} (${dest.region})
Verified History: ${dest.history_summary}
Verified Traditions: ${dest.traditions.join('; ')}
Verified Festivals: ${dest.festivals.join(', ')}
Verified Folk Art: ${dest.folk_art}
Verified Handicrafts: ${dest.handicrafts}
Regional Languages: ${dest.regional_languages}
Verified Food: ${dest.food_highlights.join(', ')}
Source Attribution: ${dest.source_attribution}
Mode requested: ${storyMode === 'short_story' ? 'Short evocative narrative story (140-180 words)' : 'Detailed editorial cultural guide (220-280 words)'}

Write strictly from the verified facts above. Do NOT invent historical dates, visitor figures, or fake citations. Keep verified facts clearly grounded.`;

  const response = await withTimeout(
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are CultureLens AI on LokVista AI. Transform verified Indian heritage facts into compelling, respectful cultural storytelling without fabricating factual claims.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            narrative: { type: Type.STRING },
            interesting_facts: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggested_experiences: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'narrative', 'interesting_facts', 'suggested_experiences'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    title?: string;
    narrative?: string;
    interesting_facts?: string[];
    suggested_experiences?: string[];
  };

  return {
    mode: 'live',
    story_mode: storyMode,
    title: parsed.title || `${dest.name} Cultural Chronicle`,
    narrative: parsed.narrative || dest.history_summary,
    interesting_facts: parsed.interesting_facts?.length ? parsed.interesting_facts : dest.traditions,
    suggested_experiences: parsed.suggested_experiences?.length
      ? parsed.suggested_experiences
      : dest.cultural_highlights,
    verified_sources_note: `Grounded in verified archive: ${dest.source_attribution}`,
  };
}

export interface ItineraryDay {
  day: number;
  title: string;
  places_to_visit: string[];
  food_experiences: string[];
  cultural_activities: string[];
  estimated_expense_inr: number;
  travel_sequence: string;
  practical_note: string;
}

export interface GeneratedItinerary {
  mode: 'live' | 'demo';
  notice?: string;
  title: string;
  overview: string;
  total_estimated_inr: number;
  days_plan: ItineraryDay[];
  practical_recommendations: string[];
  disclaimer: string;
}

export async function generateYatraItinerary(params: {
  startLocation: string;
  destinationOrRegion: string;
  days: number;
  budgetInr: number;
  interests: string[];
  travellersCount: number;
  travelType: string;
  matchedDestination?: DestinationRecord;
}): Promise<GeneratedItinerary> {
  const { startLocation, destinationOrRegion, days, budgetInr, interests, travellersCount, travelType, matchedDestination } =
    params;

  const safeDays = Math.max(1, Math.min(10, days));
  const disclaimer =
    'Estimates are indicative planning guides only. LokVista AI does not claim live train, flight, or accommodation availability—verify schedules with operators before travel.';

  if (!hasValidApiKey()) {
    const destName = matchedDestination?.name || destinationOrRegion;
    const highlights = matchedDestination?.cultural_highlights || [
      `${destName} Heritage Quarter Walk`,
      `Local Artisan Cooperative Visit`,
      `Riverside or Hilltop Sunset Point`,
    ];
    const foods = matchedDestination?.food_highlights || [
      `Regional Morning Tiffin`,
      `Village Hearth Thali`,
      `Local Heritage Sweet Shop`,
    ];
    const perDay = Math.round(budgetInr / safeDays);

    const daysPlan: ItineraryDay[] = Array.from({ length: safeDays }, (_, idx) => {
      const dayNum = idx + 1;
      return {
        day: dayNum,
        title:
          dayNum === 1
            ? `Arrival from ${startLocation} & Slow Orientation in ${destName}`
            : dayNum === safeDays
              ? `Morning Craft Encounter & Departure`
              : `Deep Cultural & Culinary Immersion — Day ${dayNum}`,
        places_to_visit: [
          highlights[idx % highlights.length],
          highlights[(idx + 1) % highlights.length],
        ],
        food_experiences: [foods[idx % foods.length]],
        cultural_activities: [
          matchedDestination?.traditions[idx % Math.max(1, matchedDestination.traditions.length)] ||
            `Guided conversation with local craftspeople`,
        ],
        estimated_expense_inr: perDay,
        travel_sequence:
          dayNum === 1
            ? `${startLocation} -> Regional rail/road hub -> ${destName} homestay check-in`
            : `Local walking / hired bicycle / auto circuit within ${destName}`,
        practical_note: `Carry cash in small denominations for village markets; confirm local daylight hours.`,
      };
    });

    return {
      mode: 'demo',
      notice: 'Demo mode active (GEMINI_API_KEY is not configured). Generated structured itinerary template.',
      title: `${safeDays}-Day ${destName} Slow Cultural Yatra`,
      overview: `Tailored for ${travellersCount} (${travelType}) focusing on ${
        interests.join(', ') || 'heritage & food'
      } within an indicative budget of ₹${budgetInr.toLocaleString('en-IN')}.`,
      total_estimated_inr: budgetInr,
      days_plan: daysPlan,
      practical_recommendations: [
        `Best seasonal window: ${matchedDestination?.best_season || 'October to March'}`,
        `Support verified community homestays and craft cooperatives directly.`,
        `Verify regional transit timetables from ${startLocation} ahead of departure.`,
      ],
      disclaimer,
    };
  }

  const ai = getAiClient();
  const contextText = matchedDestination
    ? `Verified Destination Context: ${matchedDestination.name}, ${matchedDestination.state}. Highlights: ${matchedDestination.cultural_highlights.join(', ')}. Local foods: ${matchedDestination.food_highlights.join(', ')}. Best season: ${matchedDestination.best_season}.`
    : `Target Destination/Region: ${destinationOrRegion}`;

  const prompt = `Create a realistic ${safeDays}-day travel itinerary starting from ${startLocation} to ${destinationOrRegion} for ${travellersCount} travellers (${travelType}) with an approximate total budget of INR ${budgetInr}. Interests: ${interests.join(', ')}.
${contextText}
Never claim live booking availability or guaranteed transport timings. Provide practical local sequencing and realistic INR expense estimates.`;

  const response = await withTimeout(
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are LokVista Smart Yatra Planner. Build respectful, slower-paced cultural itineraries in India emphasizing hidden heritage, regional cuisine, and community artisans.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            overview: { type: Type.STRING },
            total_estimated_inr: { type: Type.INTEGER },
            days_plan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  places_to_visit: { type: Type.ARRAY, items: { type: Type.STRING } },
                  food_experiences: { type: Type.ARRAY, items: { type: Type.STRING } },
                  cultural_activities: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimated_expense_inr: { type: Type.INTEGER },
                  travel_sequence: { type: Type.STRING },
                  practical_note: { type: Type.STRING },
                },
                required: [
                  'day',
                  'title',
                  'places_to_visit',
                  'food_experiences',
                  'cultural_activities',
                  'estimated_expense_inr',
                  'travel_sequence',
                  'practical_note',
                ],
              },
            },
            practical_recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'overview', 'total_estimated_inr', 'days_plan', 'practical_recommendations'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<GeneratedItinerary>;
  return {
    mode: 'live',
    title: parsed.title || `${safeDays}-Day ${destinationOrRegion} Yatra`,
    overview: parsed.overview || `Personalized cultural journey from ${startLocation}.`,
    total_estimated_inr: parsed.total_estimated_inr || budgetInr,
    days_plan: Array.isArray(parsed.days_plan) ? parsed.days_plan : [],
    practical_recommendations: Array.isArray(parsed.practical_recommendations)
      ? parsed.practical_recommendations
      : [],
    disclaimer,
  };
}
