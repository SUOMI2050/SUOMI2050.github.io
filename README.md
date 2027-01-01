# SUOMI 2050

**Avoin kansalais-, tutkimus- ja uudistumisprojekti. Rakennetaan tulevaisuutta yhdessä.**

Tämä repositorio sisältää projektin julkisen sivuston: **[suomi2050.fi](https://suomi2050.fi/)**.

### Aloita tästä

1. **[Tutustu alueisiin](https://suomi2050.fi/karkihankkeet/alueet/)** – Kaakkois-, Järvi- ja Pohjois-Suomen maantiede, historia, väestö ja tuotanto.
2. **[Lue kärkihankkeet](https://suomi2050.fi/karkihankkeet/)** – tavoitteet, kartat, laskurit ja näytön tasot.
3. **[Kirjaudu valmistelutyötilaan](https://suomi2050.fi/tyotila/)** – sähköpostilla, ilman GitHub-tunnusta.

Kaikki aineisto on luonnosta: toteutus- tai rahoituspäätöksiä ei ole tehty, eikä mainittuja toimijoita ole vahvistettu kumppaneiksi.

SUOMI 2050 kokoaa kansalaisia, tutkijoita, yrittäjiä, järjestöjä ja julkisia toimijoita kehittämään ratkaisuja, jotka vahvistavat Suomen taloudellista, sosiaalista ja ekologista kestävyyttä. Taustalla on tutkimuskokonaisuus [Suomen rakennemuutokset 1850–2050](https://harrikayhko.fi/). [Kärkihankkeiden valmisteluaineisto](https://suomi2050.fi/karkihankkeet/) sisältää TTT:n lähtöaineiston, kartat, laskurit ja tavoitteet. Alkuperäinen ehdotusaineisto on arkistoitu [TTT:n muutoshistoriaan](https://github.com/tilastomuuttujat/TTT/tree/d0d75f1e65850b092b66116716a619b8f88b9160/karkihankkeet/). TTT rajautuu rakennemuutosten tutkimukseen.

## Kärkihankkeiden ensisijaiset konseptit

- [KAAKKO 2050](https://suomi2050.fi/karkihankkeet/kaakkois2050/) – Kaakkois-Suomi, modulaarinen lämmöntalteenotto.
- [JÄRVI 2050](https://suomi2050.fi/karkihankkeet/jarvi2050/) – Järvi-Suomi, puurakenteinen yhteisöasuminen; Etelä-Savo on ehdotettu koealue.
- [POHJOINEN 2050](https://suomi2050.fi/karkihankkeet/pohjois2050/) – Pohjois-Suomi, modulaarinen vedenkäsittely Oulu–Kemi-akselilla.

Kukin konsepti sisältää 12 valmisteluosiota. Vanhemmat osoitteet ovat hankkeen tiivistelmä- tai tausta- ja laskelmasivuja; aluekuvaukset ovat maantieteellistä taustaa. Ks. [sivuhierarkia](karkihankkeet/README.md).

## Valmistelualusta 0.3

- [Kärkihankkeiden aineisto](https://suomi2050.fi/karkihankkeet/) – ylläpito tässä repossa
- [Valmistelupöytä](https://suomi2050.fi/valmistelu/)
- [Perustamiskirjan luonnos 0.6](perustamiskirja.md) – myös [verkkosivuna](https://suomi2050.fi/valmistelu/perustamiskirja.html)
- [Kehityspolku](ROADMAP.md)
- [Tutkimusohjelma](tutkimus/README.md)
- [Osaamisverkosto](osallistujat/README.md)
- [Osallistumisohje](CONTRIBUTING.md) ja [keskustelun periaatteet](CODE_OF_CONDUCT.md)
- [Valmisteluloki](paatosloki/README.md)

Äänestys, keskustelu ja tulokset ovat [Neon-valmistelutyötilassa](https://suomi2050.fi/tyotila/#polls) sähköpostikirjautumisen jälkeen. [Äänestysohje](aanestys/README.md) kuvaa nykyiset säännöt. Vanhoja GitHub-reaktioita tai TTT:n Google Sheets -vastauksia ei lasketa mukaan. GitHub on lähdekoodin ja julkaisuversioiden ylläpitopaikka.

Sivuston työpakettinäkymät sekä perustamiskirjan, kehityspolun ja keskustelun periaatteiden HTML-sivut generoidaan Markdown- ja JSON-lähteistä komennolla `node scripts/generate-workspace.mjs`. Tarkistukset: `python3 scripts/check-workspace.py` ja `node scripts/check-calculators.cjs`.

## Julkaisupaketit

GitHub Pages julkaisee työtilan osoitteessa https://suomi2050.fi/tyotila/. Paketti `tyotila/workspace.js` rakennetaan lähteestä `backend/neon-ui/workspace-src.mjs`: aja `npm run build --prefix backend` ja kopioi `backend/neon-ui/workspace.js` tiedostoksi `tyotila/workspace.js`. Backendin kaksi generoituvaa pakettia jätetään versionhallinnan ulkopuolelle; vanhat käyttämättömät Pages-paketit on poistettu. `npm run build` tarkistaa julkaisupaketin vastaavuuden lähdekoodiin.

## Lisenssit

| Sisältö | Lisenssi | Tiedosto |
|---|---|---|
| Tekstit, kuvat, aineistot ja dokumentaatio | [Creative Commons Nimeä 4.0 Kansainvälinen (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.fi) | [`LICENSE-CONTENT`](LICENSE-CONTENT) |
| Ohjelmakoodi (HTML, CSS, JavaScript ja skriptit) | [MIT](https://opensource.org/license/mit) | [`LICENSE`](LICENSE) |

Jos tiedostossa tai sen yhteydessä mainitaan toinen lisenssi, sitä noudatetaan.

**Mitä saat tehdä:** Voit kopioida, jakaa, muokata ja käyttää sisältöä myös kaupallisesti.

**Mitä sinun pitää tehdä:** Mainitse lähde, esimerkiksi näin:

> Lähde: SUOMI 2050 -projekti, https://suomi2050.fi/ (CC BY 4.0)

Kerro myös, jos olet muokannut sisältöä.

**Kolmansien osapuolten aineistot:** Ulkopuolisista lähteistä peräisin olevat aineistot, kuten tilastot, kartat ja lainaukset, kuuluvat alkuperäisen julkaisijan käyttöehtojen piiriin. Lähde mainitaan aineiston yhteydessä. Nämä aineistot eivät kuulu edellä mainittujen lisenssien piiriin, ellei toisin mainita.

**Kontribuutiot:** Kun lähetät tähän repositorioon tekstiä, aineistoa tai koodia, hyväksyt, että kontribuutiosi julkaistaan samalla lisenssillä kuin vastaava sisältö (tekstit CC BY 4.0, koodi MIT). Vakuutat samalla, että sinulla on oikeus luovuttaa se.

**Nimi ja tunnus:** Lisenssit eivät anna oikeutta esiintyä SUOMI 2050 -projektin nimissä tai antaa ymmärtää, että projekti tukee muokattua versiota.

Äänestysten laskentatestit: `node scripts/check-votes.cjs`.

**Tekstimuutosten ehdotustila:** vaikuttajat ja asiantuntijat voivat ehdottaa tekstimuutoksia suoraan julkisilla sivuilla. Muutos menee asiantuntijan arvioitavaksi ja julkaistaan vasta ylläpidon tarkistamana GitHub-muutospyyntönä. Luvut, kaaviot, kartat ja lähteet on lukittu. Ks. [backend/README.md](backend/README.md#tekstimuutosten-ehdotustila-wysiwyg).
