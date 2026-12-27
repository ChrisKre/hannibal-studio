cd /home/user/clip; S=content/sounds/files; V=renders/voice/tempo-voice
d(){ echo "adelay=$(python3 -c "print(int($1*1000))"):all=1"; }
ffmpeg -hide_banner -loglevel error -y \
 -i $V/s1.wav -i $V/s2.wav -i $V/s3.wav -i $V/s4.wav -i $V/s5.wav -i $V/s6.wav \
 -stream_loop 4 -i $S/river-current.ogg -i $S/paddles-splash.ogg -i $S/crowd-shout.ogg -ss 40 -i $S/fight-clash.ogg -stream_loop 3 -i $S/march-column.ogg -i $S/crowd-shout.ogg -i $S/music-the-descent.mp3 \
 -filter_complex "
 [0]aresample=48000,$(d 1.8)[a];[1]aresample=48000,$(d 16.6)[b];[2]aresample=48000,$(d 19.9)[c];[3]aresample=48000,$(d 35)[e];[4]aresample=48000,$(d 49.5)[f];[5]aresample=48000,$(d 70.6)[g];
 [a][b][c][e][f][g]amix=6:normalize=0,volume=2.2,apad=whole_dur=84,aformat=channel_layouts=stereo,asplit[vo][key];
 [6]aresample=48000,volume=0.25,atrim=0:84[r];[7]aresample=48000,volume=0.5,atrim=0:14,afade=t=out:st=9:d=5[p];
 [8]aresample=48000,volume=0.45,afade=t=out:st=8:d=5,atrim=0:13,$(d 16.2)[s1];
 [9]aresample=48000,volume=0.75,atrim=0:50,asetpts=PTS-STARTPTS,afade=t=in:d=1.5,afade=t=out:st=41:d=7,$(d 25.3)[cl];
 [10]aresample=48000,volume=0.5,atrim=0:27,afade=t=in:d=3,afade=t=out:st=22:d=4[m];
 [11]aresample=48000,volume=0.4,atrim=0:10,afade=t=out:st=6:d=4,$(d 69.5)[s2];
 [12]aresample=48000,volume=0.3,atrim=0:84,afade=t=in:d=2,afade=t=out:st=78:d=6[mu];
 [r][p][s1][cl][m][s2][mu]amix=7:normalize=0,aformat=channel_layouts=stereo[bed];
 [bed][key]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=600[bd];
 [bd][vo]amix=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,atrim=0:84,aresample=48000[o]" -map "[o]" /tmp/w/mix.wav
