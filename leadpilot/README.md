# LeadPilot AI – MVP

AI prodajni pomočnik za mala podjetja: sprejme povpraševanje stranke, ga analizira in pripravi
**osnutek** profesionalnega odgovora v slovenščini. Odgovor vedno pregleda in potrdi človek –
aplikacija sama nikoli ničesar ne pošlje.

Arhitektura in razlaga tehnologij: [`../docs/ARHITEKTURA.md`](../docs/ARHITEKTURA.md)

## Kaj zna MVP

| Funkcija | Kje v aplikaciji |
|---|---|
| Registracija in prijava (varna gesla, zaklep po 5 napačnih poskusih) | `/register`, `/login` |
| Podatki podjetja (opis, delovni čas, ton, podpis, pravila za AI) | Podjetje |
| Cenik in storitve | Cenik in storitve |
| Vnos povpraševanj strank | Novo povpraševanje |
| AI analiza (kategorija, nujnost, razpoloženje, ujemajoče storitve, ocena vrednosti, manjkajoči podatki) | stran povpraševanja |
| Osnutek odgovora v 5 jezikih (privzeto slovenščina) | stran povpraševanja |
| Urejanje + obvezna človeška potrditev, nato kopiranje / odpiranje v e-pošti | stran povpraševanja |
| Evidenca, filtri, iskanje, arhiv, zgodovina dejanj | Povpraševanja |
| Nadzorna plošča | Nadzorna plošča |

---

## A) Objava na internetu (brez programiranja, ~30 minut)

Potrebujete: GitHub račun (že imate), brezplačen račun na **Neon** (baza), **Vercel**
(gostovanje) in **Anthropic Console** (AI).

### 1. Baza podatkov – Neon (brezplačno)
1. Odprite <https://neon.tech> → *Sign up* (prijava z GitHub).
2. *Create project* → ime `leadpilot`, regija **Europe (Frankfurt)** (pomembno za GDPR).
3. Na strani *Connection details* kopirajte dve povezavi:
   - **Pooled connection** → to bo `DATABASE_URL`
   - **Direct connection** (izklopite "Connection pooling") → to bo `DIRECT_URL`

