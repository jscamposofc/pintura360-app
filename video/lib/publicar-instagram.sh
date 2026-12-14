#!/usr/bin/env bash
# Publica no Instagram @pintura360.pt o próximo item pendente de video/fila-instagram.tsv.
# Regra: um post por dia, alternando Reel e carrossel (se faltar o tipo da vez, publica o outro).
#
# Uso:  bash lib/publicar-instagram.sh                 -> publica (alterna Reel / carrossel)
#       bash lib/publicar-instagram.sh --teste         -> prepara o próximo item mas NÃO publica
#       bash lib/publicar-instagram.sh --carrossel [--teste]  -> força o próximo carrossel
#       bash lib/publicar-instagram.sh --reel [--teste]       -> força o próximo Reel
#
# Coluna "video" da fila: um .mp4 (Reel) ou uma pasta out/carrosseis/<tema> com 01.jpg, 02.jpg… (carrossel).
# O token NÃO está aqui nem em variável nenhuma: o proxy do ambiente injeta-o nos pedidos para
# graph.facebook.com. Os ficheiros têm de estar já no GitHub (branch instagram-videos, repositório
# público), porque o Instagram vai buscá-los por URL.
set -euo pipefail
cd "$(dirname "$0")/.."

G=https://graph.facebook.com/v23.0
IG=17841469634360854                     # @pintura360.pt
RAW=https://raw.githubusercontent.com/jscamposofc/pintura360-app/instagram-videos/video
FILA=fila-instagram.tsv
TESTE=""; FORCA_CARROSSEL=""; FORCA_REEL=""
for a in "$@"; do case "$a" in --teste) TESTE=1;; --carrossel) FORCA_CARROSSEL=1;; --reel) FORCA_REEL=1;; esac; done

jget() { python3 -c 'import sys,json; d=json.load(sys.stdin); print(d.get(sys.argv[1],""))' "$1"; }
raw_ok() { local c; c=$(curl -s -o /dev/null -w '%{http_code}' -I "$RAW/$1"); [ "$c" = 200 ] || { echo "ERRO: $RAW/$1 devolve HTTP $c (fez push?)"; exit 1; }; }
espera() {  # espera que um contentor fique FINISHED
  local id=$1 s st
  for _ in $(seq 1 60); do
    s=$(curl -sS "$G/$id?fields=status_code,status"); st=$(echo "$s" | jget status_code)
    [ "$st" = FINISHED ] && return 0
    { [ "$st" = ERROR ] || [ "$st" = EXPIRED ]; } && { echo "ERRO no processamento de $id: $s"; exit 1; }
    timeout 10 tail -f /dev/null || true
  done
  echo "ERRO: contentor $id não ficou pronto em 10 min: $s"; exit 1
}

# Escolhe a linha, ALTERNANDO Reel e carrossel (pedido do utilizador): se o último post publicado foi
# um Reel, agora vai um carrossel, e vice-versa. Se não houver pendente do tipo da vez, vai o outro.
reel=$(awk -F'\t' 'NR>1 && $1=="pendente" && $2 ~ /\.mp4$/ {print NR; exit}' "$FILA")
carr=$(awk -F'\t' 'NR>1 && $1=="pendente" && $2 !~ /\.mp4$/ {print NR; exit}' "$FILA")
ultimo=$(awk -F'\t' 'NR>1 && $1=="publicado" {print $4 "\t" $2}' "$FILA" | sort | tail -1 | cut -f2)
if [ -n "$FORCA_CARROSSEL" ]; then linha=$carr
elif [ -n "$FORCA_REEL" ]; then linha=$reel
elif [[ "$ultimo" == *.mp4 ]]; then linha=${carr:-$reel}
else linha=${reel:-$carr}; fi
if [ -z "$linha" ]; then echo "FILA VAZIA: nada para publicar hoje."; exit 0; fi
IFS=$'\t' read -r _estado item legenda _rest < <(sed -n "${linha}p" "$FILA")
[ -f "$legenda" ] || { echo "ERRO: falta a legenda $legenda"; exit 1; }
caption=$(cat "$legenda")

if [[ "$item" == *.mp4 ]]; then
  [ -f "$item" ] || { echo "ERRO: falta $item"; exit 1; }
  raw_ok "$item"
  echo "Reel: a criar contentor para $item ..."
  r=$(curl -sS -X POST "$G/$IG/media" --form-string media_type=REELS --form-string "video_url=$RAW/$item" \
        --form-string "caption=$caption" --form-string share_to_feed=true)
  cid=$(echo "$r" | jget id); [ -n "$cid" ] || { echo "ERRO ao criar contentor: $r"; exit 1; }
else
  mapfile -t imgs < <(ls "$item"/[0-9][0-9].jpg 2>/dev/null | sort)
  [ "${#imgs[@]}" -ge 2 ] && [ "${#imgs[@]}" -le 10 ] || { echo "ERRO: $item tem ${#imgs[@]} imagens (2 a 10)"; exit 1; }
  echo "Carrossel: ${#imgs[@]} imagens de $item ..."
  kids=()
  for f in "${imgs[@]}"; do
    raw_ok "$f"
    r=$(curl -sS -X POST "$G/$IG/media" --form-string "image_url=$RAW/$f" --form-string is_carousel_item=true)
    k=$(echo "$r" | jget id); [ -n "$k" ] || { echo "ERRO na imagem $f: $r"; exit 1; }
    kids+=("$k")
  done
  for k in "${kids[@]}"; do espera "$k"; done
  r=$(curl -sS -X POST "$G/$IG/media" --form-string media_type=CAROUSEL \
        --form-string "children=$(IFS=,; echo "${kids[*]}")" --form-string "caption=$caption")
  cid=$(echo "$r" | jget id); [ -n "$cid" ] || { echo "ERRO ao criar carrossel: $r"; exit 1; }
fi

espera "$cid"
if [ -n "$TESTE" ]; then echo "TESTE OK: contentor $cid pronto para $item (não publicado; expira em 24 h)."; exit 0; fi

p=$(curl -sS -X POST "$G/$IG/media_publish" --form-string "creation_id=$cid")
mid=$(echo "$p" | jget id); [ -n "$mid" ] || { echo "ERRO ao publicar: $p"; exit 1; }
link=$(curl -sS "$G/$mid?fields=permalink" | jget permalink)

hoje=$(TZ=Europe/Lisbon date '+%Y-%m-%d %H:%M')
awk -F'\t' -v OFS='\t' -v n="$linha" -v d="$hoje" -v l="$link" \
  'NR==n {$1="publicado"; $4=d; $5=l} {print}' "$FILA" > "$FILA.tmp" && mv "$FILA.tmp" "$FILA"
echo "PUBLICADO: $item -> $link"
