export const questions = [
  {
    "id": "etela-kymenlaakso-1",
    "project": "etela-kymenlaakso",
    "question": "Tulisiko valtion tukea pienreaktoriteknologian tutkimusta ja testausta Lappeenrannassa?",
    "action": "LUT:n ja VTT:n pienreaktoriturvallisuuden tutkimus, testaus ja osaajien koulutus. Kokeilussa ei rakennettaisi reaktoria.",
    "cost": "Ei omaa kustannusriviä. Energia- ja datakeskusteknologian esiselvitykset kuuluvat hankkeen 3 milj. €:n yrityskokeiluohjelmaan."
  },
  {
    "id": "etela-kymenlaakso-2",
    "project": "etela-kymenlaakso",
    "question": "Tulisiko valtion tukea datakeskusten jäähdytys- ja lämmöntalteenottolaitteiden valmistusta ja vientiä Kaakkois-Suomessa?",
    "action": "Modulaaristen jäähdytys- ja lämmöntalteenottolaitteiden prototyypit ja asiakaskokeilut esimerkiksi Haminan datakeskuksen kanssa.",
    "cost": "Sama 3 milj. €:n yrityskokeiluohjelma. Mahdollinen tehdasinvestointi arvioitaisiin erikseen."
  },
  {
    "id": "etela-kymenlaakso-3",
    "project": "etela-kymenlaakso",
    "question": "Tulisiko alueelle muuttaville ja siellä asuville nuorille aikuisille myöntää kotiseutuvähennys?",
    "action": "Enintään 100 € kuukaudessa kolmen vuoden ajan noin 500:lle seudulla asuvalle tai sinne muuttavalle nuorelle aikuiselle. Tuki riippuisi tuloista.",
    "cost": "1,8 milj. € (2028–2030)."
  },
  {
    "id": "etela-savo-1",
    "project": "etela-savo",
    "question": "Tulisiko valtion investoida Mäntyharjun ja Kymijoen kanavapariin?",
    "action": "Vesitie Saimaalta Konniveden kautta Suomenlahdelle: Mäntyharjun ja Kymijoen kanavat. Kokeilussa kanavia ei rakennettaisi, vaan selvitettäisiin, riittäisikö rahtia.",
    "cost": "Mäntyharju 453–537 milj. € (arvio 2025). Kymijoki noin 1 050 milj. € vuoden 2000 arviona, jota ei ole päivitetty. Kokeilun logistiikkaselvitys 0,7 milj. €."
  },
  {
    "id": "etela-savo-2",
    "project": "etela-savo",
    "question": "Tulisiko valtion tukea entisten tehdasalueiden, kuten Savonlinnan, Puhoksen ja Voikkaan, ottamista puurakentamisen tuotantoon?",
    "action": "Puuelementtien ja tilamoduulien tuotantokokeilu olemassa olevassa teollisuustilassa sekä tyhjien tehdas- ja asuinrakennusten kartoitus.",
    "cost": "2,7 milj. € tuotantokokeiluun ja 0,8 milj. € kartoitukseen."
  },
  {
    "id": "etela-savo-3",
    "project": "etela-savo",
    "question": "Tulisiko valtion rahoittaa Etelä-Savoon monisukupolvisia, esteettömiä yhteisökortteleita?",
    "action": "Yksi esimerkkikortteli, jossa on esteettömiä vuokra-asuntoja nuorille, perheille ja ikäihmisille sekä yhteisiä tiloja. Ensisijaisesti vanha rakennus muutettaisiin asunnoiksi.",
    "cost": "3,0 milj. €."
  },
  {
    "id": "oulu-kemi-1",
    "project": "oulu-kemi",
    "question": "Tulisiko valtion tukea Kemin Veitsiluodon tehdasalueen ottamista uuteen teolliseen käyttöön?",
    "action": "Selvitettäisiin Veitsiluodon entisen paperitehtaan kunto ja soveltuvuus laitevalmistukseen sekä asiakkaiden todellinen tarve.",
    "cost": "1,0 milj. € selvitykseen. Mahdollinen tehdasinvestointi arvioitaisiin erikseen."
  },
  {
    "id": "oulu-kemi-2",
    "project": "oulu-kemi",
    "question": "Tulisiko valtion tukea vedenpuhdistus- ja kierrätysteknologian vientiä kehitysyhteistyön rahoituksella?",
    "action": "Vedenpuhdistus-, mittaus- ja kierrätyslaitteiden prototyypit testattaisiin oikealla asiakkaalla. Kehitysyhteistyön rahoitusmallit selvitettäisiin.",
    "cost": "3,5 milj. € laitekokeiluihin ja 0,7 milj. € rahoitusselvitykseen. Kohdemaiden hankkeet rahoitettaisiin erikseen."
  },
  {
    "id": "oulu-kemi-3",
    "project": "oulu-kemi",
    "question": "Tulisiko valtion tukea pohjoissuomalaisia pk-yrityksiä suuryritysten toimittajiksi?",
    "action": "Suuryritykset julkaisisivat avoimia kehityshaasteita, joihin pohjoissuomalaiset pk-yritykset voisivat tarjota ratkaisuja. Paikallisuutta ei vaadittaisi.",
    "cost": "1,8 milj. €."
  }
];
export const validQuestion = id => questions.some(q=>q.id===id);
