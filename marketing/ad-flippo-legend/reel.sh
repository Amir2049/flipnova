# 16:9 master -> 1080x1920 reel: blurred cover bg, 1600x1080 centre crop as the film window (y=620), brand bands on top
set -e; IN=$1; OUT=$2
ffmpeg -loglevel error -y -i "$IN" -i out/reel-overlay.png -filter_complex \
"[0:v]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=30:2,eq=brightness=-0.32[bg];[b]crop=1600:1080,scale=1080:729:flags=lanczos[fg];[bg][fg]overlay=0:620[v1];[v1][1:v]overlay=0:0,format=yuv420p,setsar=1[v]" \
-map "[v]" -map 0:a -c:v libx264 -preset slow -crf 18 -profile:v high -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate -show_entries format=duration -of compact "$OUT"
