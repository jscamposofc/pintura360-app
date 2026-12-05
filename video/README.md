# Vídeos Pintura360 (Instagram)

Cada vídeo é uma página HTML animada de forma determinística (`window.renderAt(t)`) que é capturada frame a frame
com Playwright e codificada com ffmpeg. Regras, temas e registo: **`CONTEUDOS.md`**.

## Preparar
```bash
cd video && npm install          # fontes Caveat/Kalam (o Playwright e o Chromium já existem no ambiente)
```

## Fazer um vídeo
1. Copiar o modelo: `cp -r src/quanto-custa src/<tema>` (venda) ou `cp -r src/medir-m2 src/<tema>` (whiteboard).
2. Voz (ElevenLabs, `eleven_v4`): guardar `src/<tema>/voz.mp3` e os tempos das palavras em `src/<tema>/words.js`.
3. Site real no telemóvel (formato A): arrancar o site local e capturar
   `node lib/capture-calc.js http://localhost:3000 src/<tema>/cap 20 80 2 "Pintura Interior"`.
4. Desenhos (formato B): gerar 1 folha 2×2 → `src/<tema>/img/c.png` → `python3 lib/vectorize.py src/<tema> a b c d`.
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
| Quanto custa, afinal, pintar a sua casa? | A — venda, voz Paulo | `out/pintura360-reel-quanto-custa.mp4` |
| Como medir os m² de uma divisão (teste) | B — whiteboard, voz Clara | `out/pintura360-whiteboard-medir-m2.mp4` |
