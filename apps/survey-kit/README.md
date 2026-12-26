# Survey and Statistics Kit

Make a questionnaire, collect answers, and understand them. Or open answers you already have in Excel, for example from Google Forms.

## How to use
1. **Questions:** add them one by one, paste a list, or open a Word file. There are single and multiple choice, scales, tables of statements, numbers, dates and free text. A question can depend on an earlier answer.
2. **Answers**, in any mix:
   - **On this device:** one person after the other.
   - **On paper:** print the questionnaire, then type in the numbers of the answers.
   - **By message:** save the form as a file and send it by WhatsApp or email. People fill it in and send back one long word. Paste the messages, or a whole chat, into the app.
   - **From Excel or CSV:** one person per line, questions in the first line.
3. **Results:** a table, a chart and averages for each question. You can look at one group only.
4. **Compare:** choose two questions. The app picks the test that fits and says in plain words what came out.
5. **Report:** PDF or Word with all results and the comparisons you added. The answers can be saved for Excel, SPSS or R.

**How many people?** works out the number of answers you need, also by Yamane’s formula, and shares them out over groups.

## The tests
| You compare | Test | Second test, by order |
|---|---|---|
| A number in two groups | Welch’s t-test, Cohen’s d | Mann–Whitney |
| A number in three or more groups | ANOVA, η², pairs with Holm correction | Kruskal–Wallis |
| Two choice questions | Chi-square, Cramér’s V; Fisher’s exact test for 2 by 2 | |
| Two numbers | Pearson, line of best fit | Spearman |
| Before and after | Paired t-test | Wilcoxon |
| Statements of one table | Cronbach’s alpha | |

The results were checked against SciPy on more than 200 made-up examples and agree to at least 8 digits. Mann–Whitney and Wilcoxon use the normal approximation, so with fewer than about 10 answers other programs can show slightly different values.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **A test is only as good as the way you asked.** If people were not chosen by chance, the results hold for those you asked, not for everybody.
- “Probably real” means p below 0.05. “Not shown” does not mean that there is no difference.
- Scales and tables of statements are counted as numbers. That is common, but some teachers ask for the second test. Both are shown.
- Put `(-)` at the end of a statement that means the opposite of the others.
- The example is made up.

## Your data
Everything stays in this browser. Nothing is sent anywhere. The form file sends nothing by itself either: people send you their answers. The long word in their message can be read by anyone who has this app, so it is not secret. Save a backup now and then.

## Limits
- It is not an online survey. There is no link that collects answers by itself, because that would need a server.
- No regression with several causes, factor analysis, weighting or repeated measures over more than two times.
- Free texts are listed and common English filler words left out, but not sorted by meaning.
- Up to 100 surveys, 150 questions and 5,000 answers in each.
