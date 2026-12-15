using System.Net;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Calculadora.Web.Tests;

/// <summary>
/// Testes da revisão adversarial: rodam contra o build REAL do Vite
/// (src/Calculadora.Web/wwwroot, gerado por `npm run build`), não contra o index.html de origem.
/// Comparam com o comportamento observado da versão Laravel (main).
/// </summary>
public class BuildRealFactory : WebApplicationFactory<Program>
{
    public static string WebRoot
    {
        get
        {
            var dir = new DirectoryInfo(AppContext.BaseDirectory);
            while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "Calculadora.slnx"))) dir = dir.Parent;
            return Path.Combine(dir!.FullName, "src", "Calculadora.Web", "wwwroot");
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");
        builder.UseWebRoot(WebRoot);
    }
}

public class RevisaoAdversarialTests(BuildRealFactory factory) : IClassFixture<BuildRealFactory>
{
    private HttpClient Client => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    [Fact]
    public void Build_do_front_existe()
    {
        Assert.True(File.Exists(Path.Combine(BuildRealFactory.WebRoot, "index.html")),
            "Rode `npm run build` antes: wwwroot/index.html não existe");
    }

    [Fact]
    public async Task Pagina_inicial_mantem_metatags_de_SEO_e_idioma()
    {
        var html = await Client.GetStringAsync("/");
        Assert.Contains("<html lang=\"pt-BR\">", html);
        Assert.Contains("<title>Calculadora de Investimento para Programadores | ONP - Planeje sua Previdência</title>", html);
        Assert.Contains("rel=\"canonical\" href=\"https://calculadora.onovoprogramador.com\"", html);
        Assert.Contains("property=\"og:image\"", html);
        Assert.Contains("property=\"twitter:card\"", html);
        Assert.Contains("júnior, pleno, sênior e tech lead", html); // acentos preservados (UTF-8)
        Assert.DoesNotContain("@vite", html);
        Assert.DoesNotContain("/resources/js/main.tsx", html); // build não pode apontar para o fonte
    }

    [Fact]
    public async Task Assets_referenciados_pelo_index_sao_servidos()
    {
        var html = await Client.GetStringAsync("/");
        var refs = Regex.Matches(html, "(?:src|href)=\"(/assets/[^\"]+)\"").Select(m => m.Groups[1].Value).ToList();
        Assert.NotEmpty(refs);
        foreach (var r in refs)
        {
            var resp = await Client.GetAsync(r);
            Assert.True(resp.StatusCode == HttpStatusCode.OK, $"{r} -> {(int)resp.StatusCode}");
        }
    }

    [Theory]
    [InlineData("/favicon.ico", "image/x-icon")]
    [InlineData("/robots.txt", "text/plain")]
    [InlineData("/vite.svg", "image/svg+xml")]
    public async Task Arquivos_publicos_continuam_servidos(string path, string mime)
    {
        var resp = await Client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
        Assert.Equal(mime, resp.Content.Headers.ContentType?.MediaType);
    }

    [Theory]
    [InlineData("/appsettings.json")]
    [InlineData("/Program.cs")]
    [InlineData("/..%2fappsettings.json")]
    [InlineData("/%2e%2e/%2e%2e/Calculadora.slnx")]
    [InlineData("/assets/..%2f..%2fappsettings.json")]
    [InlineData("/Calculadora.Web.dll")]
    public async Task Nao_vaza_arquivos_do_servidor(string path)
    {
        var resp = await Client.GetAsync(path);
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
    }

    [Fact]
    public async Task Query_string_maliciosa_nao_e_refletida()
    {
        var html = await Client.GetStringAsync("/?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E");
        Assert.DoesNotContain("alert(1)", html);
    }

    [Fact]
    public async Task Head_na_raiz_responde_200()
    {
        var resp = await Client.SendAsync(new HttpRequestMessage(HttpMethod.Head, "/"));
        Assert.Equal(HttpStatusCode.OK, resp.StatusCode);
    }

    // ---- Paridade com Laravel (Route::view('/', 'app') responde só GET/HEAD em "/") ----

    [Fact]
    public async Task Paridade_POST_na_raiz_retorna_405_como_no_Laravel()
    {
        var resp = await Client.PostAsync("/", new StringContent(""));
        Assert.Equal(HttpStatusCode.MethodNotAllowed, resp.StatusCode);
    }

    [Fact]
    public async Task Paridade_index_html_nao_e_uma_rota_publica_como_no_Laravel()
    {
        var resp = await Client.GetAsync("/index.html");
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
    }

    [Fact]
    public async Task Paridade_404_tem_pagina_html_como_no_Laravel()
    {
        var resp = await Client.GetAsync("/nao-existe");
        Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        Assert.Equal("text/html", resp.Content.Headers.ContentType?.MediaType);
        Assert.Contains("Not Found", await resp.Content.ReadAsStringAsync());
    }
}
