#!/usr/bin/env bash
# Publica o próximo Reel pendente de video/fila-instagram.tsv no Instagram @pintura360.pt.
#
# Uso:  bash lib/publicar-instagram.sh            -> publica o próximo pendente
#       bash lib/publicar-instagram.sh --teste    -> só cria o contentor e espera que fique pronto (não publica)
#
# O token NÃO está aqui nem em variável nenhuma: o proxy do ambiente injeta-o
# nos pedidos para graph.facebook.com. O vídeo tem de estar já no GitHub
# (branch instagram-videos, repositório público), porque o Instagram vai buscá-lo por URL.
set -euo pipefail
cd "$(dirname "$0")/.."

G=https://graph.facebook.com/v23.0
IG=17841469634360854                     # @pintura360.pt
RAW=https://raw.githubusercontent.com/jscamposofc/pintura360-app/instagram-videos/video
FILA=fila-instagram.tsv
TESTE=${1:-}

linha=$(awk -F'\t' 'NR>1 && $1=="pendente" {print NR; exit}' "$FILA")
if [ -z "$linha" ]; then echo "FILA VAZIA: nada para publicar hoje."; exit 0; fi
IFS=$'\t' read -r _estado video legenda _rest < <(sed -n "${linha}p" "$FILA")
[ -f "$video" ] && [ -f "$legenda" ] || { echo "ERRO: falta $video ou $legenda"; exit 1; }

# Garante que o ficheiro publicado no GitHub é o mesmo que temos aqui.
code=$(curl -s -o /dev/null -w '%{http_code}' -I "$RAW/$video")
[ "$code" = 200 ] || { echo "ERRO: $RAW/$video devolve HTTP $code (fez push?)"; exit 1; }

echo "A criar contentor para $video ..."
r=$(curl -sS -X POST "$G/$IG/media" \
      --form-string media_type=REELS \
      --form-string "video_url=$RAW/$video" \
      --form-string "caption=$(cat "$legenda")" \
      --form-string share_to_feed=true)
cid=$(echo "$r" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("id",""))')
[ -n "$cid" ] || { echo "ERRO ao criar contentor: $r"; exit 1; }

for i in $(seq 1 60); do
  s=$(curl -sS "$G/$cid?fields=status_code,status")
  st=$(echo "$s" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("status_code",""))')
  [ "$st" = FINISHED ] && break
  [ "$st" = ERROR ] || [ "$st" = EXPIRED ] && { echo "ERRO no processamento: $s"; exit 1; }
  timeout 10 tail -f /dev/null || true
done
[ "$st" = FINISHED ] || { echo "ERRO: contentor não ficou pronto em 10 min: $s"; exit 1; }

if [ "$TESTE" = --teste ]; then echo "TESTE OK: contentor $cid pronto (não publicado; expira em 24 h)."; exit 0; fi

p=$(curl -sS -X POST "$G/$IG/media_publish" --form-string "creation_id=$cid")
mid=$(echo "$p" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("id",""))')
[ -n "$mid" ] || { echo "ERRO ao publicar: $p"; exit 1; }
link=$(curl -sS "$G/$mid?fields=permalink" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("permalink",""))')

hoje=$(TZ=Europe/Lisbon date '+%Y-%m-%d %H:%M')
awk -F'\t' -v OFS='\t' -v n="$linha" -v d="$hoje" -v l="$link" \
  'NR==n {$1="publicado"; $4=d; $5=l} {print}' "$FILA" > "$FILA.tmp" && mv "$FILA.tmp" "$FILA"
echo "PUBLICADO: $video -> $link"
