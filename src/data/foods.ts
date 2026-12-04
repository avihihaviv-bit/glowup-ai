/**
 * Generic food reference values per 100 g, rounded, based on USDA FoodData Central standard-reference
 * entries for the stated preparation. Real products vary by brand and cooking, so the app always shows
 * these as estimates. Packaged products come from Open Food Facts (real label data) instead.
 */
export interface Food {
  id: string;
  name: string;
  group: "protein" | "dairy" | "grains" | "legumes" | "veg" | "fruit" | "fats" | "snacks";
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** typical portion in grams, for quick logging */
  portion: number;
  portionLabel: string;
  vegan?: boolean;
  vegetarian?: boolean;
  fish?: boolean;
  /** relatively salty per typical portion (cheese, bread, spreads): shown as a gentle note, never a ban */
  salt?: "medium" | "high";
}

const f = (id: string, name: string, group: Food["group"], kcal: number, protein: number, carbs: number, fat: number, portion: number, portionLabel: string, diet: "vegan" | "veg" | "fish" | "meat"): Food => ({
  id, name, group, kcal, protein, carbs, fat, portion, portionLabel,
  vegan: diet === "vegan", vegetarian: diet === "vegan" || diet === "veg", fish: diet === "fish",
});

export const FOODS: Food[] = [
  f("egg", "ביצה (קשה/מבושלת)", "protein", 155, 12.6, 1.1, 10.6, 50, "ביצה אחת", "veg"),
  f("egg-white", "חלבון ביצה", "protein", 52, 10.9, 0.7, 0.2, 33, "חלבון אחד", "veg"),
  f("chicken", "חזה עוף צלוי, בלי עור", "protein", 165, 31, 0, 3.6, 120, "מנה", "meat"),
  f("turkey", "חזה הודו צלוי", "protein", 135, 30, 0, 0.7, 100, "מנה", "meat"),
  f("beef", "בשר בקר טחון 90% רזה, מבושל", "protein", 217, 26.1, 0, 11.7, 100, "מנה", "meat"),
  f("salmon", "סלמון, מבושל", "protein", 206, 22.1, 0, 12.4, 120, "פילה", "fish"),
  f("tuna", "טונה במים, מסוננת", "protein", 116, 25.5, 0, 0.8, 100, "קופסה קטנה", "fish"),
  f("tofu", "טופו מוצק", "protein", 144, 17.3, 2.8, 8.7, 120, "מנה", "vegan"),
  f("lentils", "עדשים מבושלות", "legumes", 116, 9, 20.1, 0.4, 150, "כוס בערך", "vegan"),
  f("chickpeas", "חומוס גרגירים מבושל", "legumes", 164, 8.9, 27.4, 2.6, 150, "כוס בערך", "vegan"),
  f("black-beans", "שעועית שחורה מבושלת", "legumes", 132, 8.9, 23.7, 0.5, 150, "כוס בערך", "vegan"),
  f("hummus", "חומוס (ממרח)", "legumes", 166, 7.9, 14.3, 9.6, 60, "4 כפות", "vegan"),
  f("greek-yogurt", "יוגורט יווני 0%", "dairy", 59, 10.2, 3.6, 0.4, 170, "גביע", "veg"),
  f("yogurt", "יוגורט טבעי 3%", "dairy", 61, 3.5, 4.7, 3.3, 150, "גביע", "veg"),
  f("milk", "חלב 3%", "dairy", 61, 3.2, 4.8, 3.3, 240, "כוס", "veg"),
  f("cottage", "גבינת קוטג׳", "dairy", 98, 11.1, 3.4, 4.3, 125, "חצי גביע", "veg"),
  f("cheddar", "גבינה צהובה (צ׳דר)", "dairy", 403, 24.9, 1.3, 33.1, 30, "2 פרוסות", "veg"),
  f("feta", "גבינה בולגרית/פטה", "dairy", 264, 14.2, 4.1, 21.3, 30, "קובייה", "veg"),
  f("oats", "שיבולת שועל (יבשה)", "grains", 389, 16.9, 66.3, 6.9, 40, "חצי כוס", "vegan"),
  f("rice", "אורז לבן מבושל", "grains", 130, 2.7, 28.2, 0.3, 150, "כוס", "vegan"),
  f("brown-rice", "אורז מלא מבושל", "grains", 112, 2.3, 23.5, 0.8, 150, "כוס", "vegan"),
  f("quinoa", "קינואה מבושלת", "grains", 120, 4.4, 21.3, 1.9, 150, "כוס", "vegan"),
  f("pasta", "פסטה מבושלת", "grains", 158, 5.8, 30.9, 0.9, 180, "צלחת", "vegan"),
  f("ww-bread", "לחם מחיטה מלאה", "grains", 247, 13, 41, 3.4, 60, "2 פרוסות", "vegan"),
  f("white-bread", "לחם לבן", "grains", 266, 7.6, 50.6, 3.3, 60, "2 פרוסות", "vegan"),
  f("pita", "פיתה", "grains", 275, 9.1, 55.7, 1.2, 70, "פיתה", "vegan"),
  f("potato", "תפוח אדמה אפוי עם קליפה", "veg", 93, 2.5, 21.2, 0.1, 170, "תפוח אדמה בינוני", "vegan"),
  f("sweet-potato", "בטטה אפויה", "veg", 90, 2, 20.7, 0.2, 150, "בטטה קטנה", "vegan"),
  f("tomato", "עגבנייה", "veg", 18, 0.9, 3.9, 0.2, 120, "עגבנייה", "vegan"),
  f("cucumber", "מלפפון", "veg", 15, 0.7, 3.6, 0.1, 100, "מלפפון", "vegan"),
  f("broccoli", "ברוקולי מבושל", "veg", 35, 2.4, 7.2, 0.4, 100, "כוס", "vegan"),
  f("carrot", "גזר", "veg", 41, 0.9, 9.6, 0.2, 60, "גזר", "vegan"),
  f("spinach", "תרד טרי", "veg", 23, 2.9, 3.6, 0.4, 30, "כוס", "vegan"),
  f("banana", "בננה", "fruit", 89, 1.1, 22.8, 0.3, 120, "בננה", "vegan"),
  f("apple", "תפוח", "fruit", 52, 0.3, 13.8, 0.2, 180, "תפוח", "vegan"),
  f("orange", "תפוז", "fruit", 47, 0.9, 11.8, 0.1, 150, "תפוז", "vegan"),
  f("strawberries", "תותים", "fruit", 32, 0.7, 7.7, 0.3, 150, "כוס", "vegan"),
  f("dates", "תמרים (מג׳הול)", "fruit", 277, 1.8, 75, 0.2, 24, "תמר אחד", "vegan"),
  f("avocado", "אבוקדו", "fats", 160, 2, 8.5, 14.7, 70, "חצי", "vegan"),
  f("almonds", "שקדים", "fats", 579, 21.2, 21.6, 49.9, 28, "חופן", "vegan"),
  f("walnuts", "אגוזי מלך", "fats", 654, 15.2, 13.7, 65.2, 28, "חופן", "vegan"),
  f("peanut-butter", "חמאת בוטנים", "fats", 588, 25, 20, 50, 16, "כף", "vegan"),
  f("tahini", "טחינה גולמית", "fats", 595, 17, 21.2, 53.8, 15, "כף", "vegan"),
  f("olive-oil", "שמן זית", "fats", 884, 0, 0, 100, 10, "כף", "vegan"),
  f("dark-choc", "שוקולד מריר 70-85%", "snacks", 598, 7.8, 45.9, 42.6, 20, "2 קוביות", "veg"),
  f("honey", "דבש", "snacks", 304, 0.3, 82.4, 0, 21, "כף", "veg"),
];

