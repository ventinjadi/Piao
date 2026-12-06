# Pião · Roda da vida

App para revisar a roda da vida a cada trimestre e acompanhar metas do ano, do semestre e do trimestre.

- **Roda**: a roda do trimestre, comparada com a revisão anterior (linha tracejada).
- **Revisão**: nota de 0 a 10 por área, progresso das metas do período e reflexão.
- **Metas**: metas do ano, dos semestres e dos trimestres, ligadas entre si. Uma meta pode puxar o progresso sozinha de outro app: **Ritmo** (dias com atividade), **Fichário** (horas de estudo, por área ou no total) ou **Bolso** (aportes nas caixinhas ou sobra do mês). O Pião só lê esses dados, com o mesmo login, e mostra quanto já devia ter feito até hoje.
- **Evolução**: média da roda ao longo do tempo, notas por área e metas por ano.
- **Ajustes**: áreas da roda e backup.

HTML/CSS/JS puros, PWA, login e dados no Supabase (tabela `piao_state`, com RLS por usuário), publicado no GitHub Pages (branch `main`, raiz).

Para o login funcionar, autorize `https://ventinjadi.github.io/Piao/` em Supabase → Authentication → URL Configuration → Redirect URLs.
