# Tanulótér

Egyszerű, egyszemélyes, magyar nyelvű tanulási felület. A tananyagok helyi JSON-fájlokból vagy beillesztett JSON-ból tölthetők be, a haladás és a válaszok az alkalmazás helyi tárhelyére kerülnek. Használatához nincs szükség internetkapcsolatra vagy fiókra.

## Indítás ablakban Linuxon

Kattints duplán a `Tanuloter.desktop` indítóra. Ha a fájlkezelő rákérdez, engedélyezd az indító futtatását („Allow Launching” vagy „Indítás engedélyezése”). Az ablak bezárásával az alkalmazás leáll.

Az Electron függőségeit az első telepítéskor Node.js 18 vagy újabb segítségével, internetkapcsolattal lehet telepíteni:

```bash
cd /home/bz/Desktop/aktualis/projects/elearning
npm install
```

Az Electron futtatókörnyezet letöltése az első indításkor is történhet, ezért ekkor még szükség lehet internetre; utána a működés offline is lehetséges. Az indító a jelenlegi mappa abszolút útvonalát tartalmazza; ha áthelyezed az alkalmazást, módosítsd a `Tanuloter.desktop` fájl `Exec` és `Icon` útvonalát. Terminálból `npm start` is indítja.

Az ablakos alkalmazás saját tárhelyet használ, amely különbözik a böngészőben korábban elmentett haladástól.

## Indítás böngészőben

Node.js 18 vagy újabb szükséges. Az első indítás előtt telepítsd a függőségeket az alkalmazás mappájában az `npm install` paranccsal; ezt követően a működés offline is lehetséges.

```bash
cd /home/bz/Desktop/aktualis/projects/elearning
node server.js
```

Nyisd meg a böngészőben a szerver által kiírt címet: <http://127.0.0.1:4173>. A szerver `Ctrl+C` segítségével leállítható. Másik port például: `PORT=8080 node server.js`.

Az alkalmazás kizárólag a helyi gépen figyel. A mentés az adott böngészőhöz és címhez (porthoz) kötődik: másik böngészőben vagy porton külön haladás látható. A böngésző webhelyadatainak törlése a válaszokat és eredményeket is törli.

## Tanulás

A részek sorrendben nyílnak meg, de a már bejárt részek bármikor újra megnyithatók. Újraindításkor az utoljára megnyitott tanegység és rész jelenik meg, akkor is, ha egy korábbi részhez léptél vissza. A régebbi mentéseknél, amelyek még nem tartalmazzák ezt az információt, a legutóbb elért rész nyílik meg. A feleletválasztós kérdés válaszát ellenőrizni kell a továbblépéshez; hibás válasz után lehet újrapróbálkozni vagy később visszatérni. Az összegzés a legutóbb ellenőrzött válaszokat számolja. A gyakorlati feladat és az önreflexió szabad szöveges válaszait az alkalmazás menti, de tartalmukat nem értékeli automatikusan.

A gyakorlati feladatnál és az önreflexiónál a másolás gomb az adott rész kérdés–válasz párjait JSON-ként a vágólapra helyezi, a tanegység és a rész címével, valamint a feladat utasításával együtt. Az üres válaszok is szerepelnek benne. A kimásolt tartalmat például beillesztheted egy beszélgetésbe; megosztás előtt ellenőrizd, milyen személyes gondolatokat tartalmaz.

Az összegzésben saját kérdés–válasz párokat is hozzáadhatsz: másold be külön a kérdést és a teljes választ, majd kattints a hozzáadásra. A mentett kérdésekre kattintva lenyílik a válasz, amely Markdown formázással jelenik meg; a beillesztett HTML-kód szöveg marad. A törlés gombbal eltávolíthatod a párt. Ezek a bejegyzések tanegységenként, a haladáshoz hasonlóan csak az adott alkalmazás helyi tárhelyén maradnak meg.

## Új tananyag hozzáadása

