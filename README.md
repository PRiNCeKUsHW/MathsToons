# MathsToons

**Play now: https://princekushw.github.io/MathsToons/**

MathsToons is a free maths game for school children. Roll a line of marbles through a village at sunset, a beach, a park, a palace, a city at night and a snowy evening, and find the number that fits the pattern at every gate. Then learn about angles: join stars, turn a lighthouse and fill a stained-glass window with light. It runs in the browser on phones and laptops, with nothing to install and no account.

## How to play

1. Each level asks a question in its own place: marbles missing from a wall, stars to join, a key that fits a lock.
2. Tap or draw your answer before the clock runs out.
3. A mistake costs a star, and you can try again straight away. Every level is open, so play them in any order.

## What is in it now

Class 6, Patterns, in 6 levels:

| Level | What you practise |
|---|---|
| Triangle gates | 1 + 2 + 3 + 4 and so on: triangular numbers |
| Square gates | 1 + 3 + 5 + 7 and so on: odd numbers that build squares |
| Team up | two triangular numbers that make a square |
| Hexagon gates | 1 + 6 + 12 + 18 and so on: hexagon numbers |
| Laser web | counting the lines that join every pair of lamps |
| Snowflake maker | 3, 12, 48, 192: four times as many each step |

Class 6, Lines and angles, in 6 levels:

| Level | What you practise |
|---|---|
| Star lines | line segments, rays and lines, and how they are named |
| Angle keys | comparing angles, and why longer arms do not make an angle bigger |
| Marble run | acute, right, obtuse, straight and reflex angles |
| Lighthouse | turning a light to an angle given in degrees |
| Sky dial | reading a protractor with two scales, from either side |
| Sun window | finding a missing angle: 90° in a corner, 180° on a line, 360° all the way round |

Class 6, Number puzzles, in 6 levels:

| Level | What you practise |
|---|---|
| Beacon towers | comparing 3 and 4-digit numbers with their neighbours, in rows and in a grid |
| Mountain train | finding and reading numbers on a number line |
| Mirror lake | palindromes, mirror times, and turning a number round to add it |
| The 6174 machine | biggest minus smallest number from four digits, and the number 6174 |
| Harbour crane | adding big numbers in your head to reach an exact total |
| Race to 21 | a game of adding 1, 2 or 3 against a robot, and how to always win |

Class 6, Charts and data, in 6 levels:

| Level | What you practise |
|---|---|
| Traffic count | tally marks in bundles of five, reading them and comparing |
| Shoe shop | ordering data, the most frequent value, and a frequency table with a missing number |
| Kite market | picture charts with a key, half pictures, and choosing a good key |
| Night skyline | building and reading bar graphs, and choosing a scale |
| Tiger watch | checking a bar graph against its table and putting wrong bars right |
| Honest peaks | spotting pictures that mislead: a scale that does not start at 0, a wider shape, a wrong height |

Class 6, Factors and primes, in 6 levels:

| Level | What you practise |
|---|---|
| Festival drums | multiples, and where two counts meet: common multiples |
| Frog leap | factors, and jumps that reach two numbers: common factors |
| Crystal cave | sorting out the primes up to 50, and prime twins |
| Thread art | co-prime numbers, seen in a thread that visits every peg |
| Gem cutter | cutting a number into its prime factors, and always getting the same ones |
| Baggage belt | divisibility by 2, 4, 5, 8 and 10 from the last digits |

More chapters are on the way.

## Run it

It is plain HTML, CSS and JavaScript with no build step. Open `index.html`, or serve the folder:

    python -m http.server 8124

Every level is open for now. Set `MT.locks` to `true` in `js/data.js` to make stars open the next level and chapter again; `?all` in the address then opens everything for testing.

## Sounds

These sounds are cut from free recordings (CC0) on freesound.org:

- rolling marbles: https://freesound.org/s/629001/
- breaking wall: https://freesound.org/s/105278/, https://freesound.org/s/429402/, https://freesound.org/s/675728/
- clock: https://freesound.org/s/398275/
- buttons: https://freesound.org/s/878238/
- village: https://freesound.org/s/817744/
- beach: https://freesound.org/s/518669/
- park: https://freesound.org/s/427085/
- city: https://freesound.org/s/442640/
- winter: https://freesound.org/s/369423/

## Add a level

Add it to `js/data.js`. Each game lives in `js/games/`. Levels marked `front` are drawn straight from the front with `js/stage.js`, so every angle on the screen is true.
