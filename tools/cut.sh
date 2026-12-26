#!/bin/sh
set -eu
# Trim browser startup and align both Web Audio recordings with the actual first click.
ffmpeg -loglevel error -y -i tmp/video/play.webm -i tmp/video/sound.webm -i tmp/weather/play.webm -i tmp/weather/sound.webm -filter_complex "[0:v]trim=start=1.04:end=29.04,setpts=PTS-STARTPTS,fps=25[v1];[1:a]atrim=start=0.24:end=28.24,asetpts=PTS-STARTPTS,afade=in:d=0.3,afade=out:st=27.68:d=0.3[a1];[2:v]trim=start=8.72:end=14.72,setpts=PTS-STARTPTS,fps=25[v2];[3:a]atrim=start=8.12:end=14.12,asetpts=PTS-STARTPTS,afade=in:d=0.26,afade=out:st=5.1:d=0.85[a2];[v1][a1][v2][a2]concat=n=2:v=1:a=1[v][aud];[aud]volume=12dB,alimiter=limit=0.92[a]" -map '[v]' -map '[a]' -c:v libx264 -threads 5 -crf 18 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart media/Kervalent-demo.mp4
ffmpeg -loglevel error -y -ss 0.4 -t 12.8 -i media/Kervalent-demo.mp4 -vf "fps=10,scale=650:-1" -c:v libwebp_anim -quality 66 -loop 0 -an media/preview.webp
