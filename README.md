# Riduci PDF

Riduce il peso di un PDF direttamente nel browser. Il file non viene caricato su nessun server: tutto avviene sul computer di chi lo usa, con [MuPDF](https://mupdf.com) compilato in WebAssembly.

Tre livelli:

| Modalità | Cosa fa | Esempio (listino da 52,8 MB) |
|---|---|---|
| Senza perdita | Comprime i dati e rimuove gli oggetti inutili, senza toccare il contenuto | 18,8 MB |
| Schermo | In più ricomprime le foto in JPEG e toglie il profilo colore di stampa | 13,5 MB |
| Email | Ogni pagina diventa un'immagine JPEG a 150 dpi | 7,4 MB |

Funziona meglio sui PDF esportati senza compressione, come quelli di CorelDRAW con le impostazioni predefinite.

## File

- `index.html`: interfaccia
- `worker.js`: carica MuPDF da jsDelivr ed esegue il lavoro fuori dal thread principale
- `riduci.js`: le tre riduzioni; funziona anche in Node con il pacchetto `mupdf`

## Licenza

AGPL-3.0, come MuPDF.
