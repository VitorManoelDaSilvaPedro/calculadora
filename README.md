# Calculadora de Investimento para Programadores

Aplicação **ASP.NET Core (.NET 10, C#)** que serve o front-end em **React + TypeScript** (Vite + Tailwind).
O comportamento e o design da calculadora são os mesmos da versão anterior: toda a lógica de cálculo roda no navegador
(`resources/js/lib/calculator.ts`) e o servidor C# entrega a página e os arquivos estáticos.

## Requisitos
- .NET SDK 10
- Node.js e npm

## Instalação
```bash
npm install
dotnet restore
```

A calculadora não usa banco de dados nem variáveis de ambiente.

## Desenvolvimento
```bash
npm run dev                                   # Vite com HMR em http://localhost:8000
```

Para rodar o servidor C# com o build do front:
```bash
npm run build                                 # typecheck (tsc) + build para src/Calculadora.Web/wwwroot
dotnet run --project src/Calculadora.Web      # http://localhost:8000
```

## Testes
```bash
dotnet test
```

## Estrutura
- `index.html` — página (metatags de SEO) usada como entrada do Vite
- `resources/js` e `resources/css` — código React e CSS
- `public/` — arquivos estáticos (favicon, robots.txt) copiados para o build
- `src/Calculadora.Web` — servidor ASP.NET Core
- `tests/Calculadora.Web.Tests` — testes de integração (xUnit + `WebApplicationFactory`)
