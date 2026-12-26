/* What the app contains. To add a class, chapter or level, add it here.
   starsToPass: stars needed in a chapter before the next chapter opens. */
window.MT = { games: {}, places: {} };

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
    { id: 2, title: "Lines and angles" },
    { id: 3, title: "Number puzzles" },
    { id: 4, title: "Charts and data" },
    { id: 5, title: "Factors and primes" },
    { id: 6, title: "Perimeter and area" },
    { id: 7, title: "Fractions" },
    { id: 8, title: "Drawing shapes" },
    { id: 9, title: "Symmetry" },
    { id: 10, title: "Negative numbers" }
  ] },
  { id: 7, open: false },
  { id: 8, open: false }
];
