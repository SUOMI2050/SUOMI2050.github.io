# Osallistu SUOMI 2050:n valmisteluun

Julkiset julkaisut ja konseptit ovat kaikkien luettavissa. Kirjaudu [valmistelutyötilaan](https://suomi2050.fi/tyotila/) sähköpostiosoitteellasi. GitHub-tunnusta tai ohjelmointitaitoja ei tarvita.

1. Tutustu [kärkihankkeisiin](https://suomi2050.fi/karkihankkeet/) ja niiden konseptien sisällyksiin.
2. Kirjautuneena voit keskustella, äänestää ja ilmaista kiinnostuksesi kehitystyöhön.
3. Vaikuttaja voi ehdottaa muutoksia ja toimittaa aineistoja. Asiantuntija arvioi ehdotuksen; ylläpito viimeistelee hyväksytyn sisällön ja julkaisee tarkistetun version.
4. Päätöksenteko ja riippumaton arviointi kuvataan [perustamiskirjan 0.6](perustamiskirja.md) kohdissa 7–8. Sisäinen arviointi ei ole virallinen toteutus- tai rahoituspäätös.

Äänestys ja tulokset kuuluvat Neon-työtilaan. Vanhoihin GitHub-äänestyksiin ei enää vastata. GitHubia käytetään tekniseen ylläpitoon ja julkaisuhistoriaan.

Älä julkaise henkilötietoja tai luottamuksellista aineistoa julkisessa repossa. Lue [keskustelun periaatteet](CODE_OF_CONDUCT.md) ja [lisenssit](README.md#lisenssit).

## Työpakettien muokkaus
Muokkaa ensisijaisesti [työpakettien JSON-aineistoa](valmistelu/data/tyopaketit.json) ja aja `node scripts/generate-workspace.mjs`, jolloin valmistelupöytä, kaikki neljä näkymää ja Markdown-dokumenttien HTML-sivut päivittyvät. Tarkista `python3 scripts/check-workspace.py`. Varsinaiset sisältöehdotukset tehdään valmistelutyötilassa; GitHub Issues on teknisen ylläpidon kanava.
