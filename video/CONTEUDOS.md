# Plano de conteúdos — vídeos Pintura360 para o Instagram

Este ficheiro é lido e atualizado pela tarefa agendada que cria um vídeo **dia sim, dia não** (nos dias pares;
o Volley360 usa os ímpares). Cada execução: lê este ficheiro → escolhe público, formato e tema → faz o vídeo →
escreve a legenda → regista aqui → envia ao utilizador para aprovar.
**Nada é publicado automaticamente.** O utilizador revê e publica.

## Público (70 % clientes · 30 % profissionais)
Em cada dezena de vídeos do registo, os n.º terminados em **3, 6 e 9** são de **recrutamento de pintores**;
os restantes são para **clientes**.

## Voz (todos os vídeos com voz — regra do utilizador de 11/12/2026: "Utilize apenas o segundo modelo")
Todos os vídeos são **com voz**, como o modelo "Quanto custa" (`src/quanto-custa/`). Já não há vídeos sem voz.
- A voz **alterna** entre homem e mulher de um vídeo para o seguinte (coluna "Voz" do registo):
  - Homem: **European Portuguese Paulo Silva** (`FfDQWz2XO4Zsxl1uwh0e`)
  - Mulher: **Clara — Clear and Dynamic** (`Fcg9ByV62Oba8WIA7k11`)
- ElevenLabs: modelo `eleven_v4`, definições por omissão, usar a primeira variação, uma só geração por vídeo
  (~900–1 100 créditos). O resultado traz os tempos de cada palavra: guardá-los em `src/<tema>/words.js`.
- Se a voz falhar (sem créditos, voz indisponível), não inventar: fazer o vídeo sem voz e dizer porquê.
  A voz prevista passa para o vídeo seguinte.
(Até 10/12/2026 a regra era 1 vídeo com voz por semana; os n.º 3 e 5 saíram sem voz.)

## Formato (único: o modelo "Quanto custa" — `src/quanto-custa/`)
Todos os vídeos seguem **o modelo do Reel "Quanto custa, afinal, pintar a sua casa?"**:
~25–35 s, fundo azul-marinho com laranja, **gancho em letras gigantes no 1.º segundo**, telemóvel com o
**site real** (calculadora, pedido de orçamento, página "Trabalhe Connosco"…) capturado do site local, anel laranja
e toque a mostrar onde se carrega, **número/preço em destaque a contar** por cima do ecrã desfocado, *pills* com os
pontos-chave, **legendas grandes palavra a palavra** sincronizadas com a voz e fim com logótipo + "Experimente agora /
👆 Link na bio" + pintura360.pt.
- Temas sem preço (recrutamento, educativos): a mesma estrutura, com o número-chave em destaque
  (ex.: "0 €" de inscrição, "48 h", "3 passos") e o ecrã real da página correspondente.
- Os outros modelos (`src/o-que-e/`, `src/recrutar-pintores/`, `src/tinta-incluida/`, `src/medir-m2/`) ficam só como
  referência de código; **não** se usam como formato.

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
- Créditos ElevenLabs: voz uma vez por vídeo (2 variações por omissão, usar a 1.ª); não repetir gerações.
- Cada vídeo numa pasta `src/<tema>/` (index.html + voz.mp3 + words.js + recursos), texto falado em
  `scripts/vo-<tema>.md`, legenda em `legendas/<data>-<tema>.md`, MP4 final em `out/pintura360-<tema>.mp4`.
- Antes de entregar: stills de todas as cenas revistos e corrigidos (`lib/snap.js`), render final, `ffprobe`
  (duração, 1080×1920, yuv420p) e loudness (~−16 LUFS).

