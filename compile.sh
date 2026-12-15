set -eu
app="build/Matrix Planner.app/Contents"
mkdir -p "$app/MacOS"
swiftc -module-cache-path /tmp/matrix-plan-mod Planner.swift -o "$app/MacOS/Planner"
