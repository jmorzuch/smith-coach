# Smith Coach

A workout web app for a Major Fitness B52 Smith machine and a 300 lb plate set, with optional Bowflex 552 or 1090 dumbbells. It tests your baseline on four lifts, then gives you the exercises, sets, reps and weight for each workout. The focus is chest, shoulders, biceps and quads, with some back and hamstring work for balance.

No build step and no server. Workouts are saved in your browser, so download a backup from Settings now and then.

## How weights are chosen

- **Baseline:** sets of 5, going up in weight until one feels hard. That gives an estimated one-rep max.
- **First workout:** each lift starts at a weight that should leave about 2 reps in the tank.
- **Go up:** when every set reaches the top of its rep range.
- **Go down about 10%:** after two short workouts in a row, or one that is far short.
- **Every 6th week** is lighter, with one fewer set per lift.

Exercises, days and starting ratios are at the top of `js/program.js`. The exercise pictures and setup steps are in `js/guide.js`.

## Run and test

```
python -m http.server 8123
node --test
```
