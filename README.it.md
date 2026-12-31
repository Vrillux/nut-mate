# nut-mate

[English](README.md) · **Italiano**

Generatore di viti, dadi, rondelle, barre filettate e cuscinetti da stampare in 3D. Scegli la misura, guardi il pezzo e lo scarichi in STL, 3MF o STEP. Può anche tagliare in due un tuo modello e aggiungere un giunto a vite. Funziona nel browser, senza installare nulla, in italiano, inglese, francese, spagnolo e tedesco.

![L'interfaccia di nut-mate con una vite M10, il dado e la rondella](docs/interfaccia.png)

**[Prova la demo](https://vrillux.github.io/nut-mate/)** · [Novità della 1.4.1](CHANGELOG.it.md)

**C'è anche il plugin per OrcaSlicer**: nut-mate si apre in una sua scheda dentro lo slicer e aggiunge il pezzo al piatto. [Scopri il plugin e come installarlo](orcaslicer/README.md) (in inglese).

## Taglia un modello e riavvitalo

Un modello è troppo alto per la stampante, o si stampa meglio in due pezzi? Carica il suo STL nella scheda **Giunto**: nut-mate lo taglia in due, con un perno filettato sulla metà sotto e il suo foro in quella sopra. Un piano arancione mostra dove passa il taglio. Lo sposti tu, oppure premi un pulsante e nut-mate trova la vite e il punto migliori. Stampi le due metà e le avviti: tornano allineate, senza colla.

| Scegli dove tagliare | Controlla le due metà |
|---|---|
| ![La scheda Giunto con una torre e il piano arancione che mostra il taglio](docs/giunto-taglio.png) | ![La stessa torre divisa in due, con il perno filettato tra le metà](docs/giunto-diviso.png) |

Scarichi un solo STL o 3MF con le due metà già girate nel verso giusto. Stampa con almeno 4 pareti; il filetto non ha bisogno di supporti. Il modello resta sul tuo computer.

## Cosa fa

- **Filetti con elica vera**: metrici ISO (M2–M30), UNC e UNF (da #4 a 1"), trapezoidali (TR8–TR40). Anche sinistrorsi e a più principi.
- **Teste**: esagonale, cilindrica, bombata, svasata. In più grani e barre filettate.
- **Impronte**: brugola, Torx, Robertson (quadrata), croce e taglio. Con i profili FDM il fondo dell'impronta è un cono, così si stampa a testa in giù senza supporti.
- **Cuscinetti**: classici e a rulli, stampati già montati, e boccole lisce. Misure dal 623 al 6806, oppure le tue.
- **Profili di stampa**: ugelli da 0,2 / 0,4 / 0,6 / 0,8 mm e resina, ognuno con il suo gioco. Con i profili FDM anche la forma del dado si adatta alla stampa.
- **Viti in due metà**: divise per il lungo e stampate sdraiate, così gli strati corrono lungo la vite ed è più difficile spezzarla. Due metà da incollare, oppure una **vite pieghevole** che esce in un pezzo solo: la chiudi e il dado la tiene insieme.
- **Giunti a vite**: tagli un STL in due e riavviti le metà. Senza un modello, la stessa scheda ti dà il perno e la forma del foro in due file, da usare nello slicer o nel CAD.
- **Kit**: vite, dado e rondella in un solo file.
- **Tre formati**: STL e 3MF per gli slicer, STEP per i CAD. Lo STEP contiene superfici vere (piani, cilindri, fianchi elicoidali) invece di triangoli, quindi si può misurare e modificare.
- **Avvisi** quando il passo è troppo fine o il filetto fa poca presa.
- **Due modalità**: Standard con l'essenziale, Avanzata per cambiare ogni misura.
- **Spiegazioni integrate**: la «i» accanto a ogni impostazione dice a cosa serve.
- **Cinque lingue**: impostazioni, spiegazioni, avvisi e nomi dei file sono tutti tradotti. La pagina si apre nella lingua del browser e la cambi dal menu in alto.
- **Seed**: un codice leggibile che riproduce la configurazione esatta.

| Filetti | Teste e impronte |
|---|---|
| ![Filetti metrico, UNC e trapezoidale](docs/filetti.png) | ![Sei forme di vite con le cinque impronte](docs/teste.png) |

La vite pieghevole: si stampa sdraiata, la chiudi e il dado la tiene insieme, senza colla.

![Una vite pieghevole appena stampata, mezza chiusa e chiusa con il suo dado](docs/foldable.png)

La modalità Avanzata, con la spiegazione di un'impostazione aperta:

![La modalità Avanzata con la spiegazione dell'impronta e una vite Torx](docs/avanzata.png)

## Cuscinetti

![Cuscinetto classico, cuscinetto a rulli e boccola liscia; i primi due sono tagliati per mostrare l'interno](docs/bearings.png)

Si stampano in piano, in un pezzo solo e senza supporti. A stampa finita giri piano l'anello interno finché si libera. Gli anelli sono tagliati solo nell'immagine.

| Tipo | Come funziona | Misure con ugello da 0,4 mm | Gioco con ugello da 0,4 mm |
|---|---|---|---|
| Classico | due anelli incastrati che strisciano | 20, dal 623 al 6806 | 0,30 mm |
| A rulli | rulli prigionieri tra due anelli | 14, dal 625 al 6806 | 0,20 mm |
| Boccola liscia | un anello liscio per un albero | 12, fori da 3 a 30 mm | 0,30 mm sul foro |

![La scheda Cuscinetto con un 608 a rulli](docs/scheda-cuscinetto.png)

## Prima prova la tua stampante

[testbenchmark.3mf](testbenchmark.3mf) è un piatto per trovare il gioco adatto alla tua stampante. È pensato per un ugello da 0,4 mm, occupa circa 100 × 94 mm e si stampa in un'ora e mezza circa. Dentro non ci sono stampante né filamento: lo apri e scegli i tuoi.

Le tacche sul fianco distinguono i pezzi. Per i cuscinetti due tacche indicano il valore proposto da nut-mate. Per viti e dadi ora propone 0,25 mm, tra una e due tacche.

| Pezzi | 1 tacca | 2 tacche | 3 tacche |
|---|---|---|---|
| Cuscinetto 608 classico | 0,25 mm | 0,30 mm | 0,35 mm |
| Cuscinetto 608 a rulli | 0,15 mm | 0,20 mm | 0,25 mm |
| Vite M8 × 16 e dado | 0,2 mm | 0,3 mm | 0,4 mm |

C'è anche una vite M5 con il suo dado, senza tacche, a 0,3 mm: serve a controllare il filetto più fine e se una brugola da 3 mm entra nella testa.

Avvita ogni vite nel dado con lo stesso numero di tacche. Scegli il gioco più piccolo che gira libero senza ballare, poi inseriscilo in modalità Avanzata: si chiama Gioco filetto per viti e dadi, Gioco tra le parti per i cuscinetti.

In OrcaSlicer ogni pezzo mantiene le sue impostazioni: 3 pareti, riempimento 100%, niente supporti e strati da 0,12 mm per i cuscinetti. Negli altri slicer controllale e, se serve, impostale a mano.

## Usarlo sul proprio computer

Non c'è niente da compilare. Scarica il progetto e apri `index.html` nel browser, oppure avvia un piccolo server:

```bash
python3 -m http.server 8080
```

Poi apri <http://localhost:8080>.

## Il seed

Ogni impostazione ha una sigla e le sigle sono unite da trattini. Sono uguali in tutte le lingue, quindi un seed funziona per chiunque:

```
V-M8-L30-CIL-BRU-F4-S
│ │  │   │   │   │  └ modalità Standard
│ │  │   │   │   └ profilo: ugello 0,4 mm
│ │  │   │   └ impronta: brugola
│ │  │   └ testa cilindrica
│ │  └ lunghezza 30 mm
│ └ misura
└ pezzo: vite
```

| Impostazione | Sigle |
|---|---|
| Pezzo | `V` vite · `T` vite, scheda Testa aperta · `D` dado · `R` rondella · `C` cuscinetto · `G` giunto |
| Testa | `ESA` esagonale · `CIL` cilindrica · `BOM` bombata · `SVA` svasata · `GRA` grano · `BAR` barra filettata |
| Impronta | `BRU` brugola · `TRX` Torx · `ROB` Robertson · `CRO` croce · `TAG` taglio · `NOI` nessuna |
| Cuscinetto | `CLA` classico · `RUL` a rulli · `BOC` boccola liscia |
| Profilo | `F2` `F4` `F6` `F8` ugello · `RES` resina · `NOM` nominale · `PER` personalizzato |
| Modalità | `S` Standard · `A` Avanzata |
| Opzioni | `SX` sinistrorsa · `TF` tutta filettata · `KD` con dado · `KR` con rondella · `DM` in due metà · `PG` pieghevole |

In fondo si aggiunge solo ciò che è diverso dalla norma: una sigla seguita dal valore in millimetri. Per esempio `hd7` è un dado alto 7 mm e `gi0.3` un gioco di 0,3 mm. I decimali si scrivono col punto.

| Impostazione | Sigle |
|---|---|
| Misura | `M8` `TR8x8` metriche e trapezoidali · `UNC1/4` `UNF#10` in pollici · `MD9` `UNCD7` `UNFD7` `TRD9` diametro personalizzato |
| Filetto | `p` passo · `pr` principi · `fil` tratto filettato |
| Testa | `ch` chiave · `ht` altezza testa · `dt` diametro testa |
| Impronta | `u` misura utensile, come `u5`, `uT25` o `u2` per la Robertson #2 (`uX` personalizzata) · `ua` `ub` incavo: chiave della brugola o lato della Robertson (solo `ua`), A e B del Torx, apertura e braccio della croce, larghezza e lunghezza del taglio · `pi` profondità |
| Dado | `cd` chiave · `hd` altezza |
| Rondella | `rf` foro · `re` diametro esterno · `rs` spessore |
| Misura cuscinetto | `608` a norma · `9x24x7` la tua: foro × diametro esterno × larghezza |
| Cuscinetto | `gr` gioco tra le parti · `gf` gioco foro · `me` maggiorazione esterna · `dr` diametro rulli · `nr` numero di rulli |
| Giunto | `sp` sporgenza del perno · `in` parte dentro il modello |
| Stampa | `gi` gioco filetto · `q` qualità mesh, `q48` o `q96` |

| Esempio | Pezzo |
|---|---|
| `V-M8-L40-CIL-BRU-F4-A-fil20-gi0.3` | vite M8 × 40 a testa cilindrica, 20 mm di filetto, gioco 0,3 mm |
| `V-M8-L30-ESA-NOI-F4-S-KD-PG` | vite M8 × 30 pieghevole con il suo dado |
| `D-M8-L30-ESA-NOI-F4-S-hd7` | dado M8 alto 7 mm |
| `G-M10-L30-CIL-BRU-F4-S-sp15` | giunto M10 con il perno che sporge di 15 mm |
| `C-608-RUL-F4-S` | cuscinetto 608 a rulli |
| `C-8x12x10-BOC-F4-S` | boccola liscia per un albero da 8 mm |

Il seed di un dado, di una rondella o di un giunto porta con sé anche lunghezza, testa e impronta della vite. Quello di un giunto contiene la misura della vite, non il tuo modello né il punto del taglio. Quello di un cuscinetto è più corto: misura, tipo, profilo e modalità. Dalla 1.3.0 il profilo `F4` usa un gioco dei filetti di 0,25 mm: aggiungi `gi0.3` per abbinarti a viti e dadi fatti con una versione precedente.

Per caricare un seed, incollalo nella sezione "Importa / esporta".

## Com'è fatto

| File | Contenuto |
|---|---|
| `index.html` | interfaccia, anteprima 3D e seed |
| `i18n.js`, `i18n.fr.js`, `i18n.es.js`, `i18n.de.js` | testi in inglese, francese, spagnolo e tedesco. Se trovi una traduzione da migliorare, dimmelo o correggila lì |
| `gen.js` | tabelle delle misure e geometria, senza dipendenze |
| `cut.js` | taglia in due un modello STL e unisce perno e foro alle metà, senza dipendenze |
| `export.js` | esportazione 3MF e STEP, senza dipendenze |
| `orcaslicer/` | presentazione del plugin per OrcaSlicer, con le sue immagini |
| `tests/` | controlli su mesh, tagli, esportazioni, traduzioni e pagina (apri `tests/page.html` da un server locale) |
| `vendor/` | three.js e caratteri, inclusi nel progetto |

`gen.js` si può usare anche da solo, nel browser (`Gen`) o in Node:

```js
const Gen = require('./gen.js');
const m8 = Gen.SYS.metric.rows.find(r => r.name === 'M8');
const dado = Gen.nut({ ...m8, N: 96, g: 0.25, nozzle: 0.4, form: 'iso', starts: 1 });
require('fs').writeFileSync('dado-m8.stl', Buffer.from(Gen.stl(dado, 'dado M8')));
```

`export.js` aggiunge a `Gen` i formati 3MF e STEP:

```js
require('./export.js');
const p = { ...m8, g: 0.25, nozzle: 0.4, form: 'iso', starts: 1 };
require('fs').writeFileSync('dado-m8.step', Gen.step([{ kind: 'nut', p }], 'dado M8'));
```

I test generano i pezzi di tutte le misure, verificano che ogni mesh e ogni solido STEP siano chiusi e che ogni testo sia tradotto:

```bash
npm test
```

## Limiti

- I giunti vogliono un modello STL e il taglio è sempre piano e orizzontale, con il perno sulla metà sotto. Per tagliare in un'altra direzione, gira prima il modello e salvalo di nuovo. Se la superficie del modello ha dei buchi compare un avviso: controlla l'anteprima dello slicer prima di stampare.
- I giochi dei profili sono valori di partenza: cambiano con stampante e materiale. Conviene stampare prima il [piatto di prova](#prima-prova-la-tua-stampante).
- I cuscinetti sono per rotazioni lente e carichi leggeri, non per motori o parti di sicurezza.
- Con un ugello da 0,4 mm ho stampato il 608 classico, il 608 a rulli, il 6803 classico, viti M4, M5, M6, M8 e TR8 con i loro dadi, una vite M8 in due metà, due viti M8 pieghevoli (testa esagonale e cilindrica) e giunti M8, M10 e M12. Il nuovo gioco dei filetti da 0,25 mm è stampato su M5, M8 e sui giunti; gli altri filetti li ho stampati a 0,3 mm. Le altre misure, gli altri ugelli e l'impronta Robertson sono calcolati e controllati dai test, ma non ancora stampati.
- Le misure seguono le norme ISO e ASME, ma alcune sono semplificate, come le impronte a croce e le teste delle viti in pollici più piccole. L'impronta Robertson ha i fianchi dritti, mentre quella vera si stringe leggermente verso il fondo.
- Le metà da incollare hanno, da circa M6 in su, i fori per spinotti di filamento da 1,75 mm, che tengono allineate le metà. Le viti pieghevoli non vogliono colla, ma le tiene chiuse solo il dado o un foro filettato. Se lo slicer mette la cucitura nello spazio tra le due teste, bloccala lì con il pennello delle cuciture, così le metà non si attaccano. Lo STEP contiene sempre la vite intera.
- Lo STEP non c'è per un modello tagliato in due. Per gli altri pezzi richiede un tratto filettato di almeno 1,6 passi. Nei dadi e nelle teste molto bassi lo smusso degli spigoli è leggermente diverso da quello dell'STL.
- I pezzi stampati non sostituiscono la bulloneria in metallo dove ci sono carichi o rischi per la sicurezza.

## Privacy

nut-mate non raccoglie dati e non usa cookie. Tutto avviene nel browser e un modello che carichi non lascia mai il tuo computer. Nel browser restano salvati solo la lingua, il formato del file e la scelta tra Standard e Avanzata.

## Licenza

[MIT](LICENSE). I file che generi sono tuoi: puoi usarli, venderli e condividerli.

## Componenti di terze parti

three.js (MIT), Inter e Libre Caslon Text (SIL OFL 1.1). Dettagli in [THIRD_PARTY.md](THIRD_PARTY.md).
