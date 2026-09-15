#!/bin/bash
# Xcode-оор үүсгэсэн төсөл рүү эх кодыг хуулна.
#
#   ./suulgah.sh
#
# Үүнээс өмнө Xcode дээр iOS App төсөл үүсгэсэн байх ёстой:
#   Product Name: Sergeg,  Interface: SwiftUI,  байрлал: энэ хавтас (ios/)

set -e
ENDEH="$(cd "$(dirname "$0")" && pwd)"
CHIG="$ENDEH/Sergeg/Sergeg"

if [ ! -d "$CHIG" ]; then
  echo "Алдаа: $CHIG олдсонгүй."
  echo "Эхлээд Xcode дээр Sergeg нэртэй iOS App төслийг $ENDEH дотор үүсгэнэ үү."
  exit 1
fi

cp "$ENDEH/Source/"*.swift "$CHIG/"
echo "Хуулсан файлууд:"
ls -1 "$ENDEH/Source/"*.swift | xargs -n1 basename | sed 's/^/  /'
echo
echo "Дараа нь Xcode дээр:"
echo "  1. NuurMerdegch.swift төсөлд нэмэгдсэн эсэхийг шалга (нэмэгдээгүй бол чирж оруул)"
echo "  2. Target > Info > NSCameraUsageDescription нэм"
echo "  3. Target > Signing > өөрийн Apple ID-г сонго"
echo "  4. iPhone-оо холбож Run дар"
