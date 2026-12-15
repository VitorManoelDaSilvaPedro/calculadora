using System.Net;
using Microsoft.AspNetCore.Hosting;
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
}
