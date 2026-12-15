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
}
