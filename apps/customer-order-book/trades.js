// What each trade usually needs, as a start: steps of the work, things to ask for, a day in between (fitting, proof), kinds of measurements. Everything can be changed in the app. English only.
const women = ['Bust', 'Under bust', 'Waist', 'Hips', 'Shoulder', 'Neck', 'Sleeve length', 'Round sleeve', 'Shoulder to bust', 'Shoulder to waist', 'Blouse length', 'Skirt length', 'Gown length', 'Trouser length', 'Thigh', 'Knee', 'Ankle'], men = ['Neck', 'Chest', 'Stomach', 'Hips', 'Shoulder', 'Sleeve length', 'Round sleeve', 'Wrist', 'Top length', 'Trouser waist', 'Trouser length', 'Thigh', 'Knee', 'Ankle', 'Head'], children = ['Chest', 'Waist', 'Hips', 'Shoulder', 'Sleeve length', 'Top length', 'Gown length', 'Trouser length', 'Head'];
export const TRADES = {
  tailor: { stages: ['Cutting', 'Sewing', 'Finishing'], asks: ['Style', 'Fabric', 'Colour'], middle: 'Fitting', days: 14, sizes: true },
  baker: { stages: ['Baking', 'Decorating'], asks: ['Flavour', 'Size', 'Colours', 'Words on it', 'Allergies'], middle: '', days: 5, sizes: false },
  caterer: { stages: ['Shopping', 'Cooking'], asks: ['Event', 'Number of guests', 'Allergies and diets'], middle: 'Tasting', days: 14, sizes: false },
  printer: { stages: ['Design', 'Printing', 'Finishing'], asks: ['Size', 'Paper or material', 'Colours', 'Sides'], middle: 'Proof', days: 5, sizes: false },
  repair: { stages: ['Checking', 'Waiting for parts', 'Repairing', 'Testing'], asks: ['Make and model', 'Serial number', 'Fault', 'Condition', 'Left with it'], middle: '', days: 3, sizes: false },
  laundry: { stages: ['Washing', 'Ironing'], asks: ['Pieces', 'Stains or damage'], middle: '', days: 3, sizes: false },
  other: { stages: [], asks: [], middle: '', days: 7, sizes: false },
};
export const SETS = [{ name: 'Women', list: women }, { name: 'Men', list: men }, { name: 'Children', list: children }];
