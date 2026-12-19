# Invalid Input Smoke Suite

Generated: 2026-12-15T20:55:35.019Z

| Case | QR result | Scan result |
|---|---|---|
| empty-buffer | {"found":false,"reason":"no-image"} | {"ok":false,"outcome":"template-unidentified"} |
| tiny-buffer | {"found":false,"text":null,"reason":"qr-not-found"} | {"ok":false,"outcome":"template-unidentified"} |
| random-noise | {"found":false,"text":null,"reason":"qr-not-found"} | {"ok":false,"outcome":"template-unidentified"} |
| blank-sheet | {"found":false,"text":null,"reason":"qr-not-found"} | {"ok":false,"outcome":"template-unidentified"} |
| dark-buffer | {"found":false,"text":null,"reason":"qr-not-found"} | {"ok":false,"outcome":"template-unidentified"} |
