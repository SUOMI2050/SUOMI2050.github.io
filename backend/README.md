# SUOMI 2050 – valmistelutyötila

## Käyttöoikeustasot

- `member` – Kirjautunut. Jokainen vahvistetulla sähköpostilla kirjautunut. Äänestää ja keskustelee kärkihankekysymyksistä ilman hyväksyntää.
- `influencer` – Vaikuttaja. Ylläpitäjä avaa hakemuksesta tai kutsusta. Lukee ja lisää valmisteluluonnoksia ja PDF-aineistoja, kommentoi ja äänestää luonnoksista.
- `expert` – Asiantuntija tai päättäjä. Ylläpitäjä kutsuu ennakkoon sähköpostiosoitteella (`suomi2050_private.invitations`); ensimmäinen kirjautuminen kutsutulla osoitteella antaa tason suoraan. Samat oikeudet kuin vaikuttajalla, ja kommenteissa näkyy rooli.
- `admin` – Ylläpitäjä (`SUOMI2050_ADMIN_EMAIL`). Käyttöoikeudet, kutsut ja luonnosten hyväksyntä.
- `revoked` – Suljettu. Kutsu ei avaa suljettua tiliä.

Migraatio `004-roles-and-invitations.sql` muuntaa vanhat arvot: `pending` → `member`, `participant` → `influencer`.

Erillinen Vercel-sovellus. Nykyinen GitHub Pages -julkaisu ja sen Neon Auth -kirjautuminen eivät muutu käyttöönoton valmistelussa. Työtilan julkinen HTML ei sisällä yksityisiä aineistoja: jokainen aineistopyyntö tarkistaa palvelimella istunnon ja hyväksytyn roolin. Uusi käyttäjä on oletusarvoisesti kirjautunut perustason käyttäjä (`member`), joka voi äänestää ja keskustella; luonnokset ja aineistot vaativat vaikuttajan tai kutsutun asiantuntijan tason.

## Tekstimuutosten ehdotustila (WYSIWYG)

Julkisten sivujen (`index.html`, `karkihankkeet/**`) kappaleilla, otsikoilla ja listan kohdilla on pysyvä `data-edit`-tunniste. Kirjautunut vaikuttaja tai asiantuntija näkee sivun vasemman reunan työkalupalkissa painikkeen **✎ Ehdota tekstimuutosta**. Hän valitsee kohdan, kirjoittaa muutoksen paikalleen (lihavointi, kursiivi, linkki), perustelee sen ja lähettää asiantuntijalle. Julkaistu sivu ei muutu.

- Lukitut: taulukot, kuviot, SVG-kaaviot, kartat, lomakkeet, navigaatio, lähdeluettelot (`.sources`, `.source`, `.map-source`), elementit joilla on `id` tai joihin sivun skripti viittaa, pelkät painikerivit sekä kaikki `data-lock`-merkityt. Lukujen muuttaminen estetään palvelimella (HTTP 422); lukumuutokset tehdään vapaamuotoisella ehdotuksella lähteineen.
- Lähtöteksti luetaan aina julkaistusta lähteestä GitHubista, ei selaimelta. Tallennettava teksti suodatetaan (vain `strong`, `em`, `br` ja tarkistetut linkit).
- Asiantuntija näkee työtilassa sanatason eron (poistot punaisella, lisäykset vihreällä) ja muotoillun ennen–jälkeen-näkymän. Omaa ehdotusta ei voi hyväksyä.
- Ylläpito näkee työtilan yläosassa kaikki hyväksytyt ehdotukset valintalistana ja valitsee toteutettavat. Valitsematta jätetyt jäävät odottamaan ilman aikarajaa. Valituille on kaksi reittiä:
  - **Yksi GitHub-muutospyyntö valituista** (vain sivujen tekstimuutokset, haara `muutoserä/<tunniste>` tai yksittäiselle `muutosehdotus/<tunniste>`). Saman sivun muutokset tehdään yhteen committiin. Jos jonkin valitun kappaleen lähdeteksti on muuttunut, muutospyyntöä ei luoda ja ylläpito näkee asian. Valmiiksi merkitseminen edellyttää, että muutospyyntö on yhdistetty.
  - **Tekoälyn toteutettavaksi**: valituista muodostetaan yksi yhteinen tehtävä, jossa tekoälyä ohjeistetaan integroimaan muutokset, sovittamaan päällekkäiset yhteen, korjaamaan puutteet (termit, viittaukset, toistuvat näkymät, kieli) ja raportoimaan ehdotus kerrallaan. Tehtävä kopioidaan leikepöydälle. Toteutuksen jälkeen ylläpito merkitsee valitut valmiiksi kerralla. Tämä reitti toimii myös vapaamuotoisille ehdotuksille.
- Uudet tekstit merkitään komennolla `node scripts/tag-editable.mjs`; `npm run build` tarkistaa, ettei tunnisteettomia tai virheellisiä lohkoja ole. Muokkausmoduuli paketoidaan: `npx esbuild kirjaudu/muokkaus-src.mjs --bundle --platform=browser --format=esm --minify --outfile=kirjaudu/muokkaus.js` (ja `auth.js` kuten `kirjaudu/README.md` kertoo).

