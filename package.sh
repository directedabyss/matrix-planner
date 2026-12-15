set -eu
app="build/Matrix Planner.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/web" build/Planner.iconset
cp Info.plist "$app/"
cp web/* "$app/Resources/web/"
swift -module-cache-path /tmp/matrix-plan-mod Icon.swift
for n in 16 32 128 256 512; do
 sips -z "$n" "$n" build/icon.png --out "build/Planner.iconset/icon_${n}x${n}.png" >/dev/null
 sips -z "$((n*2))" "$((n*2))" build/icon.png --out "build/Planner.iconset/icon_${n}x${n}@2x.png" >/dev/null
done
iconutil -c icns build/Planner.iconset -o "$app/Resources/Planner.icns"
codesign -s - --force "build/Matrix Planner.app"
codesign --verify --strict "build/Matrix Planner.app"
