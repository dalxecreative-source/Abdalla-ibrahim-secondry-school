ABDALLA IBRAHIM SECONDARY SCHOOL — GITHUB PAGES + PWA

ZIP-kan waa faylal lagu darayo project-kaaga jira; ma aha project buuxa.
Ha tirtirin package.json, package-lock.json, src/main.jsx ama faylasha kale ee muhiimka ah.

1. Ku dar/bedel:
- Root index.html: ku beddel kii hore.
- Root vite.config.js: ku beddel kan ZIP-ka (wuxuu dejinayaa base path-ka GitHub Pages).
- src/App.jsx: ku beddel kii hore haddii main.jsx uu import-gareeyo App.jsx.
- public/: ku dar faylasha ZIP-ka; haddii public hore u jiro, isku dar oo ha tirtirin faylashiisa.
- .github/workflows/deploy.yml: ku dar workflow-ga.

2. GitHub repository > Settings > Secrets and variables > Actions > New repository secret:
Secret 1:
Name: VITE_SUPABASE_URL
Value: Supabase Project URL

Secret 2:
Name: VITE_SUPABASE_ANON_KEY
Value: Supabase Publishable key (ama legacy anon public key).
Ha isticmaalin service_role key.

3. GitHub repository > Settings > Pages > Build and deployment > Source:
Dooro GitHub Actions.

4. Ku commit/push garee branch-ka main. Kadib fur Actions oo sug in workflow-ga deploy-ku guulaysto.

Website-ku wuxuu noqon doonaa:
https://YOUR-GITHUB-USERNAME.github.io/Abdalla-ibrahim-secondry-school/

Haddii repository-gaagu branch kale leeyahay, deploy.yml ka beddel "main" magaca branch-ka saxda ah.
Hubi in magaca repository-ga iyo base path-ka vite.config.js ay isku mid yihiin, xaraf-weyn/yaryarna sax yihiin.

Supabase database-ka lama abuuro mar kale. Publishable/anon key waa frontend public key; ha gelin service_role key.
PWA install: Chrome Android > menu > Install app ama Add to Home screen.
Offline: app shell/static files oo keliya; login iyo xogta Supabase waxay u baahan yihiin internet.
