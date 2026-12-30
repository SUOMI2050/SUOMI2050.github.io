# Osallistu SUOMI 2050:n valmisteluun

Ohjelmointitaitoja ei tarvita. Ilman tunnusta voit lukea aineiston ja [äänestystulokset](https://suomi2050.fi/aanestys/). GitHub-tilillä voit äänestää, keskustella, avata ehdotuksen tai kommentoida julkista ehdotusta. Osallistuminen ei anna päätös- tai edustusoikeutta.

1. Tutustu [valmistelupöytään](https://suomi2050.github.io/valmistelu/).
2. Valitse [ehdotuslomake](https://github.com/SUOMI2050/SUOMI2050.github.io/issues/new/choose) tai etsi [keskeneräinen ehdotus](https://github.com/SUOMI2050/SUOMI2050.github.io/issues).
3. Kuvaile ongelma, ehdotettu ratkaisu tai lähde, mahdollinen vaikutus ja epävarmuus.
4. Ehdotuksia käsitellään avoimesti. Päätöksenteko ja riippumaton arviointi kuvataan [perustamiskirjan](perustamiskirja.md) kohdissa 7–8.
5. Kun muutos on perusteltu, se kirjataan valmisteluaineistoon. Perustelut ja eriävät näkemykset dokumentoidaan.

Julkinen GitHub ei sovellu luottamukselliselle aineistolle, henkilötiedoille tai yksityisille yhteystiedoille. Älä julkaise niitä. Lue [keskustelun periaatteet](CODE_OF_CONDUCT.md) ja [lisenssit](README.md#lisenssit). Tekstit CC BY 4.0, koodi MIT, ulkopuoliseen aineistoon sen omat käyttöehdot.

GitHubissa osallistutaan Issues-toiminnon kautta. Ehdotuslomake ilman GitHub-tunnusta on perustamiskirjan ensimmäisen vuoden tavoite.

## Työpakettien muokkaus
Muokkaa ensisijaisesti [työpakettien JSON-aineistoa](valmistelu/data/tyopaketit.json) ja aja `node scripts/generate-workspace.mjs`, jolloin valmistelupöytä, kaikki neljä näkymää ja Markdown-dokumenttien HTML-sivut päivittyvät. Tarkista `python3 scripts/check-workspace.py`. Muutos voidaan ehdottaa myös Issues-lomakkeella ilman koodia.
