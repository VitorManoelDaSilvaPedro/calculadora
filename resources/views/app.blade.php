<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    
    <!-- SEO Meta Tags -->
    <title>{{ $title ?? 'Calculadora de Investimento para Programadores | ONP - Planeje sua Previdência' }}</title>
    <meta name="description" content="{{ $description ?? 'Calculadora de investimento e previdência para programadores. Calcule quanto guardar em cada fase da carreira: júnior, pleno, sênior e tech lead. Simule juros compostos e planeje seu futuro financeiro.' }}" />
    <meta name="keywords" content="calculadora de investimento para programadores, salário de programadores, previdência para desenvolvedores, investimento para devs, calculadora júnior pleno sênior, juros compostos programadores, planejamento financeiro dev, quanto guardar programador, salário desenvolvedor, carreira programação" />
    <meta name="author" content="O Novo Programador" />
    <meta name="robots" content="index, follow" />
    
    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://calculadora.onovoprogramador.com" />
    <meta property="og:title" content="Calculadora de Investimento para Programadores | ONP" />
    <meta property="og:description" content="Calcule quanto guardar em cada fase da carreira de programador. Simule investimentos com juros compostos e planeje sua previdência." />
    <meta property="og:image" content="https://onp.nyc3.cdn.digitaloceanspaces.com/logo-preta" />
    
    <!-- Twitter -->
    <meta property="twitter:card" content="summary_large_image" />
    <meta property="twitter:url" content="https://calculadora.onovoprogramador.com" />
    <meta property="twitter:title" content="Calculadora de Investimento para Programadores | ONP" />
    <meta property="twitter:description" content="Calcule quanto guardar em cada fase da carreira de programador. Simule investimentos com juros compostos." />
    <meta property="twitter:image" content="https://onp.nyc3.cdn.digitaloceanspaces.com/logo-preta" />
    
    <!-- Canonical -->
    <link rel="canonical" href="{{ $canonical ?? 'https://calculadora.onovoprogramador.com' }}" />
    
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/main.tsx'])
  </head>
  <body>
    <div id="root"></div>
    
  </body>
</html>
