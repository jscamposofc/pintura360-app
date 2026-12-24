# Vídeos Pintura360 (Instagram)

Cada vídeo é uma página HTML animada de forma determinística (`window.renderAt(t)`) que é capturada frame a frame
com Playwright e codificada com ffmpeg. Regras, temas e registo: **`CONTEUDOS.md`**.

## Preparar
```bash
cd video && npm install          # fontes Caveat/Kalam (o Playwright e o Chromium já existem no ambiente)
```

## Fazer um vídeo
1. Copiar **o único modelo**: `cp -r src/quanto-custa src/<tema>` (todos os vídeos seguem o Reel "Quanto custa", com voz).
   Nota: no `main` as páginas estão em `src/app/(site)/…` e há um aviso de cookies — clicar "Entendi" antes de capturar.
2. Voz (ElevenLabs, `eleven_v4`): guardar `src/<tema>/voz.mp3` e os tempos das palavras em `src/<tema>/words.js`.
3. Site real no telemóvel (formato A): arrancar o site local e capturar
   `node lib/capture-calc.js http://localhost:3000 src/<tema>/cap 20 80 2 "Pintura Interior"`.
5. Rever: `node lib/snap.js src/<tema>/index.html 1 4 8 …` (PNGs em `out/stills/`).
6. Render: `node lib/render.js src/<tema>/index.html out/<tema>-silent.mp4`.
7. Áudio (voz atrasada 0,3 s, música baixa, whooshes nas transições, −16 LUFS):
```bash
T=30   # duração (window.TOTAL)
ffmpeg -y -i out/<tema>-silent.mp4 -i src/<tema>/voz.mp3 -i assets/music.mp3 -i assets/whoosh.wav -filter_complex "\
[1:a]adelay=300|300,aformat=channel_layouts=stereo,aresample=48000[v];\
[2:a]atrim=0:$T,volume=0.11,afade=t=in:d=0.5,afade=t=out:st=$((T-2)):d=2,aresample=48000[m];\
[3:a]adelay=2700|2700,volume=0.45[w1];\
[v][m][w1]amix=inputs=3:normalize=0:duration=longest,atrim=0:$T,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]" \
-map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/pintura360-<tema>.mp4
```
8. Verificar: `ffprobe` (1080×1920, yuv420p, duração) e `ffmpeg -i … -af ebur128 -f null -` (≈ −16 LUFS).

## Vídeos feitos
| Vídeo | Formato | Ficheiro |
|---|---|---|
| Quanto custa, afinal, pintar a sua casa? | Reel, voz Paulo | `out/pintura360-reel-quanto-custa.mp4` |
| O que é a Pintura360 | Reel, voz Clara | `out/pintura360-o-que-e.mp4` |
| É pintor? Receba pedidos na sua zona | Reel sem voz (recrutamento) | `out/pintura360-recrutar-pintores.mp4` |
| Interior ou exterior: porque é que o exterior custa mais | Reel, voz Paulo | `out/pintura360-exterior-vs-interior.mp4` |
| Com ou sem tinta incluída | Reel sem voz | `out/pintura360-tinta-incluida.mp4` |
| Inscrição grátis e verificação em até 48 h | Reel, voz Clara (recrutamento) | `out/pintura360-inscricao-gratis.mp4` |
| Trabalhos pequenos: preço fixo até 20 m² | Reel, voz Paulo (clientes) — bloqueado, preços desatualizados | `out/pintura360-preco-fixo.mp4` |
| Os 3 planos: Essencial, Recomendado e Premium | Reel, voz Clara (clientes) | `out/pintura360-planos.mp4` |
| Anúncio de conversão (promovido, fora da rotação) | Reel, voz Paulo | `out/pintura360-anuncio-conversao.mp4` |
| Como medir os m² de uma divisão (teste, fora da rotação) | whiteboard, voz Clara | `out/pintura360-whiteboard-medir-m2.mp4` |
| Como recebe um pedido (área de parceiro) | Reel, voz Paulo (recrutamento) | `out/pintura360-como-recebe-pedido.mp4` |
