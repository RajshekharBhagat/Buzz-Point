// Everything here is made up: the people, the posts and what they say.

export const SAMPLE_PEOPLE = ["Maya", "Kofi", "Aya", "Dario", "Ceren", "Tomas", "Ines", "Jun", "Priya", "Leo", "Noor", "Sam"];

/** hours ago, author, title, text, replies */
export const SAMPLE_POSTS: [number, string, string, string, string[]][] = [
  [92, "Maya", "Start here: say hello", "New to the hive? Tell us what you draw and which tool you use.", ["Aseprite, mostly tiny animals.", "Graph paper first, then the screen."]],
  [81, "Kofi", "Ridge at dusk, 11 colours", "Built back to front: sky bands first, then each ridge a step darker.", ["The far ridge is so soft.", "Saved for my reference folder."]],
  [74, "Aya", "Dither or band?", "Every sky I dither looks noisy at small sizes. Where do you draw the line?", ["Band under 64 pixels, dither above.", "Dither only where two bands meet."]],
  [66, "Dario", "Mushroom, 12 × 12", "Half the sprite, mirrored. Good warm-up.", ["The highlight sells it."]],
  [59, "Ceren", "Palettes that never fail", "Drop the palette you go back to every time.", ["Anything with a warm shadow.", "Four greys and one red."]],
  [52, "Jun", "Night shift", "Each lit window is one pixel. I gave three of them a story.", ["Someone on floor nine never sleeps.", "I want to live here."]],
  [47, "Ines", "How big is your canvas?", "I start at 32 and always regret it by the time I reach the hands.", ["48. Hands need the room.", "16, and no hands."]],
  [43, "Tomas", "Harbour moon", "The reflection is just the moon, broken up row by row.", ["Breaking it by row is clever."]],
  [38, "Priya", "First walk cycle", "Six frames. The feet slide a little and I can’t see why.", ["Your contact frame is one pixel short.", "Lock the planted foot, move the body."]],
  [33, "Leo", "Small ghost", "He is not scary and he knows it.", ["Protect him.", "Give him a tiny hat."]],
  [31, "Sam", "Fonts under eight pixels", "I drew a full alphabet at five pixels tall. The letter S was a fight.", ["The S always is.", "Lower case next, if you dare."]],
  [29, "Noor", "Outlines: yes or no", "I’ve stopped outlining everything and my sprites finally breathe.", ["Outline the player, not the world.", "Coloured outlines are the middle way."]],
  [26, "Sam", "Red canyon", "Practised value first, then swapped the greys for reds.", ["Value first, always."]],
  [23, "Jun", "Rooftops after rain", "The wet roofs are the same colours as the sky, one step darker.", ["I can hear this one.", "The puddles do so much."]],
  [22, "Aya", "Potion shelf, part one", "One down, eleven to go.", ["Part two needs a purple one.", "The glass edge is lovely."]],
  [20, "Kofi", "Six colour challenge", "One picture, six colours, any size. Post yours by tonight.", ["In. Already regretting it.", "Does transparent count?", "It does not count.", "Six is plenty if two are close."]],
  [17.5, "Ceren", "Cat, unimpressed", "Portrait of my supervisor.", ["She has seen my code.", "Those eyes.", "Six colours? This counts!"]],
  [15.5, "Tomas", "Lighthouse in 32 by 32", "One colour for the beam, and it touches nothing else.", ["The empty space makes it.", "This counts for the challenge too."]],
  [14, "Jun", "Is anti-aliasing cheating?", "Asking for a friend who has been arguing about it for two hours.", ["Only if you let a tool do it.", "By hand, it’s a craft.", "Your friend needs a walk."]],
  [12.6, "Noor", "Grass in four tiles", "Two plain ones, one with a tuft, one with a flower. Use the flower rarely.", ["Rarely is the hard part."]],
  [11.5, "Dario", "Low tide", "My six: two blues, two sands, one white, one mistake I kept.", ["The mistake is the best part.", "That horizon line!", "Instant favourite."]],
  [10.2, "Leo", "What do you listen to while drawing?", "I need something without words or I start typing the lyrics.", ["Rain sounds and regret.", "The same album since spring."]],
  [9, "Maya", "Tiles that don’t look tiled", "Break the edge, not the middle. Your eye finds seams before it finds repeats.", ["This fixed my grass.", "Can you show the edge up close?"]],
  [7.6, "Aya", "Potion shelf, part two", "By request, the purple one.", ["You listened!", "Ten to go."]],
  [6.5, "Ines", "Last light", "Six colours, forty minutes, one cold cup of tea.", ["The tea was worth it.", "How is that only six?", "The purple is doing everything."]],
  [5.3, "Sam", "Clouds are just stacked circles", "Three circles, flat bottom, one lighter row on top. That’s the whole trick.", ["I have wasted years.", "The flat bottom! Of course."]],
  [4, "Priya", "Walk cycle, fixed", "Locked the planted foot, like you said. It walks!", ["It walks!", "So much weight now.", "Post it next to the first one."]],
  [2.2, "Leo", "Ghost got a hat", "You asked. He is unbearable now.", ["He earned it.", "Perfect. No notes.", "Now a scarf.", "This made my evening."]],
  [1.4, "Kofi", "Challenge results: nineteen entries", "All of them held to six colours. One of them held to four.", ["Four! Who?", "Same again next month, please."]],
  [0.8, "Tomas", "Vote: next week’s theme?", "Rain, kitchens or tiny vehicles?", ["Tiny vehicles.", "Rain, please.", "Kitchens. Think of the steam.", "Tiny vehicles in the rain."]],
];

