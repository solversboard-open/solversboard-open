// Ready-made projects as typed lines: name, length, "after" the number of another line of the same project. Days are first guesses.
export const STARTERS = [
  { id: 'empty', name: 'Empty project', text: '' },
  { id: 'house', name: 'Build a small house', text: `# Before
Draw the plan, 10 days
Building permit, 20 days, after 1
Buy cement, sand and blocks, 5 days, after 2
# Building
Clear and mark the land, 3 days, after 2
Dig the foundation, 5 days, after 4
Pour the foundation, 4 days, after 5+3
Walls up to the roof, 20 days, after 6
Roof, 10 days, after 7
Doors and windows, 6 days, after 8
# Inside
Electricity, 8 days, after 8
Water and pipes, 8 days, after 8
Plaster, 10 days, after 10+11
Floor and tiles, 8 days, after 12
Paint, 6 days, after 13+9
Ready to move in, milestone, after 14` },
  { id: 'event', name: 'Programme or conference', text: `# Decide
Choose the day and the theme, 3 days
Agree the budget, 5 days, after 1
Book the hall, 5 days, after 2
Invite the speakers, 10 days, after 1
# Tell people
Flyer and messages, 5 days, after 3+4
Registration, 15 days, after 5
# Get ready
Food and drinks, 5 days, after 2
Sound, screen and chairs, 5 days, after 3
Printed programme, 3 days, after 4
Meeting with all helpers, 1 day, after 7+8+9
The day itself, milestone, after 10+6
Thank everybody and pay all bills, 5 days, after 11` },
  { id: 'business', name: 'Open a shop or business', text: `# Plan
Talk to ten possible customers, 5 days
Prices, costs and money needed, 5 days, after 1
# Papers
Register the name, 10 days, after 2
Bank account, 5 days, after 3
# Place
Find a place, 15 days, after 2
Paint, shelves and sign, 10 days, after 5
First goods, 7 days, after 4+5
# Start
Photos, price list and messages, 4 days, after 7
Opening day, milestone, after 6+8` },
  { id: 'study', name: 'Final year project', text: `# Begin
Choose the topic with the supervisor, 5 days
Chapter 1: introduction, 10 days, after 1
Chapter 2: what others have written, 15 days, after 1
Chapter 3: method, 8 days, after 3
# Work
Questionnaire or experiment ready, 6 days, after 4
Collect the data, 15 days, after 5
Chapter 4: results, 10 days, after 6
Chapter 5: conclusion, 5 days, after 7
# Finish
Corrections from the supervisor, 10 days, after 2+8
Print and bind, 3 days, after 9
Hand in, milestone, after 10
Prepare the defence, 5 days, after 10` },
  { id: 'move', name: 'Move to another house', text: `Give notice for the old house, 1 day
Sort out what stays and goes, 5 days
Book a truck and helpers, 2 days
Collect boxes, 2 days
Pack what is not used daily, 5 days, after 2+4
Light, water and internet in the new house, 5 days
Clean the new house, 2 days
Pack the rest, 2 days, after 5
Moving day, 1 day, after 3+7+8
New address for bank, school and work, 3 days, after 9
Clean and hand over the old house, 2 days, after 9` },
  { id: 'website', name: 'New website or app', text: `# Think
What should it do, and for whom?, 3 days
Drawings of all pages, 5 days, after 1
Words and photos, 8 days, after 1
# Make
Build the pages, 12 days, after 2
Put in words and photos, 3 days, after 4+3
# Check
Try it with five people, 3 days, after 5
Repair what they found, 4 days, after 6
Online, milestone, after 7` },
];
