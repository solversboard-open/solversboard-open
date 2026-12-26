# Maths Kit

A calculator, equations with steps, graphs and everyday school tools on one page. It shows how an answer is found, so it is good for learning and for checking homework. Everything runs on your device and works offline.

## What it does

- **Calculator**: answers stay exact (3/4 + 1/6 = 11/12, √12 + √27 = 5√3, sin 60° = √3/2) and are also shown as a decimal, a mixed number, in standard form and as prime factors where that fits. Degrees or radians, powers, roots, logs, factorials, nCr and nPr, percentages, HCF and LCM. Keep a number in a letter with `a = 5`. The last 300 sums stay on your device.
- **Equations**: straight-line, quadratic (by factors, with the formula, by completing the square), higher powers, letters below the line, inequalities, up to five equations together, one straight and one curved equation together, and getting a letter alone in a formula. Every step is written in words, and answers are put back in to check them. Expressions are multiplied out, tidied up and factorised, with the slope (derivative) of polynomials.
- **Graphs**: up to six lines: y = …, x = …, circles and other shapes in x and y, shaded inequalities, points, and letters you can slide. It lists where lines cross 0 and each other and where they turn, makes a table of values, and saves a picture.
- **Numbers**: fractions, HCF/LCM/factors, percentages, sharing in a ratio, standard form and rounding, number bases, averages and spread, sequences, simple and compound interest, times tables. With steps.
- **Shapes**: area, perimeter, volume and surface of twelve shapes, Pythagoras, and any triangle from three known parts (sine and cosine rule, both triangles when two fit).
- **Units**: thirteen kinds, from length to fuel use.

## Good to know

- `1/2x` is read from left to right as half of x. Write `1/(2x)` when the x is below the line. The picture under the box shows how your line was understood.
- `200 + 10%` means 200 with 10% of it added (220).
- A comma before exactly three digits groups thousands (1,200); otherwise it is a decimal comma (3,5).
- Angles are in degrees unless you choose radians. Graphs of sin, cos and tan follow the same choice.
- On a graph with a mouse, click the graph first (or hold Ctrl or Shift) to zoom with the wheel, so the page can still scroll.

## Limits, honestly

- It covers usual school topics. No complex numbers, matrices, integrals, limits, logarithm or root equations with written steps. Such equations, and those with sin or powers like 2^x, are solved by trying numbers closer and closer, from −100 to 100 or in one full turn: answers outside that range are not found, and answers are rounded.
- Zeros and turning points on a graph are found by looking at many places. A very narrow spike can be missed.
- No word problems, and it can't read a photo of a sum.
- Always check what your teacher or exam allows. Your own working counts.

## Privacy

No account, no tracking, no network requests. Your last sums and graphs are saved only in this browser.

## For developers

`read.js` reads typed maths into a tree and writes it back as text or MathML. `number.js` has exact fractions, roots and π. `algebra.js` solves and explains. `graph.js` draws and finds points. `kit.js` has the number, shape and unit tools, `sketch.js` the drawings. No libraries. The solver was compared with SymPy on 1,230 random equations, inequalities, systems and expressions.
