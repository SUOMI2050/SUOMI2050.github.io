# Osallistu SUOMI 2050:n valmisteluun

Ohjelmointitaitoja ei tarvita. GitHub-tilillä voi avata ehdotuksen tai kommentoida julkista ehdotusta. Avoin osallistuminen ei merkitse jäsenyyttä, päätösvaltaa tai sitoutumista investointiin.

1. Tutustu [valmistelupöytään](https://suomi2050.github.io/valmistelu/).
2. Valitse [ehdotuslomake](https://github.com/SUOMI2050/SUOMI2050.github.io/issues/new/choose) tai etsi [keskeneräinen ehdotus](https://github.com/SUOMI2050/SUOMI2050.github.io/issues).
3. Kuvaile ongelma, ehdotettu ratkaisu tai lähde, mahdollinen vaikutus ja epävarmuus.
4. Ehdotuksia käsitellään avoimesti. Valmisteluryhmän kokoonpano ja hyväksymisvastuut ovat vielä sovittavana.
5. Kun muutos on perusteltu, se voidaan kirjata valmisteluaineistoon. Perustelut ja eriävät näkemykset dokumentoidaan. Mahdollinen toteutus vaatii erilliset päätökset.

Julkinen GitHub ei sovellu luottamukselliselle aineistolle, henkilötiedoille tai yksityisille yhteystiedoille. Älä julkaise niitä. Lue [keskustelun periaatteet](CODE_OF_CONDUCT.md) ja [lisenssit](README.md#lisenssit). Tekstit CC BY 4.0, koodi MIT, ulkopuoliseen aineistoon sen omat käyttöehdot.

GitHub Discussions on tavoiteltu lisäkanava. Siihen asti osallistuminen tapahtuu Issues-toiminnon kautta. Ilman GitHub-tunnusta voi lukea aineistoa; vaihtoehtoinen palautekanava on vasta suunnitteilla.

## Työpakettien muokkaus
Muokkaa ensisijaisesti [työpakettien JSON-aineistoa](valmistelu/data/tyopaketit.json) ja aja `node scripts/generate-workspace.mjs`, jolloin valmistelupöytä ja kaikki neljä näkymää päivittyvät. Tarkista `python3 scripts/check-workspace.py`. Muutos voidaan ehdottaa myös Issues-lomakkeella ilman koodia.
