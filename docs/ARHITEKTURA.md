# LeadPilot AI – arhitektura MVP (razloženo za začetnike)

## 1. Kaj gradimo – v enem stavku

Spletna aplikacija, v katero podjetje vnese povpraševanje stranke (npr. e-pošto), AI ga
analizira (kaj stranka želi, kako nujno je, katera storitev iz cenika ustreza, okvirna cena)
in pripravi **osnutek** profesionalnega odgovora v slovenščini. Človek odgovor pregleda,
po potrebi uredi in **šele nato potrdi**. Aplikacija sama nikoli ničesar ne pošlje stranki.

## 2. Slika sistema

```
 Brskalnik (lastnik podjetja)
        │  HTTPS
        ▼
 ┌──────────────────────────────────────────┐
 │  Next.js aplikacija (gostovanje: Vercel)  │
 │  ─ strani (dashboard, povpraševanja ...)  │
 │  ─ strežniška logika (prijava, shranjevanje)│
 │  ─ AI modul  ───────────────────────────────┼──► Claude API (Anthropic)
 └───────────────┬──────────────────────────┘     samo analiza + osnutek
                 │  šifrirana povezava
                 ▼
     PostgreSQL baza (Neon ali Supabase, EU regija)
     uporabniki · podjetja · cenik · povpraševanja · dnevnik dejanj
```

## 3. Izbrana tehnologija in zakaj

| Sloj | Izbira | Zakaj | Cena |
|---|---|---|---|
| Aplikacija (spletne strani + strežnik) | **Next.js** (React, TypeScript) | Ena koda za vse; največja skupnost; enostavna objava na Vercel | 0 € |
| Izgled | **Tailwind CSS** | Hitro sodoben, pregleden dizajn brez oblikovalca | 0 € |
| Baza podatkov | **PostgreSQL** prek **Neon** ali **Supabase** (brezplačni paket, EU regija) | Zanesljiva, standardna baza – kasneje enostavno povečamo | 0 € na začetku |
| Dostop do baze | **Prisma** | Varna in pregledna komunikacija z bazo, samodejne migracije | 0 € |
| Umetna inteligenca | **Claude API** (Anthropic) | Odlična slovenščina, strukturirani (preverljivi) odgovori | ~0,01–0,03 € na povpraševanje |
| Gostovanje | **Vercel** (Hobby, kasneje Pro 20 $/mes) | Objava z enim klikom iz GitHuba, HTTPS samodejno | 0 € |
| Koda | **GitHub** | Varnostna kopija in zgodovina sprememb | 0 € |

**Ocena stroškov prvih mesecev:** domena ~15 €/leto, Claude API ~10–30 € (polnitev
kredita), vse ostalo brezplačno. Skupaj precej pod 100 €. Ko imate plačljive stranke:
Vercel Pro (20 $/mes) in plačljiva baza (~20 $/mes).

> **Zakaj ne "no-code" (Bubble, Make ...)?** Hitrejši začetek, a draga mesečna naročnina,
> omejen nadzor nad varnostjo podatkov in težja mednarodna širitev. Z Next.js imate
> lastno kodo, ki jo lahko kadarkoli prevzame katerikoli razvijalec.

## 4. Podatkovni model (kaj hranimo)

- **User** – uporabnik (e-pošta, ime, geslo je shranjeno samo kot varen *hash* – bcrypt).
- **Session** – prijavna seja (v bazi hranimo le *hash* žetona; piškotek je httpOnly).
- **Business** – podjetje: ime, panoga, opis, kontakti, delovni čas, ton komunikacije,
  podpis, jezik (`sl`), država, valuta (pripravljeno za širitev).
- **Service** – postavka cenika: naziv, opis, cena, enota (na uro, na m², na noč ...).
- **Inquiry** – povpraševanje: podatki stranke, sporočilo, status, rezultat AI analize,
  osnutek odgovora, kdo in kdaj je odgovor potrdil.
