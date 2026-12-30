seg(){ ffmpeg -v error -y -ss $1 -t $2 -i a.mp4 -vn -af "afade=in:d=0.12,afade=out:st=$(python3 -c "print($2-.18)"):d=0.18" -ar 48000 -ac 2 $3; }
seg 0 6.6 s1.wav; seg 36.0 3.4 s2.wav; seg 67.55 4.5 s3.wav; seg 186.1 2.8 s4.wav; seg 191.9 5.0 s5.wav; seg 209.0 2.6 s6.wav
cat2(){ o=$1; shift; printf "file '%s'\n" "$@" > l.txt; ffmpeg -v error -y -f concat -safe 0 -i l.txt $o; }
cat2 short.wav s1.wav s2.wav s4.wav s5.wav s6.wav; cat2 long.wav s1.wav s2.wav s3.wav s4.wav s5.wav s6.wav
for f in short long; do ffprobe -v error -show_entries format=duration -of csv=p=0 $f.wav; done
