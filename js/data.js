/* What the app contains. To add a class, chapter or level, add it here.
   starsToPass: stars needed in a chapter before the next chapter opens.
   front: the level is seen straight from the front (js/stage.js), so that its angles are true. */
window.MT = { games: {}, places: {} };
MT.locks = false; // true: stars open the next level and chapter. false: everything is open

MT.classes = [
  { id: 6, open: true, chapters: [
    { id: 1, title: "Patterns", starsToPass: 12, levels: [
      { id: "tri", game: "squad", mode: "triangle", place: "village", title: "Triangle gates",
        why: "Each new row is one marble longer, so you add 2, then 3, then 4." },
      { id: "sq", game: "squad", mode: "square", place: "beach", title: "Square gates",
        why: "Every L shape is the next odd number. Odd numbers build squares!" },
      { id: "team", game: "squad", mode: "team", place: "park", title: "Team up",
        why: "Two triangles that are neighbours fit together into a square." },
      { id: "hex", game: "squad", mode: "hexagon", place: "palace", title: "Hexagon gates",
        why: "A hexagon has 6 sides, so every ring is 6 marbles bigger." },
      { id: "laser", game: "laser", place: "city", title: "Laser web",
        why: "Each new light joins all the old ones. Those are the triangle numbers again!" },
      { id: "snow", game: "snowflake", place: "winter", title: "Snowflake maker",
        why: "Every line turns into 4 lines, so the number is multiplied by 4 each time." }
    ] },
    { id: 2, title: "Lines and angles", starsToPass: 12, levels: [
      { id: "stars", game: "stars", place: "desert", front: true, title: "Star lines",
        why: "A line segment has two ends, a ray has one, and a line has none." },
      { id: "keys", game: "keys", place: "vault", front: true, title: "Angle keys",
        why: "The size of an angle is the turn between its arms. Longer arms do not make it bigger." },
      { id: "run", game: "marblerun", place: "workshop", front: true, title: "Marble run",
        why: "Acute is less than 90 degrees, right is 90, obtuse is between 90 and 180, straight is 180 and reflex is more." },
      { id: "light", game: "lighthouse", place: "sea", front: true, title: "Lighthouse",
        why: "Angles are measured in degrees. A right angle is 90 of them, half a turn 180 and a full turn 360." },
      { id: "dial", game: "skydial", place: "observatory", front: true, title: "Sky dial",
        why: "Put one arm on 0 and count up along that row. If no arm is on 0, subtract the two numbers." },
      { id: "glass", game: "sunwindow", place: "hall", front: true, title: "Sun window",
        why: "Angles that share a corner add up: 90 degrees make a right angle, 180 a straight line, 360 a full turn." }
    ] },
    { id: 3, title: "Number puzzles", starsToPass: 12, levels: [
      { id: "towers", game: "towers", place: "castle", front: true, title: "Beacon towers",
        why: "A fire burns where a number beats every neighbour. The biggest number of all always burns." },
      { id: "train", game: "train", place: "railway", front: true, title: "Mountain train",
        why: "Find the two marks a number lies between, then see how far along it is." },
      { id: "mirror", game: "mirror", place: "lake", front: true, title: "Mirror lake",
        why: "A number that reads the same from both ends is called a palindrome. Turn a number round and add: you often get one." },
      { id: "k6174", game: "k6174", place: "machine", front: true, title: "The 6174 machine",
        why: "Take four digits, not all the same. Biggest minus smallest, again and again, always ends at 6174. D. R. Kaprekar found this in 1949." },
      { id: "crane", game: "crane", place: "harbour", front: true, title: "Harbour crane",
        why: "To reach a big number, start with the biggest part and fill up what is missing." },
      { id: "race21", game: "race21", place: "river", front: true, title: "Race to 21",
        why: "Land on 1, 5, 9, 13 and 17. From there the other player can never reach 21, but you always can." }
    ] },
    { id: 4, title: "Charts and data", starsToPass: 12, levels: [
      { id: "traffic", game: "traffic", place: "crossing", front: true, title: "Traffic count",
        why: "One mark for each thing you see, and every fifth mark crosses the other four. Then you can count in fives." },
      { id: "shoes", game: "shoes", place: "shoeshop", front: true, title: "Shoe shop",
        why: "Put numbers in order and they start to talk: the smallest, the largest and the one that comes most often." },
      { id: "kites", game: "kites", place: "rooftop", front: true, title: "Kite market",
        why: "In a picture chart one picture stands for many things. The key tells you how many." },
      { id: "skyline", game: "skyline", place: "nightcity", front: true, title: "Night skyline",
        why: "In a bar graph the height shows the number. All bars start at 0 and are equally wide." },
      { id: "tigers", game: "tigers", place: "forest", front: true, title: "Tiger watch",
        why: "A graph is only as good as its numbers. Check every bar against the table." },
      { id: "peaks", game: "peaks", place: "summit", front: true, title: "Honest peaks",
        why: "A picture can fool you. Look for the same width, a scale that starts at 0 and the right height." }
    ] },
    { id: 5, title: "Factors and primes", starsToPass: 12, levels: [
      { id: "drums", game: "drums", place: "festival", front: true, title: "Festival drums",
        why: "Numbers you reach by counting in 3s are multiples of 3. Where two such counts meet, you have a common multiple." },
      { id: "frog", game: "frog", place: "pond", front: true, title: "Frog leap",
        why: "A jump lands on a number when it divides that number exactly. Then it is a factor." },
      { id: "cave", game: "cave", place: "cave", front: true, title: "Crystal cave",
        why: "A prime number has exactly two factors: 1 and itself. All the others above 1 are products of primes." },
      { id: "thread", game: "thread", place: "atelier", front: true, title: "Thread art",
        why: "If two numbers share no factor other than 1, they are co-prime. Then the thread visits every peg." },
      { id: "gems", game: "gems", place: "jeweller", front: true, title: "Gem cutter",
        why: "However you cut a number, you always end with the same primes." },
      { id: "bags", game: "bags", place: "airport", front: true, title: "Baggage belt",
        why: "The last digits tell you a lot: one digit for 2, 5 and 10, two for 4, three for 8." }
    ] },
    { id: 6, title: "Perimeter and area" },
    { id: 7, title: "Fractions" },
    { id: 8, title: "Drawing shapes" },
    { id: 9, title: "Symmetry" },
    { id: 10, title: "Negative numbers" }
  ] },
  { id: 7, open: false },
  { id: 8, open: false }
];
