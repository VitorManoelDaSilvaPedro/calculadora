using System.Net;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace Calculadora.Web.Tests;

/// <summary>
/// Segunda rodada da revisão adversarial (após o commit 12634e2).
/// Verifica se as correções de paridade HTTP com o Laravel resistem a variações de URL.
/// </summary>
public class RevisaoAdversarial2Tests(BuildRealFactory factory) : IClassFixture<BuildRealFactory>
{
    private HttpClient Client => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    // No Laravel (main) todas estas URLs retornam 404: o index.html não é um arquivo público.
    [Theory]
    [InlineData("http://localhost//index.html")]
    [InlineData("http://localhost///index.html")]
    [InlineData("http://localhost/index.html")]
    [InlineData("http://localhost/Index.Html")]
    [InlineData("http://localhost/%69ndex.html")]
    public async Task Index_html_nao_e_publico_nem_com_barras_duplicadas(string url)
    {
        var response = await Client.GetAsync(new Uri(url));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.DoesNotContain("id=\"root\"", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("PUT")]
    [InlineData("DELETE")]
    [InlineData("PATCH")]
    public async Task Outros_metodos_na_raiz_retornam_405(string metodo)
    {
        var response = await Client.SendAsync(new HttpRequestMessage(new HttpMethod(metodo), "/"));

        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
        Assert.Equal("text/html", response.Content.Headers.ContentType?.MediaType);
    }

    // No Laravel, OPTIONS em "/" responde 200 com "Allow: GET,HEAD" (o Router trata OPTIONS automaticamente).
    [Fact]
    public async Task Options_na_raiz_responde_200_como_no_Laravel()
    {
        var response = await Client.SendAsync(new HttpRequestMessage(HttpMethod.Options, "/"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Pagina_404_nao_vaza_detalhes_internos()
    {
        var html = await (await Client.GetAsync("/<script>alert(1)</script>")).Content.ReadAsStringAsync();

        Assert.DoesNotContain("<script>alert(1)", html);
        Assert.DoesNotContain("Exception", html);
        Assert.DoesNotContain("/home/", html);
    }

    [Fact]
    public async Task Head_em_rota_inexistente_retorna_404()
    {
        var response = await Client.SendAsync(new HttpRequestMessage(HttpMethod.Head, "/nao-existe"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public void Pagina_de_erro_renderiza_codigos_conhecidos_e_desconhecidos()
    {
        Assert.Contains("<title>Not Found</title>", PaginaDeErro.Renderizar(404));
        Assert.Contains("405", PaginaDeErro.Renderizar(405));
        // Código sem reason phrase não pode lançar exceção.
        var html = PaginaDeErro.Renderizar(499);
        Assert.Contains("499", html);
    }
}