> Alternativa: Supabase (<https://supabase.com>) → Project Settings → Database → Connection string
> ("Transaction pooler" za `DATABASE_URL`, "Session/Direct" za `DIRECT_URL`).

### 2. AI ključ – Anthropic (plačilo po porabi)
1. Odprite <https://console.anthropic.com> → registracija.
2. *Billing* → dodajte kredit (npr. 10 $) in nastavite mesečni limit porabe.
3. *API Keys* → *Create Key* → kopirajte ključ (začne se s `sk-ant-`). Nikomur ga ne pošiljajte.

Brez ključa aplikacija deluje v **demo načinu** (preprost vgrajen algoritem, brezplačno).

### 3. Gostovanje – Vercel (brezplačno)
1. Odprite <https://vercel.com> → *Sign up with GitHub*.
2. *Add New → Project* → izberite repozitorij `Vitaboat` → *Import*.
3. **Root Directory**: kliknite *Edit* in izberite mapo **`leadpilot`**.
4. Odprite *Environment Variables* in dodajte:

   | Ime | Vrednost |
   |---|---|
   | `DATABASE_URL` | pooled povezava iz Neon |
   | `DIRECT_URL` | direct povezava iz Neon |
   | `ANTHROPIC_API_KEY` | vaš ključ (ali prazno za demo) |
   | `AI_MODEL` | `claude-opus-5-5` (ali cenejši `claude-haiku-5-5`) |
   | `AI_DAILY_LIMIT` | `200` |

5. *Deploy*. Ob vsaki objavi se samodejno posodobi tudi struktura baze (`prisma migrate deploy`).
6. Ko je objava končana, odprite povezavo `https://….vercel.app` in si ustvarite račun.
7. (Neobvezno) *Settings → Domains* → dodajte svojo domeno (npr. `leadpilot.si`).

Vsaka nova sprememba kode na GitHubu se na Vercel objavi samodejno.

### Stroški (ocena)
- Neon, Vercel Hobby, GitHub: **0 €**
- Claude: približno **0,02–0,05 € na povpraševanje** z `claude-opus-5-5`, okoli 40× manj s
  `claude-haiku-5-5`. 1000 povpraševanj ≈ 20–50 €.
- Domena: ~10–15 €/leto.
- Pozor: Vercel Hobby je namenjen nekomercialni rabi – ko začnete zaračunavati strankam,
  preklopite na Vercel Pro (20 $/mesec).

---

## B) Lokalni zagon (za razvoj)

Potrebujete Node.js 20+ in PostgreSQL (ali kar Neon povezavo).

```bash
cd leadpilot
cp .env.example .env        # vpišite DATABASE_URL in DIRECT_URL
npm install
npx prisma migrate dev      # ustvari tabele
npm run dev                 # odprite http://localhost:3000
```

### Testi
```bash
npm run build && npm start  # v enem terminalu
npm run test:e2e            # v drugem: 25 korakov v pravem brskalniku (Playwright)
npm run test:ai             # preveri AI modul proti lažnemu strežniku (brez stroškov)
```

---

## Varnost in zasebnost
- Gesla: bcrypt; seje: naključni žeton, v bazi le SHA-256 hash; piškotek `httpOnly`, `Secure`, `SameSite=Lax`.
- Zaklep po 5 neuspelih prijavah v 15 minutah; enak odzivni čas za obstoječe in neobstoječe račune.
- Vsaka poizvedba je omejena na podjetje prijavljenega uporabnika (preverjeno s testom).
- Preverjanje vseh vnosov (Zod) z omejenimi dolžinami; zaščita strežniških akcij pred CSRF (Next.js).
- Varnostne glave: CSP, X-Frame-Options, HSTS, Referrer-Policy …
- AI: sporočilo stranke je označeno kot nezaupanja vreden vnos (zaščita pred *prompt injection*);
  cene samo iz cenika; dnevna omejitev analiz (`AI_DAILY_LIMIT`) ščiti proračun.
- **Ni samodejnega pošiljanja.** Potrditev zahteva izrecno označitev "pregledal sem"; vsaka sprememba
  potrjenega odgovora potrditev prekliče. Vsa dejanja se beležijo v zgodovino.
- Uporabnik lahko izbriše povpraševanje ali celoten račun (GDPR – pravica do izbrisa).
- Pred prodajo strankam: pripravite politiko zasebnosti in pogoje uporabe ter sprejmite DPA
  (pogodbe o obdelavi podatkov) pri Anthropic, Vercel in Neon.

## Struktura projekta
```
leadpilot/
├─ prisma/schema.prisma        podatkovni model
├─ src/app/(auth)/             prijava in registracija
├─ src/app/(app)/dashboard     nadzorna plošča
├─ src/app/(app)/inquiries     povpraševanja (seznam, nov vnos, podrobnosti, akcije)
├─ src/app/(app)/services      cenik
├─ src/app/(app)/settings      podatki podjetja
├─ src/lib/ai.ts               Claude AI (analiza + osnutek)
├─ src/lib/ai-demo.ts          brezplačen demo AI
├─ src/lib/auth.ts             seje in gesla
├─ src/i18n/sl.ts              vsa besedila vmesnika (za prevode)
└─ tests/                      avtomatski testi
```

## Naslednji koraki (po MVP)
1. Uvoz povpraševanj neposredno iz e-pošte (Gmail/Outlook) in spletnega obrazca.
2. Pošiljanje potrjenih odgovorov iz aplikacije (še vedno samo po človeški potrditvi).
3. Več uporabnikov na podjetje (ekipa) in vloge.
4. Naročnine (Stripe) in angleški vmesnik (`src/i18n/en.ts`).
