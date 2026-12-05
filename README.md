# SMK-25 II Dual Workstation

## Android APK

The `Build Android APK` workflow builds an installable debug APK when Android app files are pushed to `main`.
Open the repository's **Actions** tab, choose the completed workflow run, and download the `smk25ii-android-apk` artifact.
On Android, open the downloaded APK and approve installation if prompted.

The APK bundles the web app and drum-kit files for offline use. The WebAudioFont GM instruments still require an internet connection. Android WebView does not provide Web MIDI, so use the on-screen keyboard and drum pads.
