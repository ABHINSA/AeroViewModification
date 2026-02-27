PWA Icons Required for Aero View
================================

You need to generate the following icon files for full PWA support.
Use your app logo and generate these sizes:

REQUIRED ICONS (place in /public/icons/):
-----------------------------------------
icon-72.png     - 72x72 pixels
icon-96.png     - 96x96 pixels
icon-128.png    - 128x128 pixels
icon-144.png    - 144x144 pixels
icon-152.png    - 152x152 pixels
icon-192.png    - 192x192 pixels (already exists)
icon-384.png    - 384x384 pixels
icon-512.png    - 512x512 pixels (already exists)

MASKABLE ICONS (for Android adaptive icons):
--------------------------------------------
icon-maskable-192.png  - 192x192 pixels with safe zone padding
icon-maskable-512.png  - 512x512 pixels with safe zone padding

Note: Maskable icons should have extra padding (about 10-20%) around the logo
so the icon looks good when cropped into different shapes (circle, squircle, etc.)

TOOL TO GENERATE ICONS:
-----------------------
1. Go to: https://www.pwabuilder.com/imageGenerator
2. Upload your 512x512 source image
3. Download the generated icon pack
4. Place files in /public/icons/ folder

Or use: https://realfavicongenerator.net/