**GitHub-muutospyyntöjen käyttöönotto (valinnainen).** Luo GitHubissa fine-grained personal access token, jonka kohteena on vain `SUOMI2050/SUOMI2050.github.io` ja oikeudet *Contents: Read and write* ja *Pull requests: Read and write*. Tallenna se repon Actions-salaisuudeksi nimellä `SUOMI2050_GITHUB_TOKEN` (Settings → Secrets and variables → Actions). Seuraava tuotantojulkaisu välittää sen `tyotila`-funktiolle. Ilman salaisuutta kaikki muu toimii, ja ylläpito viimeistelee hyväksytyt muutokset tekoälytehtävänä kuten ennenkin.

## Käyttöönotto

1. Tee Neonin testihaara ja aja migraatiot `migrations/001-workspace.sql` ja `migrations/002-collaboration.sql` ensin siinä. Kun testit on tehty, aja samat tiedostot production-haarassa. Taulut ovat erillisessä `suomi2050_private`-skeemassa; `neon_auth`-tauluja ei muokata.
2. Luo rajattu sovellusrooli SQL:llä (ei superuser, roolien luontioikeutta tai tietokannan omistajuutta). Aseta vahva erillinen salasana suoraan Neonissa. Älä käytä omistajan yhteysmerkkijonoa sovelluksen ajonaikaisissa asetuksissa.
   ```sql
   CREATE ROLE suomi2050_runtime LOGIN;
   GRANT CONNECT ON DATABASE neondb TO suomi2050_runtime;
   GRANT USAGE ON SCHEMA suomi2050_private TO suomi2050_runtime;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA suomi2050_private TO suomi2050_runtime;
   ```
   Aseta roolille salasana salaisena, ja kopioi rajatun roolin TLS-yhteysmerkkijono. Testi- ja tuotantohaaralle omat tunnukset. Varmista, ettei tämän roolin kautta saa lukea muita sovelluksen aineistoja.
3. Vercel: New Project → Import `SUOMI2050/SUOMI2050.github.io`, Root Directory `backend`, Framework Preset Other. Rakennus ja API-uudelleenreititys ovat `vercel.json`-tiedostossa. Alue London (`lhr1`). Käytä erillistä tuotantoprojektia ja suojattuja testiasetuksia.
4. Vercel Settings → Environment Variables: syötä alla olevat arvot. Salaisuudet vain salaisuusasetuksiin, ei GitHubiin, selaimen JS:ään tai keskusteluun.

| Muuttuja | Arvo |
| --- | --- |
| APP_ORIGIN | Sovelluksen lopullinen HTTPS-alkuperä, ei loppukauttaviivaa |
| NEON_AUTH_BASE_URL | Käytössä olevan haaran Auth URL Neon-konsolista |
| NEON_AUTH_ENDPOINT_ID | Saman haaran Auth-endpointin tunniste |
| NEON_AUTH_COOKIE_SECRET | Satunnainen vähintään 32-merkkinen salaisuus |
| DATABASE_URL | Rajatun sovellusroolin TLS-yhteysmerkkijono |
| SUOMI2050_ADMIN_EMAIL | Ensimmäisen ylläpitäjän vahvistettu sähköposti |
| SMTP_HOST | Zonerin tilikohtainen lähtevän postin palvelin |
| SMTP_PORT | 465 (TLS) tai 587 (STARTTLS) palvelun ohjeen mukaan |
| SMTP_USER | info@suomi2050.fi |
| SMTP_PASSWORD | Zoner-postilaatikon salasana |
| SMTP_FROM | info@suomi2050.fi |

5. Lisää lopullinen alkuperä Neon Authin sallittuihin verkkotunnuksiin. Julkaise sovellus ja tarkista `/api/health`. Jos käytetään omaa aliverkkotunnusta, lisää se Vercelin Domains-asetuksiin ja vain Vercelin ilmoittama DNS-tietue Zonerissa; älä muuta julkisen sivuston A- tai www-tietueita. Aseta APP_ORIGIN vastaamaan tätä osoitetta.
6. Kirjaudu ja testaa työtilan käyttöoikeudet kahdella tilillä. Ylläpitäjä: lähetä työtilasta sähköpostin testiviesti, tarkista saapuminen sekä lähettäjä, SPF/DKIM/DMARC. Varmista Zonerilta automaattisten tunnistusviestien sallittu määrä ja lähetys.
7. Vasta onnistuneen SMTP- ja testihaaran OTP-testin jälkeen vaihda Neonin Settings → Better Auth → Webhooks: HTTPS-osoite `<APP_ORIGIN>/api/webhooks/neon-auth`, tapahtuma vain `send.otp`, timeout enintään 10 sekuntia. Tämä korvaa Neonin oman OTP-lähetyksen. Testaa uusi kirjautumiskoodi, väärä koodi, kirjautuminen, uloskirjautuminen ja uudelleen kirjautuminen sekä vanha julkinen sivu. Jos jokin epäonnistuu, kytke webhook pois: Neon palauttaa oletuslähetyksen.
8. Lisää julkiselle sivulle työtilan linkki vasta, kun hyväksyntä-, sähköposti- ja tietoturvatestit ovat onnistuneet. Älä sijoita yksityistä aineistoa julkiseen GitHub-repoon.

