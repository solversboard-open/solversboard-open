// Names of months and weekdays (from Sunday) in languages that many browsers don't know. After Unicode CLDR.
const list = s => s.split('|');
const of = (long, short, days, few, tiny) => ({ month: { long: list(long), short: list(short) }, weekday: { long: list(days), short: list(few), narrow: list(tiny) } });
export const OWN = {
  yo: of('Ṣẹ́rẹ́|Èrèlè|Ẹrẹ̀nà|Ìgbé|Ẹ̀bibi|Òkúdu|Agẹmọ|Ògún|Owewe|Ọ̀wàrà|Bélú|Ọ̀pẹ̀', 'Ṣẹ́r|Èrèl|Ẹrẹ̀n|Ìgb|Ẹ̀bi|Òkú|Agẹ|Ògú|Owe|Ọ̀wà|Bél|Ọ̀pẹ̀', 'Àìkú|Ajé|Ìsẹ́gun|Ọjọ́rú|Ọjọ́bọ|Ẹtì|Àbámẹ́ta', 'Àìkú|Ajé|Ìsẹ́|Ọjọ́r|Ọjọ́b|Ẹtì|Àbá', 'À|A|Ì|Ọ|Ọ|Ẹ|À'),
  ha: of('Janairu|Faburairu|Maris|Afirilu|Mayu|Yuni|Yuli|Agusta|Satumba|Oktoba|Nuwamba|Disamba', 'Jan|Fab|Mar|Afi|May|Yun|Yul|Agu|Sat|Okt|Nuw|Dis', 'Lahadi|Litinin|Talata|Laraba|Alhamis|Jumma’a|Asabar', 'Lah|Lit|Tal|Lar|Alh|Jum|Asa', 'L|L|T|L|A|J|A'),
  ig: of('Jenụwarị|Febrụwarị|Maachị|Epreel|Mee|Juun|Julaị|Ọgọọst|Septemba|Ọktoba|Novemba|Disemba', 'Jen|Feb|Maa|Epr|Mee|Juu|Jul|Ọgọ|Sep|Ọkt|Nov|Dis', 'Sọndee|Mọnde|Tiuzdee|Wenezdee|Tọọzdee|Fraịdee|Satọdee', 'Sọn|Mọn|Tiu|Wen|Tọọ|Fraị|Sat', 'S|M|T|W|T|F|S'),
  so: of('Jannaayo|Febraayo|Maarso|Abriil|Maayo|Juun|Luulyo|Ogosto|Sebteembar|Oktoobar|Noofeembar|Diseembar', 'Jan|Feb|Mar|Abr|May|Jun|Lul|Ogs|Seb|Okt|Nof|Dis', 'Axad|Isniin|Talaado|Arbaco|Khamiis|Jimco|Sabti', 'Axd|Isn|Tldo|Arbc|Khms|Jmc|Sbti', 'A|I|T|A|Kh|J|S'),
  zu: of('Januwari|Februwari|Mashi|Ephreli|Meyi|Juni|Julayi|Agasti|Septhemba|Okthoba|Novemba|Disemba', 'Jan|Feb|Mas|Eph|Mey|Jun|Jul|Aga|Sep|Okt|Nov|Dis', 'ISonto|UMsombuluko|ULwesibili|ULwesithathu|ULwesine|ULwesihlanu|UMgqibelo', 'Son|Mso|Bil|Tha|Sin|Hla|Mgq', 'S|M|B|T|S|H|M'),
  xh: of('Janyuwari|Februwari|Matshi|Epreli|Meyi|Juni|Julayi|Agasti|Septemba|Okthoba|Novemba|Disemba', 'Jan|Feb|Mat|Epr|Mey|Jun|Jul|Aga|Sep|Okt|Nov|Dis', 'Cawe|Mvulo|Lwesibini|Lwesithathu|Lwesine|Lwesihlanu|Mgqibelo', 'Caw|Mvu|Bin|Tha|Sin|Hla|Mgq', 'C|Mv|Sb|St|Sin|Hl|Mg'),
  rw: of('Mutarama|Gashyantare|Werurwe|Mata|Gicurasi|Kamena|Nyakanga|Kanama|Nzeri|Ukwakira|Ugushyingo|Ukuboza', 'Mut|Gas|Wer|Mat|Gic|Kam|Nya|Kan|Nze|Ukw|Ugu|Uku', 'Ku cyumweru|Kuwa mbere|Kuwa kabiri|Kuwa gatatu|Kuwa kane|Kuwa gatanu|Kuwa gatandatu', 'Cyu|Mbe|Kab|Gtu|Kan|Gnu|Gnd', 'Cy|Mb|Kb|Gt|Kn|Gn|Gd'),
};
