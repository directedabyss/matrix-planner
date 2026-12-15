set -eu
mkdir -p build
xcodebuild -project "Matrix Pocket.xcodeproj" -scheme "Matrix Pocket" -destination 'generic/platform=iOS' -derivedDataPath "$PWD/build/Pocket" CODE_SIGNING_ALLOWED=NO build >build/pocket.log 2>&1 || { tail -18 build/pocket.log; exit 1; }
tail -3 build/pocket.log