Az oldalsáv **JSON betöltése** gombjával válassz ki egy UTF-8 kódolású JSON-fájlt. Egy fájl egy tanegységet tartalmazzon, a `first.json` mintájával megegyező formátumban. Az import az éppen kiválasztott csoportba kerül; válaszd ki a célcsoportot előtte, vagy hozz létre egy újat. Az alkalmazás ellenőrzi a tartalmat, és jelzi, ha hibás vagy már létező tanegység-azonosítót tartalmaz. Az importált tananyag és a csoportbeállítások helyben, az alkalmazás tárhelyén maradnak; az eredeti fájl nem módosul.

Az **JSON beillesztése** gombbal egy tanegység teljes JSON-szövege közvetlenül beilleszthető, majd a **Tananyag mentése** gombbal hozzáadható a kiválasztott csoporthoz. A fájlból és szövegből importált anyagokat az alkalmazás saját helyi tárhelye (`localStorage`) őrzi, és újraindításkor onnan tölti vissza; az eredeti kiválasztott fájl ezután törölhető. A tárhely mérete korlátozott, a böngésző webhelyadatainak vagy az asztali alkalmazás adatainak törlésével az importált anyagok is elvesznek. A biztonsági mentéshez őrizd meg az eredeti JSON-t.

Az **Új csoport** gombbal hozz létre például *Genetika* vagy *Marketing* csoportot. A csoport melletti ceruza- és törlésgombbal átnevezheted vagy törölheted; a törölt csoport anyagai megmaradnak a **Csoport nélkül** listában. A megnyitott tanegység címe melletti **Csoport** választóval áthelyezheted az anyagot. Első használatkor a már meglévő tananyagok a **Didaktika** csoportba kerülnek. A csoportok és importált tananyagok a használt böngésző vagy asztali alkalmazás helyi tárhelyén tárolódnak, nem szinkronizálódnak más eszközökre.

Továbbra is hozzáadhatsz fájlokat az alkalmazás mappájába a `first.json` mellé; ezek betöltéséhez indítsd újra az ablakot vagy frissítsd a böngészős oldalt. Minden tanegységnek egyedi, tartós `id` értéket adj; a haladás ehhez az azonosítóhoz és a részek sorrendjéhez kötődik. Meglévő tananyag részeinek átrendezése vagy jelentős módosítása esetén használj új `id`-t, hogy a régi válaszok ne kerüljenek másik részhez. A hibás fájlok neve és a hiba megjelenik az oldalon, a többi tananyag ettől még használható.

A teljes mintát lásd: [first.json](first.json). A fő mezők:

- `id`, `title`, `sections`: kötelező azonosító, cím és nem üres részek listája.
- `subtitle`, `estimated_minutes`, `objectives`: opcionális alcím, pozitív percszám és tanulási célokat tartalmazó szöveglista.
- `sections` elemei:
  - `lesson`: `title`, `content` szöveg.
  - `example`: `title`, valamint `items` lista, elemenként `weak` és `strong` szöveggel.
  - `question`: `question`, legalább két szöveges `options`, `correct` (a helyes válasz nullától induló indexe), `explanation`. A magyarázat minden ellenőrzés után látható.
  - `exercise`: `title`, `instruction`, valamint `fields` lista. Minden mezőnek egyedi `id`, `label` és `type` (`text` vagy `textarea`) értéke van.
  - `reflection`: `title` és nem üres `questions` szöveglista.
- `completion_criteria`: opcionális objektum. A `quiz_min_score` az elvárt helyes válaszok **száma**, nem százalék (alapértelmezés: 0). Az `exercise_required` és `reflection_required` logikai értékek; igaz esetén az adott típus minden mezőjét ki kell tölteni. A teljesítéshez minden kérdést ellenőrizni és minden részt bejárni is szükséges.
- `next_unit`: opcionális, egy másik betöltött tanegység `id` értéke. Teljesítés után az összegzésről közvetlenül megnyitható.

Az `id` értékek nem lehetnek `__proto__`, `constructor` vagy `prototype`. A tananyag szövegei egyszerű szövegként jelennek meg, HTML-kód használata nélkül.
