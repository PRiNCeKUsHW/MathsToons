/* What the app contains. To add a class, chapter or level, add it here.
   starsToPass: stars needed in a chapter before the next chapter opens.
   front: the level is seen straight from the front (js/stage.js), so that its angles are true. */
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
