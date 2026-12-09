#!/bin/bash
# Bedienung des laufenden Emulators:
#   st.sh key <keysym>     z. B. Return, Right, F1, 2
#   st.sh type <text>      Text tippen
#   st.sh shot <name>      Screenshot nach $EMU/shots/<name>.png
# Hinweis: Maus-Positionierung per xdotool ist ungenau (Hatari nutzt relative Mausbewegung).
# Das Original lässt sich vollständig per Pfeiltasten und Return bedienen [MAN].
EMU=${EMU:-$HOME/emu}
export DISPLAY=${DISPLAY:-:99}
W=$(xdotool search --name hatari | head -1)
case $1 in
  key)  xdotool windowfocus --sync $W 2>/dev/null; xdotool key --window $W $2 ;;
  type) xdotool windowfocus --sync $W 2>/dev/null; xdotool type --delay 80 --window $W "$2" ;;
  shot) echo "hatari-shortcut screenshot" > "$EMU/cmd.fifo"; sleep 1.5
        f=$(ls -t "$EMU"/shots/grab*.png | head -1); mv "$f" "$EMU/shots/$2.png"; echo "$EMU/shots/$2.png" ;;
esac
