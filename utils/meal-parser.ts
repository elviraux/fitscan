import type { ParsedMealItem } from '@/store/types';

/**
 * Resolves natural language date references to a YYYY-MM-DD string.
 * Handles: "today", "yesterday", day names ("Monday", "Tuesday", etc.),
 * relative references ("2 days ago"), and specific dates.
 */
export function resolveDate(input: string): { date: string; label: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lower = input.toLowerCase().trim();

  // "today"
  if (lower.includes('today') || lower.includes('this morning') || lower.includes('this afternoon') || lower.includes('this evening') || lower.includes('tonight')) {
    return { date: formatDate(today), label: 'today' };
  }

  // "yesterday"
  if (lower.includes('yesterday')) {
    const d = new Date(today);
    d.setDate(d.getDate() - 1);
    return { date: formatDate(d), label: 'yesterday' };
  }

  // "X days ago"
  const daysAgoMatch = lower.match(/(\d+)\s*days?\s*ago/);
  if (daysAgoMatch) {
    const daysAgo = parseInt(daysAgoMatch[1], 10);
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    return { date: formatDate(d), label: `${daysAgo} day${daysAgo > 1 ? 's' : ''} ago` };
  }

  // Day names (e.g., "Monday", "last Tuesday")
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < dayNames.length; i++) {
    if (lower.includes(dayNames[i])) {
      const currentDay = today.getDay();
      let diff = currentDay - i;
      if (diff <= 0) diff += 7; // go back to previous week if today or future
      if (diff === 0) diff = 7; // same day means last week
      const d = new Date(today);
      d.setDate(d.getDate() - diff);
      return { date: formatDate(d), label: dayNames[i] };
    }
  }

  // "last week" - go back 7 days
  if (lower.includes('last week')) {
    const d = new Date(today);
    d.setDate(d.getDate() - 7);
    return { date: formatDate(d), label: 'last week' };
  }

  // Default to today if no date found
  return { date: formatDate(today), label: 'today' };
}

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

/**
 * Builds the AI prompt that instructs the model to parse food items from natural language.
 * Returns JSON-structured response to be parsed.
 */
export function buildMealParsePrompt(userMessage: string): string {
  return `You are a nutrition AI that parses food entries from natural language. The user is describing what they ate. Extract each individual food item.

For each food item, provide:
- "foodName": A clean name of the food (e.g., "Oatmeal with berries")
- "calories": Your best estimate of calories (integer). Use standard portion sizes unless specified.
- "mealType": One of "breakfast", "lunch", "dinner", "snack" - infer from context, time mentions, or food type
- "portion": The portion described (e.g., "1 bowl", "large plate") or null if not specified
- "protein": Estimated protein in grams (integer)
- "carbs": Estimated carbs in grams (integer)
- "fat": Estimated fat in grams (integer)

IMPORTANT calorie estimation rules:
- Use average restaurant/home portion sizes unless specified
- Be realistic, not optimistic
- Common references: slice of bread ~80cal, chicken breast ~165cal, bowl of pasta ~400cal, salad ~150-300cal, oatmeal ~300cal, sandwich ~400-600cal

Respond ONLY with valid JSON in this exact format (no markdown, no code blocks, no extra text):
{"meals": [{"foodName": "...", "calories": 123, "mealType": "...", "portion": "...", "protein": 25, "carbs": 40, "fat": 12}]}

User's message: "${userMessage}"`;
}

/**
 * Parses the AI response JSON into structured meal items.
 */
export function parseMealResponse(response: string): ParsedMealItem[] | null {
  try {
    // Strip potential markdown code blocks
    let cleaned = response.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const parsed = JSON.parse(cleaned);

    if (!parsed.meals || !Array.isArray(parsed.meals)) {
      return null;
    }

    const validMealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];

    return parsed.meals.map((item: Record<string, unknown>) => ({
      foodName: String(item.foodName || 'Unknown food'),
      calories: Math.round(Number(item.calories) || 0),
      mealType: validMealTypes.includes(String(item.mealType))
        ? (String(item.mealType) as ParsedMealItem['mealType'])
        : 'snack',
      portion: item.portion ? String(item.portion) : undefined,
      protein: Math.round(Number(item.protein) || 0),
      carbs: Math.round(Number(item.carbs) || 0),
      fat: Math.round(Number(item.fat) || 0),
    })).filter((item: ParsedMealItem) => item.foodName && item.calories > 0);
  } catch {
    return null;
  }
}

/**
 * Detects if a user message is describing food they ate (vs asking a question).
 */
export function isFoodLogMessage(message: string): boolean {
  const lower = message.toLowerCase();

  // Food logging indicators
  const logIndicators = [
    /i (had|ate|eaten|grabbed|got|made|cooked|ordered|drank|consumed)/i,
    /for (breakfast|lunch|dinner|my snack)/i,
    /(breakfast|lunch|dinner|snack) was/i,
    /i('ve| have) (been eating|had|eaten)/i,
    /my (breakfast|lunch|dinner|meal)/i,
    /this morning i/i,
    /last night i/i,
    /log (this|these|my|what)/i,
    /track (this|these|my|what)/i,
    /add (this|these|my|what) to/i,
  ];

  return logIndicators.some((pattern) => pattern.test(lower));
}

/**
 * Detects if a user message is confirming a pending meal save.
 */
export function isConfirmation(message: string): boolean {
  const lower = message.toLowerCase().trim();
  const confirmPatterns = [
    'yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay',
    'confirm', 'save', 'log it', 'add it', 'add them',
    'looks good', 'that\'s right', 'correct', 'perfect',
    'save it', 'save them', 'go ahead', 'do it',
    'yes please', 'confirmed', 'approve',
  ];
  return confirmPatterns.some((p) => lower.startsWith(p) || lower === p);
}

/**
 * Detects if a user message is cancelling a pending meal save.
 */
export function isCancellation(message: string): boolean {
  const lower = message.toLowerCase().trim();
  const cancelPatterns = [
    'no', 'nope', 'cancel', 'nevermind', 'never mind',
    'don\'t', 'dont', 'skip', 'discard', 'wrong',
    'not right', 'incorrect', 'redo', 'try again',
  ];
  return cancelPatterns.some((p) => lower.startsWith(p) || lower === p);
}
