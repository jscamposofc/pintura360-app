# Plano de conteúdos — vídeos Pintura360 para o Instagram

Este ficheiro é lido e atualizado pela tarefa agendada que cria um vídeo **dia sim, dia não** (nos dias pares;
o Volley360 usa os ímpares). Cada execução: lê este ficheiro → escolhe público, formato e tema → faz o vídeo →
escreve a legenda → regista aqui → envia ao utilizador para aprovar.
**Nada é publicado automaticamente.** O utilizador revê e publica.

## Público (70 % clientes · 30 % profissionais)
Em cada dezena de vídeos do registo, os n.º terminados em **3, 6 e 9** são de **recrutamento de pintores**;
os restantes são para **clientes**.

## Voz (só 1 vídeo com voz por semana)
Semana de segunda a domingo, hora de Lisboa. O primeiro vídeo da tarefa em cada semana é **com voz**; os outros
são **sem voz**. Ver as colunas "Data" e "Formato" do registo.
- A voz **alterna** entre homem e mulher de um vídeo com voz para o seguinte (coluna "Voz"):
  - Homem: **European Portuguese Paulo Silva** (`FfDQWz2XO4Zsxl1uwh0e`)
  - Mulher: **Clara — Clear and Dynamic** (`Fcg9ByV62Oba8WIA7k11`)
- ElevenLabs: modelo `eleven_v4`, definições por omissão, usar a primeira variação. O resultado traz os tempos de
  cada palavra (`words`): guardá-los em `src/<tema>/words.js` para legendas e sincronização.
- Se a voz falhar (sem créditos, voz indisponível), não inventar: fazer o vídeo sem voz e dizer porquê.
  A voz prevista passa para o vídeo com voz seguinte.

## Formatos
### A) Reel de venda — o formato principal (modelo: `src/quanto-custa/`)
~25–30 s, fundo azul-marinho com laranja, **gancho em letras gigantes no 1.º segundo**, telemóvel com o
**site real** (calculadora, pedido de orçamento, inscrição de profissionais) capturado com `lib/capture-calc.js`,
legendas grandes palavra a palavra, destaques (anel laranja, toque, números a contar) e CTA final
"Experimente agora · 👆 Link na bio · pintura360.pt".
- **Com voz**: narração + legendas palavra a palavra (como o modelo).
- **Sem voz**: a mesma estrutura, com as frases em texto grande animado em vez de narração, e música mais presente.

### B) Whiteboard educativo (modelo: `src/medir-m2/`)
~25–45 s, faixa laranja com o título em cima, fundo papel, **desenhos a tinta que se desenham sozinhos (sem mão)**,
números e palavras "escritos à mão" (Caveat) e destaques a laranja. Desenhos: **uma só imagem** com 4 desenhos em
grelha 2×2 (gpt-image-2.5-sunburst, preto sobre branco, sem texto), vetorizados com `lib/vectorize.py`.
Usar sobretudo no vídeo com voz da semana quando o tema for educativo.

### Escolha do formato
- Vídeo com voz da semana: alterna entre **A** (venda) e **B** (whiteboard educativo) — ver o registo.
- Vídeos sem voz: formato **A** sem voz.

## Regras
- Português de Portugal (AO90). Tratamento por "você"/3.ª pessoa, como no site.
- Vertical 1080 × 1920, 30 fps, H.264 yuv420p, áudio AAC a −16 LUFS (`loudnorm=I=-16:TP=-1.5:LRA=11`).
- Área segura: nada importante acima de y 250 nem abaixo de y 1560 (interface do Instagram).
- Cores da marca: laranja `#F5821F`, azul-marinho `#0B1F3D`; logótipo `assets/logo.png`.
- **Só afirmar o que o site faz de facto** (confirmar no código da app em `src/`, na versão publicada).
  Preços sempre de `src/lib/pricing.ts` e sempre com "valor indicativo". Não falar de comissões, sinal ou
  pagamentos online (ainda não definidos nos termos).
- **Nunca inventar** clientes, avaliações, projetos, fotografias de obras, estatísticas ou números de profissionais.
  Imagens realistas geradas por IA só com a etiqueta "IMAGEM ILUSTRATIVA" (os desenhos a tinta não precisam).
- Conteúdo técnico de pintura correto (tintas, demãos, preparação, humidade). Na dúvida, escolher outro tema.
- Créditos ElevenLabs: imagens com 1 folha 2×2 por vídeo whiteboard; voz uma vez por vídeo; não repetir gerações.
- Cada vídeo numa pasta `src/<tema>/` (index.html + voz.mp3 + words.js + recursos), texto falado em
  `scripts/vo-<tema>.md`, legenda em `legendas/<data>-<tema>.md`, MP4 final em `out/pintura360-<tema>.mp4`.
- Antes de entregar: stills de todas as cenas revistos e corrigidos (`lib/snap.js`), render final, `ffprobe`
  (duração, 1080×1920, yuv420p) e loudness (~−16 LUFS).

## Legenda do Instagram (formato)
Gancho na 1.ª linha · 3–4 pontos com emojis · "Guarde este vídeo…" · "👉 Link na bio | pintura360.pt" · 8–12 hashtags
(misturar gerais e locais: #pintura #pintor #lisboa #grandelisboa #remodelacao #obras #casa #decoracao #pintura360).

## Temas por fazer (escolher o primeiro adequado; pode acrescentar temas novos)
### Clientes — venda (formato A)
- [x] Quanto custa, afinal, pintar a sua casa? (calculadora, 80 m²)
- [ ] Interior ou exterior: porque é que o exterior custa mais
- [ ] Com ou sem tinta incluída: a diferença de 30 %
- [ ] Trabalhos pequenos: preço fixo até 20 m²
- [ ] Os 3 planos: Essencial, Recomendado e Premium
- [ ] Pedido de orçamento em 2 minutos (o formulário passo a passo)
- [ ] Profissionais verificados: o que confirmamos (NIF, atividade, experiência)
- [ ] Só partilhamos contactos depois de confirmar
### Clientes — educativos (formato B)
- [x] Como medir os m² de uma divisão (teste de estilo)
- [ ] Mate, acetinado ou brilhante: onde usar cada um
- [ ] Preparar a casa antes da pintura
- [ ] Humidade e bolor: sinais de que a parede precisa de tratamento antes de pintar
- [ ] Quantas demãos precisa uma parede
- [ ] Primário: quando é preciso
- [ ] Quando pintar o exterior (tempo, temperatura, humidade)
- [ ] Cores para divisões pequenas
### Profissionais — recrutamento (formato A, com ecrãs da página "Trabalhe Connosco")
- [ ] Pintor? Receba pedidos na sua zona sem concorrer por leads
- [ ] Inscrição grátis e verificação em até 48 h
- [ ] Como recebe um pedido (cliente já com área, prazo e estimativa)
- [ ] Avaliações: a sua reputação na plataforma
- [ ] Escolha os concelhos onde trabalha

## Registo da tarefa agendada
| N.º | Data | Público | Formato | Voz | Tema | Pasta | Créditos ElevenLabs |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-05 | clientes | A venda, com voz | homem (Paulo Silva) | Quanto custa, afinal, pintar a sua casa? | src/quanto-custa | ~920 (voz, 2 variações) |

(Teste de estilo, fora da contagem: whiteboard "Como medir os m²", voz Clara, ~1 480 créditos — `src/medir-m2`.)
