# SUOMI 2050 – sähköpostikirjautuminen

Julkinen GitHub Pages -näkymä käyttää Neon Authin JavaScript SDK:ta. Auth URL on julkinen, eikä selaimessa käytetä PostgreSQL-yhteysosoitetta tai salaisia tunnuksia.

Näkymä tarjoaa sähköpostikoodin lähettämisen, koodin vahvistamisen, istunnon tarkistamisen ja uloskirjautumisen. Luotetut origin-osoitteet määritetään Neon Authissa. Selainten kolmannen osapuolen evästerajoitukset voivat vaikuttaa istunnon säilymiseen; pysyvän kirjautumisen ja suojattujen aineistojen tarjoaminen edellyttävät erillistä palvelinratkaisua. Rekisteröityminen ei anna oikeutta julkaisemattomiin aineistoihin. Tämä näkymä ei tarjoile niitä.

Päivitä `auth-src.mjs` ja paketoi selainmoduuli lukituilla versioilla (`@neon/auth@0.10.0`, `esbuild@0.28.2`):

```sh
npm install --no-save @neon/auth@0.10.0 esbuild@0.28.2
npx esbuild kirjaudu/auth-src.mjs --bundle --platform=browser --format=esm --minify --outfile=kirjaudu/auth.js
```
