# Novità

[English](CHANGELOG.md) · **Italiano**

## 1.4.1

Impronta Robertson.

### Nuovo

- **Robertson**: l'impronta quadrata si aggiunge a brugola, Torx, croce e taglio, su tutte le teste con un incavo e sui grani. Le misure vanno da #00 a #4 e nut-mate sceglie quella usata di solito per la tua vite: #2 per M5, #3 per M6, #4 per M8. In modalità Avanzata puoi scegliere un'altra misura o scrivere il lato del quadrato.
- **Seed**: la nuova sigla è `ROB`, per esempio `V-M5-L20-SVA-ROB-F4-S`.

L'incavo ha lo stesso gioco e lo stesso fondo a cono della brugola. È controllato dai test ma non ancora stampato: se hai un cacciavite Robertson, dimmi come entra. I seed esistenti danno gli stessi pezzi di prima.

## 1.4.0

Taglia un modello in due e riavvitalo.

### Nuovo

- **Scheda Giunto**: carichi un STL e nut-mate lo taglia in due, con un perno filettato sulla metà sotto e il suo foro in quella sopra. Scarichi un solo STL o 3MF con le due metà già girate nel verso giusto.
- **Anteprima del taglio**: un piano arancione mostra dove passa il taglio, con il contorno e il posto della vite. Diventa rosso quando la vite non ci sta. I pulsanti Intero e Diviso mostrano il modello prima e dopo.
- **Vite e punto migliori**: un pulsante sceglie la vite più grande che lascia abbastanza parete attorno al foro e la mette dove c'è più materiale. Se a quell'altezza non ci sta niente, sposta il taglio all'altezza più vicina che va bene.
- **Senza un modello**: la stessa scheda ti dà il perno e la forma del foro in due file, in STL, 3MF o STEP, da usare nello slicer o nel CAD.
- **Seed**: i giunti hanno la loro sigla, `G`. Il codice contiene la misura della vite, non il modello.

Il modello viene letto nel browser e non viene inviato da nessuna parte. I giunti M8, M10 e M12 sono stati provati in stampa con ugello da 0,4 mm e 4 pareti. Tutti i testi nuovi sono nelle cinque lingue e i seed esistenti danno gli stessi pezzi di prima.

## 1.3.0

Filetti che tengono di più, impronte più pulite, file molto più leggeri e una serie di correzioni.

### Migliorato

- **File più leggeri**: i file STL e 3MF pesano fino a 20 volte meno, a parità di filetto. Una vite M3 × 100 per ugello da 0,2 mm passa da 184 MB a circa 8 MB, una M8 × 30 da 5,6 MB a 0,6 MB.
- **Filetti dei dadi più lisci**: il filetto interno dei dadi aveva dentini fino a 0,12 mm (0,25 mm nei filetti a più principi). Ora segue la forma teorica entro pochi centesimi.
- **Più presa**: con l'ugello da 0,4 mm il gioco del filetto passa da 0,3 a 0,25 mm, così lavora una parte maggiore del filetto. Viti e dadi M8 e M5 sono stati provati in stampa. Se la tua stampante stringe, imposta 0,3 in modalità Avanzata. Cuscinetti e altri ugelli non cambiano.
- **Impronte più pulite**: il fondo dell'incavo per brugola, Torx, croce e taglio ora è a cono, come un foro fatto con il trapano. Le viti si stampano a testa in giù e con il fondo piatto qualche filo cadeva nel foro. Non servono supporti.
- **Tratto filettato**: segue la misura della vite quando la cambi, a meno che tu non l'abbia scritto a mano. Le teste cilindriche, bombate e svasate ora hanno il filetto più lungo previsto dalla loro norma.
- **Misure personalizzate**: un diametro personalizzato in pollici o trapezoidale prende proporzioni e passo dal suo sistema. Se scegli "Personalizzata" dal menu, le quote che avevi restano.
- **Cuscinetti**: le misure non adatte all'ugello scelto sono spente nel menu.

### Corretto

- La pagina si bloccava nei browser senza grafica 3D (WebGL). Ora puoi scaricare i pezzi anche lì, solo senza anteprima.
- Alcuni seed bloccavano la pagina o davano un file rotto.
- Cambiando ugello in modalità Avanzata poteva restare un'impronta troppo grande per la testa.
- Se modificavi il gioco a mano, la pagina dimenticava l'ugello.
- Tornando in Standard da un gioco personalizzato, un cuscinetto poteva restare con troppo poco gioco.
- La descrizione citava una norma anche quando il pezzo non la rispettava.
- I valori fuori dai limiti, e le rondelle con il foro più largo della rondella, ora mostrano un avviso invece di un pezzo sbagliato.

I seed funzionano ancora, con due differenze. Quelli con il profilo da 0,4 mm (`F4`) usano il nuovo gioco di 0,25 mm: per abbinare un pezzo già stampato aggiungi `-gi0.3` in fondo. Quelli di viti a testa cilindrica, bombata o svasata danno un filetto più lungo, se la vite non è tutta filettata.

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