- **ActivityLog** – dnevnik dejanj (ustvarjeno, analizirano, urejeno, potrjeno ...) za sledljivost.
- **LoginAttempt** – neuspele prijave (zaščita pred ugibanjem gesel).

Statusi povpraševanja: `NEW` (novo) → `DRAFT` (AI osnutek pripravljen) →
`APPROVED` (človek potrdil) ali `ARCHIVED` (zaprto).

## 5. Kako deluje AI del

1. Ko uporabnik klikne **"Analiziraj z AI"**, strežnik sestavi navodila: podatke podjetja,
   cenik in besedilo povpraševanja (označeno kot *nezaupanja vreden vnos stranke*, da AI
   ne izvaja morebitnih "ukazov" v sporočilu – zaščita pred *prompt injection*).
2. Claude vrne **strukturiran JSON** (preverimo ga s shemo): kategorija, nujnost,
   razpoloženje stranke, namen, povzetek, ujemajoče storitve, okvirna vrednost,
   manjkajoči podatki, predlagani naslednji koraki **in** osnutek odgovora.
3. Osnutek se shrani s statusom `DRAFT`. Uporabnik ga uredi in potrdi.
4. Po potrditvi lahko besedilo kopira ali odpre v svojem e-poštnem programu.
   **Pošiljanja ni v aplikaciji** – to je namerna varnostna odločitev MVP.

**Demo način:** dokler ni nastavljen `ANTHROPIC_API_KEY`, aplikacija uporablja preprost
vgrajen "demo AI", da lahko vse preizkusite brezplačno. Ko dodate ključ, deluje pravi AI.

## 6. Varnost in zasebnost (GDPR)

- Gesla: bcrypt hash (nikoli v čistem besedilu). Minimalno 10 znakov.
- Seje: naključen 256-bitni žeton, v bazi samo njegov SHA-256 hash; piškotek `httpOnly`,
  `Secure`, `SameSite=Lax`, poteče po 30 dneh.
- Zaklep po 5 neuspelih prijavah v 15 minutah.
- Vsak dostop do podatkov je omejen na podjetje prijavljenega uporabnika (en uporabnik
  ne more videti podatkov drugega).
- Vsi vnosi so preverjeni (Zod sheme), omejene dolžine.
- Varnostne HTTP glave (CSP, X-Frame-Options, ...).
- AI nikoli ne pošlje odgovora – obvezna človeška potrditev, beleženo v dnevniku.
- Skrivnosti (API ključi, geslo baze) samo v okoljskih spremenljivkah, nikoli v kodi.
- Baza in gostovanje v EU regiji; uporabnik lahko izbriše povpraševanje ali celoten račun.
- Anthropic API privzeto ne uporablja podatkov za učenje modelov; pred produkcijo
  podpišite DPA (pogodbo o obdelavi) z Anthropic, Vercel in ponudnikom baze.

## 7. Pripravljenost na mednarodno širitev

- Vsa besedila uporabniškega vmesnika so v enem slovarju (`src/i18n/sl.ts`) – nov jezik
  = nova datoteka s prevodi.
- Podjetje ima polja jezik, država, valuta; AI lahko pripravi odgovor v izbranem jeziku
  (slovenščina, angleščina, nemščina, hrvaščina, italijanščina).
- Podatkovni model je zasnovan za več podjetij (multi-tenant) – pripravljen za SaaS naročnine.

## 8. Načrt gradnje (vsak korak preverjen)

1. Ogrodje projekta (Next.js + Tailwind) → preverjanje: aplikacija se zgradi in zažene.
2. Baza in podatkovni model (Prisma) → preverjanje: migracija uspe.
3. Registracija in prijava → preverjanje: avtomatski test v brskalniku.
4. Profil podjetja → test.
5. Cenik in storitve → test.
6. Povpraševanja (vnos + evidenca) → test.
7. AI analiza in osnutek odgovora → test (demo način) + preverjanje kode za Claude.
8. Urejanje in potrditev odgovora → test.
9. Dashboard → test in posnetek zaslona.
10. Varnostni pregled + navodila za objavo (`leadpilot/README.md`).
