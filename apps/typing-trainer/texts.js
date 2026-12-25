// Common words and own sentences in seven languages, and longer texts, all written for this app.
const W = s => s.trim().split(/\s+/), S = s => s.trim().split('\n').map(x => x.trim());
export const LANGS = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español', pt: 'Português', it: 'Italiano', sw: 'Kiswahili' };
export const WORDS = {
  en: W(`the of and to in is you that it he was for on are as with his they at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far really almost let above girl sometimes mountain cut young talk soon list song being leave family fall sad glad lad ask flask salad half hall dash flag glass shall alfalfa jazz lazy quick quiet queen box fox six next zoo size zero maze vivid value voice visit view`),
  fr: W(`le la les de des du un une et en est que qui dans pour pas sur se ce il elle nous vous ils avec tout plus par mais ou où on son sa ses mon ma mes ton leur au aux même aussi bien fait faire dit dire être avoir était sont ont peut va aller voir temps jour année homme femme enfant monde vie main chose maison ville pays eau pain table porte route train livre lettre mot nom école travail semaine matin soir nuit heure minute petit grand bon beau nouveau vieux jeune long dernier premier autre chaque deux trois quatre cinq six sept huit neuf dix sans sous entre avant après pendant depuis encore toujours jamais souvent déjà peu très trop assez ici là alors donc car comme quand comment pourquoi rien personne quelque prendre mettre venir savoir vouloir pouvoir devoir donner parler demander trouver laisser passer regarder aimer croire tenir porter montrer rester entendre finir partir sortir écrire lire répondre penser marché fille garçon père mère frère sœur ami tête bras yeux voix cœur air terre mer soleil pluie arbre fleur oiseau chat chien cheval rouge bleu vert blanc noir clair chaud froid ouvert fermé facile difficile possible important simple question réponse idée place côté fin début point ordre raison force prix argent marche salade glace jus quai kilo wagon`),
  de: W(`der die das und in den von zu mit sich auf für ist im dem nicht ein eine als auch es an werden aus er hat dass sie nach wird bei einer um am sind noch wie einem über einen so zum war haben nur oder aber vor zur bis mehr durch man sein wurde wenn können schon ihre dann unter wir soll ich du ihr uns euch mir dir kann muss gegen vom alle wieder doch jetzt immer hier heute morgen gestern sehr gut groß klein neu alt jung lang kurz schnell langsam warm kalt leicht schwer schön richtig falsch viel wenig jeder dieser andere erste letzte zwei drei vier fünf sechs sieben acht neun zehn gehen kommen machen sagen sehen geben nehmen lassen finden bleiben stehen liegen denken wissen glauben fragen lesen schreiben lernen spielen arbeiten kaufen bringen halten zeigen fahren laufen essen trinken schlafen öffnen Haus Kind Mann Frau Tag Jahr Zeit Woche Stunde Stadt Land Straße Weg Schule Arbeit Buch Brief Wort Name Tisch Tür Fenster Wasser Brot Milch Hand Kopf Auge Herz Freund Mutter Vater Bruder Schwester Baum Blume Sonne Regen Wind Zug Auto Rad Geld Preis Frage Antwort Bild Seite Anfang Ende Leben Welt weil damit während zwischen ohne seit gerade genau fast ganz etwas nichts jemand niemand oft nie einmal zusammen allein draußen oben unten links rechts das las als da falls half lag sah jahr hallo`),
  es: W(`el la los las de del que y en un una es se no por con para su al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho nada muchos cual poco ella estar estas algo nosotros ser tener hacer poder decir ir ver dar saber querer llegar pasar deber poner parecer quedar creer hablar llevar dejar seguir encontrar llamar venir pensar salir volver tomar conocer vivir sentir tratar mirar contar empezar esperar buscar entrar trabajar escribir perder entender pedir recibir recordar terminar casa día año tiempo vida mundo mano hombre mujer niño niña país ciudad calle camino puerta mesa agua pan libro carta palabra nombre escuela trabajo semana mañana tarde noche hora grande pequeño bueno malo nuevo viejo joven largo corto alto bajo primero último mejor peor fácil difícil dos tres cuatro cinco seis siete ocho nueve diez rojo azul verde blanco negro padre madre hermano hermana amigo cabeza ojo corazón voz tierra mar sol lluvia árbol flor perro gato aquí allí ahora siempre nunca luego después bien mal casi solo juntos dentro fuera cerca lejos arriba abajo sala falda gafas hada jalar`),
  pt: W(`o a os as de do da dos das e em um uma que é no na para com não por mais se como mas foi ao ele ela eles seu sua ou ser quando muito há nos já está eu também só pelo pela até isso entre era depois sem mesmo aos ter seus quem nas me esse você tinha foram essa num nem suas meu minha têm numa havia seja qual será nós tenho lhe deles essas esses pelas este dele tu te vocês vos lhes nosso nossa fazer dizer ir ver dar saber querer poder ficar chegar passar dever pôr achar deixar falar levar voltar encontrar chamar vir pensar sair tomar viver sentir olhar contar começar esperar procurar entrar trabalhar escrever perder entender pedir receber lembrar acabar casa dia ano tempo vida mundo mão homem mulher menino menina país cidade rua caminho porta mesa água pão livro carta palavra nome escola trabalho semana manhã tarde noite hora grande pequeno bom mau novo velho jovem longo curto alto baixo primeiro último melhor pior fácil difícil dois três quatro cinco seis sete oito nove dez vermelho azul verde branco preto pai mãe irmão irmã amigo cabeça olho coração voz terra mar sol chuva árvore flor cão gato aqui ali agora sempre nunca logo bem mal quase juntos dentro fora perto longe sala fala saga falha faz luz paz feliz`),
  it: W(`il lo la i gli le di a da in con su per tra fra e o ma se che non un uno una è sono ho ha hanno del della dei delle al alla dal dalla nel nella sul sulla come più anche questo questa quello quella quando dove chi cosa tutto tutti ogni altro altra molto poco tanto troppo sempre mai ancora già ora oggi ieri domani qui là poi prima dopo sotto sopra dentro fuori vicino lontano bene male così perché quindi mentre senza verso essere avere fare dire andare vedere dare sapere volere potere dovere stare venire uscire parlare trovare lasciare prendere mettere portare tenere pensare credere chiedere rispondere leggere scrivere aprire chiudere finire cominciare giocare lavorare vivere sentire guardare aspettare casa giorno anno tempo vita mondo mano uomo donna bambino bambina paese città strada porta tavolo acqua pane libro lettera parola nome scuola lavoro settimana mattina sera notte ora grande piccolo buono cattivo nuovo vecchio giovane lungo corto alto basso primo ultimo migliore facile difficile due tre quattro cinque sei sette otto nove dieci rosso blu verde bianco nero padre madre fratello sorella amico testa occhio cuore voce terra mare sole pioggia albero fiore cane gatto treno strada sala falla gas alga daga salsa scala vaso zio zucchero pizza quadro quasi`),
  sw: W(`na ya wa kwa ni la za katika cha kama hii huu hiyo huyo hilo hizi watu mtu mtoto watoto mama baba kaka dada rafiki nyumba shule mwalimu mwanafunzi kitabu barua neno jina kazi siku wiki mwezi mwaka leo kesho jana sasa asubuhi mchana jioni usiku saa maji chakula mkate maziwa chai sukari chumvi samaki nyama matunda ndizi embe meza kiti mlango dirisha barabara gari basi treni baiskeli mji kijiji nchi dunia bahari ziwa mto mlima mti maua jua mvua upepo mbwa paka ng'ombe ndege mkono mguu kichwa jicho moyo sauti moja mbili tatu nne tano sita saba nane tisa kumi kubwa ndogo nzuri mbaya mpya zamani ndefu fupi nyingi chache haraka polepole hapa pale kule ndani nje juu chini karibu mbali pamoja peke sana tu pia lakini au kwamba kwani kisha bado tayari kila wote yote nani nini wapi lini vipi kwenda kuja kuona kusema kufanya kusoma kuandika kula kunywa kulala kukaa kusimama kucheza kuimba kununua kuuza kupika kusaidia kuuliza kujibu kujifunza kufundisha kupenda kutaka kujua kufikiri kusikia kusafiri kurudi kuanza kuishi habari asante tafadhali ndiyo hapana salama furaha amani heshima ukweli wakati mahali sababu swali jibu hadithi wimbo lugha dada kaka sasa saga haja`),
};
export const SENTENCES = {
  en: S(`Keep your wrists straight and your shoulders loose.
    The bus was late, so we walked home in the rain.
    She wrote three letters before breakfast.
    Good tools make hard work a little easier.
    Do you know what time the market opens?
    He counted the money twice and closed the drawer.
    A quiet room is the best place to think.
    My brother plays football every Saturday morning.
    Please send me the list before Friday.
    The old clock on the wall has stopped again.
    We planted maize, beans and pumpkins behind the house.
    Nobody noticed that the lights were still on.
    It took them six days to paint the whole school.
    Slow practice today means quick fingers tomorrow.
    "Where is the key?" asked Zainab.
    The queue was long, but it moved quickly.
    If you make a mistake, fix it and go on.
    Fresh bread smells better than any perfume.`),
  fr: S(`Gardez les poignets droits et les épaules souples.
    Le train arrive à huit heures et quart.
    Elle a écrit trois lettres avant le petit déjeuner.
    Nous avons planté des haricots derrière la maison.
    Savez-vous à quelle heure ouvre le marché ?
    Mon frère joue au football tous les samedis.
    Il faut lire la question avant de répondre.
    La vieille horloge du salon s'est encore arrêtée.
    Le pain frais sent meilleur qu'un parfum.
    Envoyez-moi la liste avant vendredi.
    Il a compté l'argent deux fois.
    On apprend mieux en allant lentement.`),
  de: S(`Halte die Hände ruhig und die Schultern locker.
    Der Zug kommt um acht Uhr und fährt gleich weiter.
    Sie schrieb vor dem Frühstück drei Briefe.
    Hinter dem Haus wachsen Bohnen, Mais und Kürbisse.
    Weißt du, wann der Markt öffnet?
    Mein Bruder spielt jeden Samstag Fußball.
    Lies die Frage genau, bevor du antwortest.
    Die alte Uhr im Flur ist wieder stehen geblieben.
    Frisches Brot riecht besser als jedes Parfüm.
    Bitte schick mir die Liste bis Freitag.
    Er zählte das Geld zweimal.
    Wer langsam übt, schreibt später schnell.`),
  es: S(`Mantén las muñecas rectas y los hombros sueltos.
    El tren llega a las ocho y sale enseguida.
    Ella escribió tres cartas antes del desayuno.
    Detrás de la casa plantamos maíz y calabazas.
    ¿Sabes a qué hora abre el mercado?
    Mi hermano juega al fútbol todos los sábados.
    Lee bien la pregunta antes de responder.
    El viejo reloj de la sala se ha parado otra vez.
    El pan fresco huele mejor que cualquier perfume.
    Envíame la lista antes del viernes, por favor.
    Contó el dinero dos veces y cerró el cajón.
    Quien practica despacio, luego escribe deprisa.`),
  pt: S(`Mantenha os pulsos direitos e os ombros soltos.
    O trem chega às oito e sai logo depois.
    Ela escreveu três cartas antes do café da manhã.
    Atrás da casa plantamos milho e feijão.
    Você sabe a que horas abre o mercado?
    Meu irmão joga futebol todos os sábados.
    Leia bem a pergunta antes de responder.
    O velho relógio da sala parou outra vez.
    O pão fresco cheira melhor do que qualquer perfume.
    Mande a lista até sexta-feira, por favor.
    Ele contou o dinheiro duas vezes.
    Quem pratica devagar escreve depressa mais tarde.`),
  it: S(`Tieni i polsi dritti e le spalle sciolte.
    Il treno arriva alle otto e riparte subito.
    Ha scritto tre lettere prima di colazione.
    Dietro la casa abbiamo piantato mais e fagioli.
    Sai a che ora apre il mercato?
    Mio fratello gioca a calcio ogni sabato.
    Leggi bene la domanda prima di rispondere.
    Il vecchio orologio della sala si è fermato ancora.
    Il pane fresco profuma di buono.
    Mandami la lista entro venerdì, per favore.
    Ha contato i soldi due volte.
    Chi va piano, va sano e va lontano.`),
  sw: S(`Weka mikono sawa na mabega yako yatulie.
    Basi linafika saa mbili asubuhi.
    Aliandika barua tatu kabla ya chakula.
    Tumepanda mahindi na maharage nyuma ya nyumba.
    Je, unajua soko linafunguliwa saa ngapi?
    Kaka yangu anacheza mpira kila Jumamosi.
    Soma swali vizuri kabla ya kujibu.
    Tafadhali nitumie orodha kabla ya Ijumaa.
    Alihesabu pesa mara mbili.
    Watoto wanajifunza kusoma na kuandika.
    Mvua ilinyesha usiku kucha.
    Haraka haraka haina baraka.`),
};
/** Longer texts, in English. */
export const TEXTS = [
  { id: 'hands', name: 'Sit well, type well', text: 'Sit with both feet on the floor and the screen about an arm away. Your elbows hang beside your body and your wrists do not rest on the table while you type.\nLet your fingers rest on the middle row. On most keyboards two keys have a small bump, so you can find them without looking. From there every finger has a few keys of its own, and it comes back home after each one.\nLook at the text, not at your hands. This feels slow at first. After a week or two it will feel strange to look down at all.' },
  { id: 'market', name: 'Saturday at the market', text: 'By six in the morning the first lorries have arrived, loaded with yams, onions and green oranges. Women in bright cloth lay out tomatoes in neat red towers and call to everyone who passes.\n"How much for the big one?" a man asks. The answer makes him laugh and shake his head, and so the talking begins. Five minutes later both are smiling, the yam is in his bag, and each believes they have won.\nAt noon the sun is high and the best goods are gone. The sellers count their money, share a cold drink and tell the stories of the day.' },
  { id: 'letter', name: 'A letter to a customer', text: 'Dear Mrs Bello,\nThank you for your order of 14 March. We are pleased to tell you that all 25 chairs are ready and will be delivered on Thursday, 21 March, between 9:00 and 12:00.\nPlease make sure that somebody is there to sign for them. The rest of the payment is due within 30 days of delivery. You will find the invoice in the same envelope.\nIf the date does not suit you, please call us before Tuesday.\nYours sincerely,\nGrace Okafor\nSales Office' },
  { id: 'rain', name: 'Where rain comes from', text: 'The sun warms the sea, and a little of the water rises into the air as vapour that nobody can see. High above the ground the air is cold. There the vapour turns back into tiny drops, and millions of them together make a cloud.\nInside the cloud the drops bump into each other and grow. When they are too heavy for the air to hold, they fall. Some of the rain runs into rivers and back to the sea. Some sinks into the soil, feeds the plants and fills the wells.\nThe water in your glass has made this journey many, many times.' },
  { id: 'numbers', name: 'Notes from a stock room', text: 'Room 3, shelf B: 48 boxes of pens (blue), 12 boxes of pens (black), 150 notebooks, 7 staplers.\nRoom 4, shelf A: 36 reams of paper at 4,250 each; 2 printers, 1 broken.\nChecked on 05/11 at 16:45. Missing: 9 notebooks and 1 stapler!\nNext count: 02/12, 8:30. Ask for Mr Danjuma, extension 217.' },
  { id: 'code', name: 'A little program', text: 'function average(list) {\n  let sum = 0;\n  for (const n of list) sum += n;\n  return list.length > 0 ? sum / list.length : 0;\n}\nconst marks = [72, 85, 64, 90];\nconsole.log("Average: " + average(marks));' },
];