## Paikallinen tarkistus

`npm ci`, `npm run build`, `npm test`. Testit käyttävät paikallista PGlite-Postgresia ja testiallekirjoitusta; ne eivät lähetä oikeaa sähköpostia eivätkä koske Neonin tuotantoon. Vercelissä ja Neonissa tapahtuva varsinainen päästä päähän -testi tehdään erikseen.

## Frankfurtin Neon Functions (uusi ensisijainen käyttöönotto)

Vercel-ohje edellä koskee aiempaa vaihtoehtoa. Frankfurtissa käytetään kahta Neon Functionia, määriteltynä repon juuressa olevassa `neon.ts`:ssa:

- `tyotila`: JWT:n ja vahvistetun käyttäjän tarkistus, roolit, luonnokset, kommentit, luonnoskohtaiset äänet, hyväksyntä, PDF-aineistot, jäsenyyteen sidottu Realtime-kysely. Hyväksyminen merkitsee luonnoksen hyväksytyksi, mutta ei automaattisesti julkaise yksityistä aineistoa GitHubiin.
- `kirjautumisposti`: Neonin Ed25519-allekirjoitetun `send.otp`-tapahtuman vastaanotto, idempotentti toimitus ja ylläpitäjälle omaan osoitteeseen lähetettävä testiviesti. Koodia ei tallenneta eikä lokiteta. Oletusarvoisesti varsinaista OTP-lähetystä ei aktivoida.

Käyttöönotto: Neon CLI:n täytyy olla kirjautunut oikeaan projektiin. Asenna riippuvuudet `npm ci` ja `npm ci --prefix backend`. Varmista `neon.ts`:n palvelut ja `neon config plan`; luo testihaara, aja siellä migraatiot järjestyksessä `001-workspace.sql`, `002-collaboration.sql`, `003-project-polls.sql`, `004-roles-and-invitations.sql` unpooled-yhteydellä. Tarkista SQL-skeema ja käyttöoikeudet. Käytä erillistä ajonaikaista roolia jos hostingin tunnusmalli sallii sen. Älä kytke suojattua työtilaa julkiseen käyttöön, ennen kuin kahdella oikealla käyttäjällä on todennettu pääsy ja estot.

Aseta paikalliseen gitignored `.env.local`-tiedostoon ylläpitäjän vahvistettu osoite (`SUOMI2050_ADMIN_EMAIL`), sekä SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM. Pidä `MAIL_DELIVERY_ENABLED=false`. Salasanat vain salaisuusasetuksiin. Zonerin oikea SMTP-host tarkistetaan postitilin asetuksista. Suorita `neon deploy --env .env.local`; kirjaa kutsuosoitteet ilman salaisuuksia. Jos Realtime-muuttujat eivät vielä olleet käytettävissä ensimmäisessä deployssa, tee `neon env pull` ja uusi deploy. Työtilan Realtime-rajapinta palauttaa lyhytikäisen jäsenyyteen sidotun kyselyn, ei salaisuutta.

UI:n lähdetiedosto on `backend/neon-ui/`. Rakenna `npm run build`, kopioi HTML, CSS, JS ja `config.example.json` nimellä `config.json` erilliseen GitHub Pages -työtilan kansioon vasta kun kutsuosoitteet on todennettu. Config sisältää vain julkisen Auth-osoitteen ja kummankin Functionin HTTPS-pohjaosoitteen. Julkista sisältöä ei siirretä työtilan hakemistoon eikä salaisia materiaaleja GitHubiin.

Testaa ensin työtilan API, PDF:t ja live-tilaus kahdella käyttäjätilillä. Tämän jälkeen lähetä työtilasta ylläpitäjän testiviesti ja varmista saapuminen. Vasta onnistuneen testin jälkeen aseta MAIL_DELIVERY_ENABLED=true, deploy ja aktivoi Better Authin webhook vain `send.otp`-tapahtumaan osoitteessa kirjautumispostin kutsuosoite + `/api/webhooks/neon-auth`. Testaa testiharaan ensin. Tuotannon virhetilanteessa poista webhook käytöstä välittömästi; Neon palauttaa oletusviestin. Nykyistä julkista kirjautumista ei tarvitse muuttaa.

### Rahoituslähteet (V03, V04, TY-02)
Migration 006 seeds the shared private register. Repeated deployment preserves updates.
The authenticated GET /api/funding-sources uses existing membership / preview permissions;
no public endpoint. The workspace filters by project and financing/ownership and displays
the European/Helsinki calendar-day countdown. Dates without a verified specific deadline
are null. Source amounts are indicative, not allocated funding. Additional entries and
corrections can be proposed via the workspace's existing interest/proposal form.
