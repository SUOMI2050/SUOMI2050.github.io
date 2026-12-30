# SUOMI 2050 – valmistelutyötila

Erillinen Vercel-sovellus. Nykyinen GitHub Pages -julkaisu ja sen Neon Auth -kirjautuminen eivät muutu käyttöönoton valmistelussa. Työtilan julkinen HTML ei sisällä yksityisiä aineistoja: jokainen aineistopyyntö tarkistaa palvelimella istunnon ja hyväksytyn roolin. Uusi käyttäjä on oletusarvoisesti odottava.

## Käyttöönotto

1. Tee Neonin testihaara ja aja `migrations/001-workspace.sql` ensin siinä. Kun testit on tehty, aja sama tiedosto production-haarassa. Taulut ovat erillisessä `suomi2050_private`-skeemassa; `neon_auth`-tauluja ei muokata.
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
