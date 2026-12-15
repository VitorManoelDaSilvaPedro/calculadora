using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Calculadora.Web.Tests;

public class CalculadoraWebFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Equivalente ao withoutVite(): não depende do build do front.
        builder.UseWebRoot(Path.Combine(AppContext.BaseDirectory, "wwwroot"));
    }
}

public class PaginaInicialTests(CalculadoraWebFactory factory) : IClassFixture<CalculadoraWebFactory>
{
    [Fact]
    public async Task A_calculadora_e_renderizada_na_pagina_inicial()
    {
        var response = await factory.CreateClient().GetAsync("/");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Contains("id=\"root\"", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Rota_inexistente_retorna_404()
    {
        var response = await factory.CreateClient().GetAsync("/nao-existe");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Rota_inexistente_mostra_a_pagina_404_do_Laravel()
    {
        var response = await factory.CreateClient().GetAsync("/nao-existe");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("<title>Not Found</title>", html);
        Assert.Contains("404", html);
    }

    [Fact]
    public async Task Head_na_raiz_responde_200()
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(HttpMethod.Head, "/"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Post_na_raiz_retorna_405()
    {
        var response = await factory.CreateClient().PostAsync("/", new StringContent(""));

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
    }

    [Theory]
    [InlineData("/index.html")]
    [InlineData("/INDEX.HTML")]
    public async Task Index_html_nao_e_uma_rota_publica(string path)
    {
        var response = await factory.CreateClient().GetAsync(path);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // Variações de URL que resolvem para o mesmo arquivo também não podem expor o index.html.
    [Theory]
    [InlineData("http://localhost//index.html")]
    [InlineData("http://localhost///index.html")]
    [InlineData("http://localhost/%69ndex.html")]
    public async Task Index_html_nao_e_publico_com_variacoes_de_url(string url)
    {
        var response = await factory.CreateClient().GetAsync(new Uri(url));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("id=\"root\"", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Index_html_nao_e_publico_com_dot_segments()
    {
        // HttpClient normaliza "..", então o caminho vai cru na requisição.
        var response = await factory.Server.SendAsync(context =>
        {
            context.Request.Method = HttpMethods.Get;
            context.Request.Path = "//assets/../index.html";
        });

        Assert.Equal(StatusCodes.Status404NotFound, response.Response.StatusCode);
    }

    // O Router do Laravel responde OPTIONS sozinho: 200, corpo vazio e "Allow: GET,HEAD".
    [Fact]
    public async Task Options_na_raiz_responde_200_com_allow()
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(HttpMethod.Options, "/"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(["GET", "HEAD"], response.Content.Headers.Allow);
        Assert.Equal(string.Empty, await response.Content.ReadAsStringAsync());
    }

    // O Laravel não tem view para 405: cai na página genérica do Symfony.
    [Theory]
    [InlineData("POST")]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    [InlineData("PATCH")]
    public async Task Metodo_nao_permitido_na_raiz_mostra_a_pagina_do_Symfony(string metodo)
    {
        var response = await factory.CreateClient().SendAsync(new HttpRequestMessage(new HttpMethod(metodo), "/"));

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal(["GET", "HEAD"], response.Content.Headers.Allow);
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("<title>An Error Occurred: Method Not Allowed</title>", html);
        Assert.Contains("<h1>Oops! An Error Occurred</h1>", html);
        Assert.Contains("The server returned a \"405 Method Not Allowed\".", html);
    }

    [Fact]
    public void Pagina_de_erro_usa_as_views_do_Laravel_e_cai_no_Symfony_nos_demais_codigos()
    {
        Assert.Contains("<title>Not Found</title>", PaginaDeErro.Renderizar(404));
        Assert.Contains("<title>Server Error</title>", PaginaDeErro.Renderizar(500));
        Assert.Contains("An Error Occurred: Method Not Allowed", PaginaDeErro.Renderizar(405));
        Assert.Contains("\"499 Whoops, looks like something went wrong.\"", PaginaDeErro.Renderizar(499));
        Assert.Contains("\"418 I'm a teapot\"", PaginaDeErro.Renderizar(418));
    }
}
