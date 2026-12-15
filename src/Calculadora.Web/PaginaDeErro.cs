using System.Net;
using Microsoft.AspNetCore.WebUtilities;

namespace Calculadora.Web;

/// <summary>
/// Página de erro com o mesmo HTML da view "errors::minimal" do Laravel.
/// </summary>
public static class PaginaDeErro
{
    private static readonly Lazy<string> Modelo = new(() =>
    {
        using var stream = typeof(PaginaDeErro).Assembly.GetManifestResourceStream("Calculadora.Web.Erros.minimal.html")
            ?? throw new InvalidOperationException("Modelo da página de erro não encontrado.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    });

    public static string Renderizar(int statusCode)
    {
        var mensagem = WebUtility.HtmlEncode(ReasonPhrases.GetReasonPhrase(statusCode));
        return Modelo.Value
            .Replace("{{title}}", mensagem)
            .Replace("{{code}}", statusCode.ToString())
            .Replace("{{message}}", mensagem);
    }
}