const SALT: Record<string, Food["salt"]> = { feta: "high", cheddar: "high", cottage: "medium", hummus: "medium", "white-bread": "medium", "ww-bread": "medium", pita: "medium", tuna: "medium" };
for (const x of FOODS) if (SALT[x.id]) x.salt = SALT[x.id];

export const FOOD_BY_ID = Object.fromEntries(FOODS.map((x) => [x.id, x])) as Record<string, Food>;

export function nutritionFor(foodId: string, grams: number) {
  const x = FOOD_BY_ID[foodId];
  const k = grams / 100;
  return { name: x.name, grams, kcal: Math.round(x.kcal * k), protein: Math.round(x.protein * k * 10) / 10, carbs: Math.round(x.carbs * k * 10) / 10, fat: Math.round(x.fat * k * 10) / 10 };
}

export interface Recipe {
  id: string;
  name: string;
  slot: "breakfast" | "lunch" | "dinner" | "snack";
  minutes: number;
  diet: "vegan" | "vegetarian" | "pescatarian" | "omnivore";
  ingredients: { foodId: string; grams: number; note?: string }[];
  extras?: string[]; // seasonings etc. (not counted)
  steps: string[];
}

export const RECIPES: Recipe[] = [
  { id: "shakshuka", name: "שקשוקה עם פיתה", slot: "breakfast", minutes: 20, diet: "vegetarian", ingredients: [{ foodId: "egg", grams: 100 }, { foodId: "tomato", grams: 240 }, { foodId: "olive-oil", grams: 5 }, { foodId: "pita", grams: 70 }], extras: ["בצל", "שום", "פפריקה", "כמון", "מלח"], steps: ["מטגנים בצל ושום בשמן", "מוסיפים עגבניות קצוצות ותבלינים ומבשלים 10 דקות", "שוברים פנימה ביצים ומכסים עד שהחלבון מתקשה"] },
  { id: "oats-pb", name: "דייסת שיבולת שועל, בננה וחמאת בוטנים", slot: "breakfast", minutes: 7, diet: "vegetarian", ingredients: [{ foodId: "oats", grams: 50 }, { foodId: "milk", grams: 200 }, { foodId: "banana", grams: 100 }, { foodId: "peanut-butter", grams: 16 }], steps: ["מבשלים שיבולת שועל בחלב 4-5 דקות", "מוסיפים בננה פרוסה וכף חמאת בוטנים"] },
  { id: "yogurt-bowl", name: "יוגורט יווני עם תותים ושקדים", slot: "breakfast", minutes: 3, diet: "vegetarian", ingredients: [{ foodId: "greek-yogurt", grams: 170 }, { foodId: "strawberries", grams: 100 }, { foodId: "almonds", grams: 15 }], steps: ["מערבבים בקערה", "אפשר להוסיף כפית דבש"] },
  { id: "chicken-rice", name: "חזה עוף, אורז וברוקולי", slot: "lunch", minutes: 25, diet: "omnivore", ingredients: [{ foodId: "chicken", grams: 150 }, { foodId: "rice", grams: 150 }, { foodId: "broccoli", grams: 120 }, { foodId: "olive-oil", grams: 5 }], extras: ["מלח", "פלפל", "פפריקה"], steps: ["מתבלים את העוף וצולים במחבת 5-6 דקות לכל צד", "מבשלים אורז ומאדים ברוקולי", "מגישים עם כפית שמן זית"] },
  { id: "salmon-sweet", name: "סלמון, בטטה וסלט", slot: "dinner", minutes: 30, diet: "pescatarian", ingredients: [{ foodId: "salmon", grams: 130 }, { foodId: "sweet-potato", grams: 150 }, { foodId: "tomato", grams: 100 }, { foodId: "cucumber", grams: 100 }, { foodId: "olive-oil", grams: 5 }], extras: ["לימון", "מלח"], steps: ["אופים בטטה פרוסה ב-200° כ-25 דקות", "אופים סלמון 12-15 דקות", "סלט עגבנייה ומלפפון עם שמן זית ולימון"] },
  { id: "mujadara", name: "מג׳דרה עם יוגורט", slot: "dinner", minutes: 35, diet: "vegetarian", ingredients: [{ foodId: "lentils", grams: 150 }, { foodId: "rice", grams: 120 }, { foodId: "olive-oil", grams: 10 }, { foodId: "yogurt", grams: 100 }], extras: ["בצל מטוגן", "כמון", "מלח"], steps: ["מבשלים עדשים ואורז יחד", "מטגנים בצל עד שהוא שחום", "מגישים עם הבצל ויוגורט בצד"] },
  { id: "tuna-pita", name: "סלט טונה בפיתה", slot: "lunch", minutes: 8, diet: "pescatarian", ingredients: [{ foodId: "tuna", grams: 100 }, { foodId: "pita", grams: 70 }, { foodId: "tomato", grams: 80 }, { foodId: "cucumber", grams: 80 }, { foodId: "olive-oil", grams: 5 }], extras: ["לימון", "בצל ירוק"], steps: ["מערבבים טונה עם ירקות קצוצים, לימון ושמן זית", "ממלאים פיתה"] },
  { id: "tofu-stirfry", name: "טופו מוקפץ עם אורז וירקות", slot: "dinner", minutes: 20, diet: "vegan", ingredients: [{ foodId: "tofu", grams: 150 }, { foodId: "rice", grams: 150 }, { foodId: "broccoli", grams: 100 }, { foodId: "carrot", grams: 60 }, { foodId: "olive-oil", grams: 10 }], extras: ["רוטב סויה", "ג׳ינג׳ר", "שום"], steps: ["מייבשים טופו וחותכים לקוביות", "מקפיצים עד שהוא זהוב", "מוסיפים ירקות ורוטב, ומגישים עם אורז"] },
  { id: "hummus-plate", name: "צלחת חומוס, ביצה ופיתה", slot: "lunch", minutes: 10, diet: "vegetarian", ingredients: [{ foodId: "hummus", grams: 100 }, { foodId: "egg", grams: 50 }, { foodId: "pita", grams: 70 }, { foodId: "tomato", grams: 80 }], steps: ["מבשלים ביצה 9 דקות", "מגישים עם חומוס, פיתה ועגבנייה"] },
  { id: "quinoa-bowl", name: "קערת קינואה, חומוס וטחינה", slot: "lunch", minutes: 15, diet: "vegan", ingredients: [{ foodId: "quinoa", grams: 150 }, { foodId: "chickpeas", grams: 100 }, { foodId: "tomato", grams: 80 }, { foodId: "cucumber", grams: 80 }, { foodId: "tahini", grams: 15 }], extras: ["לימון", "פטרוזיליה"], steps: ["מבשלים קינואה", "מוסיפים חומוס גרגירים וירקות", "מזלפים טחינה ולימון"] },
  { id: "cottage-sandwich", name: "כריך קוטג׳ וירקות", slot: "breakfast", minutes: 5, diet: "vegetarian", ingredients: [{ foodId: "ww-bread", grams: 70 }, { foodId: "cottage", grams: 100 }, { foodId: "cucumber", grams: 60 }, { foodId: "tomato", grams: 60 }], steps: ["מורחים קוטג׳ על לחם מלא", "מוסיפים ירקות פרוסים"] },
  { id: "bolognese", name: "פסטה ברוטב בשר ועגבניות", slot: "dinner", minutes: 30, diet: "omnivore", ingredients: [{ foodId: "pasta", grams: 180 }, { foodId: "beef", grams: 100 }, { foodId: "tomato", grams: 150 }, { foodId: "olive-oil", grams: 5 }], extras: ["בצל", "שום", "בזיליקום"], steps: ["משחימים בשר טחון עם בצל ושום", "מוסיפים עגבניות ומבשלים 15 דקות", "מערבבים עם פסטה"] },
  { id: "banana-shake", name: "שייק בננה ושיבולת שועל", slot: "snack", minutes: 3, diet: "vegetarian", ingredients: [{ foodId: "milk", grams: 250 }, { foodId: "banana", grams: 120 }, { foodId: "oats", grams: 30 }, { foodId: "peanut-butter", grams: 10 }], steps: ["טוחנים הכל בבלנדר"] },
  { id: "apple-pb", name: "תפוח וחמאת בוטנים", slot: "snack", minutes: 2, diet: "vegan", ingredients: [{ foodId: "apple", grams: 180 }, { foodId: "peanut-butter", grams: 16 }], steps: ["פורסים תפוח ומורחים חמאת בוטנים"] },
  { id: "lentil-soup", name: "מרק עדשים", slot: "dinner", minutes: 35, diet: "vegan", ingredients: [{ foodId: "lentils", grams: 200 }, { foodId: "carrot", grams: 60 }, { foodId: "tomato", grams: 100 }, { foodId: "olive-oil", grams: 5 }, { foodId: "ww-bread", grams: 35 }], extras: ["בצל", "כמון", "לימון"], steps: ["מטגנים בצל וגזר", "מוסיפים עדשים, עגבנייה ומים ומבשלים 25 דקות", "טוחנים חלקית ומגישים עם לחם"] },
];

export function recipeNutrition(r: Recipe) {
  const items = r.ingredients.map((i) => nutritionFor(i.foodId, i.grams));
  const total = items.reduce((a, x) => ({ kcal: a.kcal + x.kcal, protein: a.protein + x.protein, carbs: a.carbs + x.carbs, fat: a.fat + x.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  return { items, total: { kcal: Math.round(total.kcal), protein: Math.round(total.protein), carbs: Math.round(total.carbs), fat: Math.round(total.fat) } };
}

export function fitsDiet(diet: Recipe["diet"], pref: "omnivore" | "vegetarian" | "vegan" | "pescatarian") {
  if (pref === "omnivore") return true;
  if (pref === "vegan") return diet === "vegan";
  if (pref === "vegetarian") return diet === "vegan" || diet === "vegetarian";
  return diet !== "omnivore"; // pescatarian
}
