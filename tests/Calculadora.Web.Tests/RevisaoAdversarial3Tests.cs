using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Calculadora.Web.Tests;

/// <summary>
/// Terceira rodada da revisão adversarial (após o commit a817c9e).
/// Valores esperados obtidos da `main` (Laravel 13, APP_ENV=production, APP_DEBUG=false, `php artisan serve`).
/// </summary>
public class RevisaoAdversarial3Tests(BuildRealFactory factory) : IClassFixture<BuildRealFactory>
{
    private HttpClient Client => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    private static HttpRequestMessage Req(string metodo, string url, string? accept = null, bool xhr = false)
    {
        var req = new HttpRequestMessage(new HttpMethod(metodo), url);
        if (accept is not null) req.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue(accept));
        if (xhr) req.Headers.Add("X-Requested-With", "XMLHttpRequest");
        return req;
    }

    // Laravel: Handler::shouldReturnJson -> $request->expectsJson() => 404 em JSON:
    // {"message":"The route nao-existe could not be found."}
    [Fact]
    public async Task Paridade_404_em_json_quando_cliente_pede_json()
    {
        var response = await Client.SendAsync(Req("GET", "/nao-existe", accept: "application/json"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("The route nao-existe could not be found.", json.RootElement.GetProperty("message").GetString());
    }

    // Laravel: X-Requested-With: XMLHttpRequest (ajax) também conta como expectsJson().
    [Fact]
    public async Task Paridade_404_em_json_para_requisicao_ajax()
    {
        var response = await Client.SendAsync(Req("GET", "/nao-existe", xhr: true));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
    }

    // Laravel: {"message":"The POST method is not supported for route /. Supported methods: GET, HEAD."}
    [Fact]
    public async Task Paridade_405_em_json_quando_cliente_pede_json()
    {
        var response = await Client.SendAsync(Req("POST", "/", accept: "application/json"));

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("The POST method is not supported for route /. Supported methods: GET, HEAD.",
            json.RootElement.GetProperty("message").GetString());
    }

    // Laravel responde "/" com "Cache-Control: no-cache, private".
    [Fact]
    public async Task Paridade_cache_control_na_pagina_inicial()
    {
        var response = await Client.GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoCache, "esperado Cache-Control: no-cache, private (como no Laravel)");
        Assert.True(response.Headers.CacheControl?.Private);
    }

    // Regressões que NÃO devem quebrar (verificadas contra o Laravel).
    [Theory]
    [InlineData("http://localhost/%2e/index.html")]
    [InlineData("http://localhost/.%2e/index.html")]
    [InlineData("http://localhost/assets/..%2findex.html")]
    [InlineData("http://localhost/index.html?x=1")]
    public async Task Index_html_continua_escondido_com_codificacoes(string url)
    {
        var response = await Client.GetAsync(new Uri(url));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("id=\"root\"", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Options_em_rota_inexistente_retorna_404_html()
    {
        var response = await Client.SendAsync(Req("OPTIONS", "/nao-existe"));
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Options_na_raiz_com_query_continua_200()
    {
        var response = await Client.SendAsync(Req("OPTIONS", "/?q=1"));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("GET,HEAD", string.Join(",", response.Content.Headers.Allow));
    }
}
