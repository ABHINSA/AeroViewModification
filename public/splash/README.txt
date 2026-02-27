Apple Splash Screens Required for Aero View PWA
================================================

iOS requires specific splash screen images for a native-like experience.
These appear while your app loads after being launched from the home screen.

REQUIRED SPLASH IMAGES (place in /public/splash/):
--------------------------------------------------

iPhone:
-------
splash-750x1334.png     - iPhone 8, 7, 6s, SE (750 x 1334)
splash-828x1792.png     - iPhone 11, XR (828 x 1792)
splash-1125x2436.png    - iPhone X, XS, 11 Pro (1125 x 2436)
splash-1170x2532.png    - iPhone 12, 12 Pro, 13, 13 Pro, 14 (1170 x 2532)
splash-1179x2556.png    - iPhone 14 Pro, 15 Pro (1179 x 2556)
splash-1242x2208.png    - iPhone 8 Plus, 7 Plus (1242 x 2208)
splash-1242x2688.png    - iPhone 11 Pro Max, XS Max (1242 x 2688)
splash-1284x2778.png    - iPhone 14 Plus, 15 Plus (1284 x 2778)
splash-1290x2796.png    - iPhone 14 Pro Max, 15 Pro Max (1290 x 2796)

iPad:
-----
splash-1620x2160.png    - iPad Air, iPad 10.2" (1620 x 2160)
splash-1668x2388.png    - iPad Pro 11" (1668 x 2388)
splash-2048x2732.png    - iPad Pro 12.9" (2048 x 2732)

DESIGN GUIDELINES:
------------------
- Use the same branding as your app (Aero View logo, purple gradient background)
- Center your logo
- Keep it simple - it only shows for 1-2 seconds
- Match the background color to your theme (#4f46e5 purple)

TOOL TO GENERATE SPLASH SCREENS:
--------------------------------
1. Go to: https://progressier.com/pwa-icons-and-ios-splash-screen-generator
2. Upload your app icon/logo
3. Set background color to #4f46e5
4. Download and place in /public/splash/ folder

Or use: https://appsco.pe/developer/splash-screens