## Legenda do Instagram (formato)
Gancho na 1.ª linha · 3–4 pontos com emojis · "Guarde este vídeo…" · "👉 Link na bio | pintura360.pt" · 8–12 hashtags
(misturar gerais e locais: #pintura #pintor #lisboa #grandelisboa #remodelacao #obras #casa #decoracao #pintura360).

## Temas por fazer (escolher o primeiro adequado; pode acrescentar temas novos)
### Clientes — venda
- [x] Quanto custa, afinal, pintar a sua casa? (calculadora, 80 m²)
- [x] O que é a Pintura360 (como funciona, do pedido à avaliação)
- [x] Interior ou exterior: porque é que o exterior custa mais
- [x] Com ou sem tinta incluída: a diferença de 30 %
- [ ] Trabalhos pequenos: preço fixo até 20 m²
- [ ] Os 3 planos: Essencial, Recomendado e Premium
- [ ] Pedido de orçamento em 2 minutos (o formulário passo a passo)
- [ ] Profissionais verificados: o que confirmamos (NIF, atividade, experiência)
- [ ] Só partilhamos contactos depois de confirmar
### Clientes — educativos (no layout do Reel)
- [x] Como medir os m² de uma divisão (teste de estilo)
- [ ] Mate, acetinado ou brilhante: onde usar cada um
- [ ] Preparar a casa antes da pintura
- [ ] Humidade e bolor: sinais de que a parede precisa de tratamento antes de pintar
- [ ] Quantas demãos precisa uma parede
- [ ] Primário: quando é preciso
- [ ] Quando pintar o exterior (tempo, temperatura, humidade)
- [ ] Cores para divisões pequenas
### Profissionais — recrutamento (com ecrãs da página "Trabalhe Connosco")
- [x] Pintor? Receba pedidos na sua zona sem concorrer por leads
- [ ] Inscrição grátis e verificação em até 48 h
- [ ] Como recebe um pedido (cliente já com área, prazo e estimativa)
- [ ] Avaliações: a sua reputação na plataforma
- [ ] Escolha os concelhos onde trabalha

## Registo da tarefa agendada
| N.º | Data | Público | Formato | Voz | Tema | Pasta | Créditos ElevenLabs |
|---|---|---|---|---|---|---|---|
| 1 | 2026-12-05 | clientes | Reel, com voz | homem (Paulo Silva) | Quanto custa, afinal, pintar a sua casa? | src/quanto-custa | ~920 (voz, 2 variações) |
| 2 | 2026-12-05 | clientes | Reel, com voz (pedido do utilizador) | mulher (Clara) | O que é a Pintura360 | src/o-que-e | ~950 (voz, 2 variações) |
| 3 | 2026-12-06 | profissionais | Reel, sem voz | — | É pintor? Receba pedidos na sua zona | src/recrutar-pintores | 0 |
| 4 | 2026-12-08 | clientes | Reel, com voz | homem (Paulo Silva) | Interior ou exterior: porque é que o exterior custa mais | src/exterior-vs-interior | ~1 060 (voz, 2 variações) |
| 5 | 2026-12-10 | clientes | Reel, sem voz | — | Com ou sem tinta incluída: a diferença de 30 % | src/tinta-incluida | 0 |

(Anúncio promovido de conversão, fora da contagem: 2026-12-11, voz Paulo, ~600 créditos — `src/anuncio-conversao`.)
(Teste de estilo, fora da contagem: whiteboard "Como medir os m²", voz Clara, ~1 480 créditos — `src/medir-m2`.)

## Publicação automática no Instagram (desde 12/12/2026)

- Totalmente automática, sem confirmação (pedido do utilizador). Todos os dias por volta das 19h (Lisboa), a tarefa agendada "Publicar Reel Pintura360 no Instagram (19h)" publica a primeira linha `pendente` de `fila-instagram.tsv` com `lib/publicar-instagram.sh`.
- A tarefa dos dias pares (08:37) faz o vídeo e acrescenta-o no fim da fila, sem publicar.
- API: Graph API (login unificado), usuário do sistema "Publicador Pintura360", token sem expiração guardado como segredo de rede do ambiente (injetado pelo proxy em graph.facebook.com). Conta IG `17841469634360854` (@pintura360.pt), Página `1527163063810785`.
- O Instagram vai buscar o MP4 ao GitHub (raw, branch `instagram-videos`): o vídeo tem de estar commitado e enviado antes.
- Não publicar o anúncio de conversão (`anuncio-conversao`) nem o teste de quadro branco (`medir-m2`) de forma orgânica.