/** hours ago, for the replay; the words belong to the chat page */
export const SAMPLE_CHATS: [number, string][] = [
  [5.2, "Kofi"], [5.15, "Jun"], [5.1, "Maya"], [5.05, "Jun"], [5, "Kofi"], [3.1, "Ines"], [3, "Sam"], [1.4, "Ceren"],
  [1.35, "Leo"], [0.6, "Aya"], [0.3, "Dario"], [0.12, "Noor"], [0.1, "Priya"], [0.07, "Maya"], [0.04, "Noor"],
];

const THINGS = ["clouds", "water tiles", "walk cycles", "tiny castles", "night skies"];
const TITLES = [
  "{A}, first try", "How do you start with {a}?", "My {a}, one month in", "{A} or {b}?", "Stuck on {a}",
  "What nobody says about {a}", "A small win with {a}", "{A} on a Sunday", "Show me your {a}", "Rethinking {a}",
  "{A}, attempt {n}", "{A}, day {n}", "Help with {a}", "{A} in {n} minutes", "I was wrong about {a}",
  "In praise of {a}", "{A} before {b}",
];
const TEXTS = [
  "Been at this for a week. What would you change?", "Short version: slower is better.",
  "Asking before I ruin another one.", "I went in with low hopes and came out converted.",
  "Took your advice from last time. It helped.", "No question, I’m just pleased with it.",
  "Tell me I’m not the only one.", "Everything I know about it fits on one page. Here’s the page.",
];
const REPLIES = [
  "This is the one.", "Took me a year to learn that.", "Following this.", "Try it slower next time.",
  "Honestly, great work.", "Same thing happened to me.", "Can you share more detail?", "I disagree, but I like it.",
  "Saving this for later.", "That second one especially.", "Start smaller.", "You’re closer than you think.",
  "Do it twice, keep the second.", "I needed to read this today.", "Trying this tonight.", "More of this, please.",
];
const NAMES = "Arjun Meera Ravi Anika Dev Tara Omar Lina Hugo Elsa Mateo Rosa Kenji Yuki Min Hana Chidi Ama Kwame Zola Nils Freya Ivan Mila Petra Otto Clara Paulo Bea Luca Gia Finn Niamh Theo Ada Isha Farah Karim Zara".split(" ");

const pick = <T>(list: readonly T[], r: () => number) => list[Math.floor(r() * list.length)];

export function madeUpTitle(r: () => number, used: Set<string>) {
  let title = "";
  for (let i = 0; i < 12; i++) {
    const a = Math.floor(r() * THINGS.length);
    const b = (a + 1 + Math.floor(r() * (THINGS.length - 1))) % THINGS.length;
    title = pick(TITLES, r)
      .replace("{A}", THINGS[a][0].toUpperCase() + THINGS[a].slice(1))
      .replace("{a}", THINGS[a])
      .replace("{b}", THINGS[b])
      .replace("{n}", String(2 + Math.floor(r() * 58)));
    if (!used.has(title)) break;
  }
  used.add(title);
  return title;
}

export const madeUpText = (r: () => number) => pick(TEXTS, r);
export const madeUpReply = (r: () => number) => pick(REPLIES, r);
export const madeUpName = (i: number) =>
  `${NAMES[i % NAMES.length]} ${String.fromCharCode(65 + (Math.floor(i / NAMES.length) % 26))}.`;
