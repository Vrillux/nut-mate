# Novità

[English](CHANGELOG.md) · **Italiano**

## 1.2.1

Hotfix: le misure personalizzate sono più semplici da usare, più alcune correzioni.

### Migliorato

- **Misure personalizzate**: in modalità Avanzata puoi scrivere direttamente qualsiasi misura e il menu passa da solo a "Personalizzata". Vale per viti, teste, dadi, rondelle e cuscinetti. Prima alcuni campi restavano bloccati finché non sceglievi "Personalizzata" dal menu.
- Per tornare alla norma, scegli di nuovo la misura. Il filetto mantiene il suo nome: un dado M8 più alto resta un dado M8.
- La spiegazione accanto a Misura ora lo dice, in tutte e cinque le lingue.

### Corretto

- Foro, diametro esterno e larghezza dei cuscinetti sembravano bloccati, senza indicazioni su come cambiarli.
- Se scrivi a mano un diametro a norma ottieni il pezzo a norma. Con i filetti in pollici venivano usate le proporzioni metriche.
- Quando scegli un passo dal menu torna a norma anche il numero di principi. Poteva restare quello scritto prima.

I codici seed non cambiano: quelli già condivisi danno gli stessi pezzi.

## 1.2.0

Viti che si piegano, senza colla, e tre lingue in più.

### Nuovo

- **Vite pieghevole**: con "Vite in due metà" attiva ora scegli come si uniscono. La pieghevole esce in un pezzo solo, testa contro testa, e solo il primo strato collega le due metà. La chiudi e avviti il dado: è lui a tenerla insieme.
- La cerniera lascia libera l'impronta. Se non c'è posto, come sulle teste più piccole, ottieni due metà da incollare e la pagina te lo dice.
- Lo spazio tra le due teste viene da stampe vere: viti M8 a testa esagonale e cilindrica, con ugello da 0,4 mm, si chiudono, prendono il dado e si riaprono senza rompersi.
- **Francese, spagnolo e tedesco**, oltre a italiano e inglese: impostazioni, spiegazioni, avvisi e nomi dei file. Si sceglie dal menu in alto. La pagina si apre nella lingua del browser se è una delle cinque, altrimenti in inglese.
- Nuovo codice `PG` nel seed, per esempio `V-M8-L30-ESA-BRU-F4-S-PG`.

## 1.1.2

Viti che si stampano sdraiate.

### Nuovo

- **Vite in due metà**: divide per il lungo viti, grani e barre filettate e appoggia le due metà sul piano. Gli strati corrono lungo la vite invece che di traverso, quindi è più difficile spezzarla. Non servono supporti.
- Da circa M6 in su le metà hanno i fori per pezzetti di filamento da 1,75 mm, che le tengono allineate mentre la colla asciuga. La pagina dice quanti ne servono e quanto lunghi.
- Nuovo codice `DM` nel seed, per esempio `V-M8-L30-ESA-BRU-F4-S-DM`.

### Corretto

- In Avanzata un seed poteva tenere il tratto filettato della vite precedente. Ora dà sempre lo stesso pezzo.

## 1.1.0

Cuscinetti, filetti migliori e un piatto per provare la stampante.

### Nuovo

- Scheda Cuscinetto con tre tipi: classico (due anelli incastrati), a rulli (rulli prigionieri) e boccola liscia. I classici e quelli a rulli escono dalla stampante già montati, senza supporti.
- 20 misure standard di cuscinetti dal 623 al 6806 e 12 boccole con foro da 3 a 30 mm, più le misure personalizzate. Con un ugello da 0,4 mm il tipo a rulli parte dal 625.
- I cuscinetti si esportano in STL, 3MF e STEP e hanno il loro seed, per esempio `C-608-RUL-F4-S`.
- Avvisi quando i rulli sono troppo sottili, troppo distanti o non adatti all'ugello scelto.
- [testbenchmark.3mf](testbenchmark.3mf), un piatto con cuscinetti, viti e dadi, ognuno con tre giochi diversi. Il [README](README.it.md#prima-prova-la-tua-stampante) spiega come leggerlo.

### Migliorato

- Il gioco del filetto ora è uguale su creste, fondi e fianchi. Prima sui fianchi ne arrivava solo metà, o un quarto nei trapezoidali.
- Con i profili FDM, nei passi fini il filetto del dado viene tagliato meno e fa più presa.
- Un piccolo raccordo a 45° sotto la testa rinforza il punto in cui le viti stampate tendono a spezzarsi.
- Le teste bombate e, con i profili FDM, quelle esagonali partono a 45°, così il bordo non resta sospeso sul primo strato.
- Con i profili FDM le impronte hanno un piccolo invito e le teste svasate un piccolo smusso sul bordo, per compensare il piede d'elefante.
- Il foro della rondella è smussato da entrambi i lati.

### Stampato finora

Con un ugello da 0,4 mm: 608 classico da 0,25 a 0,40 mm (il migliore è 0,30), 608 a rulli a 0,20 e 0,25 mm (il migliore è 0,20), 6803 classico a 0,30 mm e viti M4, M6, M8 e TR8 con i loro dadi. Le altre misure e gli altri ugelli sono calcolati, non stampati.

### Passare alla 1.1

I seed della 1.0 funzionano ancora. I pezzi escono leggermente diversi per via dei nuovi filetti.

## 1.0.0

Prima versione: viti, dadi, rondelle e barre filettate in STL, 3MF e STEP.
