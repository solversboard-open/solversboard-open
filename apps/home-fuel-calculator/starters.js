// Usual appliances: [key of the name, watts, hours a day, days a week, percent of the time it really runs, motor]. Common values for a first guess, not measured ones.
export const USUAL = {
  gLight: [['ledBulb', 9, 5, 7, 100], ['oldBulb', 60, 5, 7, 100], ['tube', 40, 5, 7, 100], ['outdoor', 20, 11, 7, 100]],
  gCool: [['ceilingFan', 70, 8, 7, 100], ['standFan', 55, 8, 7, 100], ['ac1', 950, 6, 7, 65, 1], ['ac15', 1400, 6, 7, 65, 1], ['acInv', 1000, 6, 7, 50], ['heater', 2000, 3, 7, 60]],
  gKitchen: [['fridge', 120, 24, 7, 35, 1], ['fridgeBig', 200, 24, 7, 35, 1], ['freezer', 180, 24, 7, 40, 1], ['kettle', 2000, 0.3, 7, 100], ['microwave', 1200, 0.3, 7, 100], ['hotplate', 1500, 1.5, 7, 70], ['oven', 2200, 0.7, 2, 60], ['riceCooker', 700, 0.7, 5, 100], ['blender', 400, 0.1, 5, 100], ['toaster', 900, 0.1, 7, 100]],
  gScreen: [['tvSmall', 50, 5, 7, 100], ['tvBig', 120, 5, 7, 100], ['decoder', 15, 24, 7, 100], ['laptop', 60, 5, 7, 100], ['desktop', 150, 5, 7, 100], ['router', 10, 24, 7, 100], ['phone', 10, 3, 7, 100], ['sound', 40, 3, 7, 100]],
  gWork: [['iron', 1200, 0.5, 4, 60], ['washer', 500, 1, 3, 70, 1], ['pump', 900, 0.5, 7, 100, 1], ['waterHeater', 2500, 1, 7, 80], ['dryer', 1500, 0.2, 4, 100], ['sewing', 100, 2, 5, 60]],
};
