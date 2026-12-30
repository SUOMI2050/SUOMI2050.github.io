# SUOMI 2050

**Avoin kansalais-, tutkimus- ja uudistumisprojekti. Rakennetaan tulevaisuutta yhdessä.**

Tämä repositorio sisältää projektin julkisen etusivun: [suomi2050.github.io](https://suomi2050.github.io/).

SUOMI 2050 kokoaa kansalaisia, tutkijoita, yrittäjiä, järjestöjä ja julkisia toimijoita kehittämään ratkaisuja, jotka vahvistavat Suomen taloudellista, sosiaalista ja ekologista kestävyyttä. Taustalla on tutkimuskokonaisuus [Suomen rakennemuutokset 1850–2050](https://harrikayhko.fi/). [Kärkihankkeiden valmisteluaineisto](https://suomi2050.fi/karkihankkeet/) sisältää TTT:n lähtöaineiston, kartat, laskurit ja tavoitteet. Alkuperäinen aineisto ja lukijaäänestys säilyvät [TTT:ssä](https://harrikayhko.fi/karkihankkeet/).

## Valmistelualusta 0.2

- [Kärkihankkeiden aineisto](https://suomi2050.fi/karkihankkeet/) – ylläpito tässä repossa
- [Valmistelupöytä](https://suomi2050.github.io/valmistelu/)
- [Perustamiskirjan luonnos 0.4](perustamiskirja.md) – myös [verkkosivuna](https://suomi2050.github.io/valmistelu/perustamiskirja.html)
- [Kehityspolku](ROADMAP.md)
- [Tutkimusohjelma](tutkimus/README.md)
- [Osaamisverkosto](osallistujat/README.md)
- [Osallistumisohje](CONTRIBUTING.md) ja [keskustelun periaatteet](CODE_OF_CONDUCT.md)
- [Valmisteluloki](paatosloki/README.md)

Äänestys säilyy TTT:ssä yhtenä kanavana, jotta äänet eivät jakaudu verkkotunnusten välillä. Kärkihankkeista voi äänestää ja keskustella ilman tunnusta: [harrikayhko.fi/karkihankkeet](https://harrikayhko.fi/karkihankkeet/#aanesta).

Sivuston työpakettinäkymät sekä perustamiskirjan, kehityspolun ja keskustelun periaatteiden HTML-sivut generoidaan Markdown- ja JSON-lähteistä komennolla `node scripts/generate-workspace.mjs`. Tarkistukset: `python3 scripts/check-workspace.py` ja `node scripts/check-calculators.cjs`.

## Lisenssit

| Sisältö | Lisenssi | Tiedosto |
|---|---|---|
| Tekstit, kuvat, aineistot ja dokumentaatio | [Creative Commons Nimeä 4.0 Kansainvälinen (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/deed.fi) | [`LICENSE-CONTENT`](LICENSE-CONTENT) |
| Ohjelmakoodi (HTML, CSS, JavaScript ja skriptit) | [MIT](https://opensource.org/license/mit) | [`LICENSE`](LICENSE) |

Jos tiedostossa tai sen yhteydessä mainitaan toinen lisenssi, sitä noudatetaan.

**Mitä saat tehdä:** Voit kopioida, jakaa, muokata ja käyttää sisältöä myös kaupallisesti.

**Mitä sinun pitää tehdä:** Mainitse lähde, esimerkiksi näin:

> Lähde: SUOMI 2050 -projekti, https://suomi2050.github.io/ (CC BY 4.0)

Kerro myös, jos olet muokannut sisältöä.

**Kolmansien osapuolten aineistot:** Ulkopuolisista lähteistä peräisin olevat aineistot, kuten tilastot, kartat ja lainaukset, kuuluvat alkuperäisen julkaisijan käyttöehtojen piiriin. Lähde mainitaan aineiston yhteydessä. Nämä aineistot eivät kuulu edellä mainittujen lisenssien piiriin, ellei toisin mainita.

**Kontribuutiot:** Kun lähetät tähän repositorioon tekstiä, aineistoa tai koodia, hyväksyt, että kontribuutiosi julkaistaan samalla lisenssillä kuin vastaava sisältö (tekstit CC BY 4.0, koodi MIT). Vakuutat samalla, että sinulla on oikeus luovuttaa se.

**Nimi ja tunnus:** Lisenssit eivät anna oikeutta esiintyä SUOMI 2050 -projektin nimissä tai antaa ymmärtää, että projekti tukee muokattua versiota.
