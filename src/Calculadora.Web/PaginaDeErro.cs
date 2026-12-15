using System.Net;

namespace Calculadora.Web;

/// <summary>
/// Páginas de erro com o mesmo HTML que a versão Laravel devolvia (APP_DEBUG=false):
/// - códigos com view própria no Laravel (401, 402, 403, 404, 419, 429, 500, 503) usam a view "errors::minimal";
/// - os demais (405, por exemplo) caem na página genérica do Symfony (HtmlErrorRenderer, "Oops! An Error Occurred").
/// </summary>
public static class PaginaDeErro
{
    // Títulos das views resources/views/errors/{código}.blade.php do laravel/framework.
    private static readonly Dictionary<int, string> MensagensDoLaravel = new()
    {
        [401] = "Unauthorized",
        [402] = "Payment Required",
        [403] = "Forbidden",
        [404] = "Not Found",
        [419] = "Page Expired",
        [429] = "Too Many Requests",
        [500] = "Server Error",
        [503] = "Service Unavailable",
    };

    // Response::$statusTexts do symfony/http-foundation (códigos de erro, 4xx e 5xx).
    private static readonly Dictionary<int, string> TextosDoSymfony = new()
    {
        [400] = "Bad Request",
        [401] = "Unauthorized",
        [402] = "Payment Required",
        [403] = "Forbidden",
        [404] = "Not Found",
        [405] = "Method Not Allowed",
        [406] = "Not Acceptable",
        [407] = "Proxy Authentication Required",
        [408] = "Request Timeout",
        [409] = "Conflict",
        [410] = "Gone",
        [411] = "Length Required",
        [412] = "Precondition Failed",
        [413] = "Content Too Large",
        [414] = "URI Too Long",
        [415] = "Unsupported Media Type",
        [416] = "Range Not Satisfiable",
        [417] = "Expectation Failed",
        [418] = "I'm a teapot",
        [421] = "Misdirected Request",
        [422] = "Unprocessable Content",
        [423] = "Locked",
        [424] = "Failed Dependency",
        [425] = "Too Early",
        [426] = "Upgrade Required",
        [428] = "Precondition Required",
        [429] = "Too Many Requests",
        [431] = "Request Header Fields Too Large",
        [451] = "Unavailable For Legal Reasons",
        [500] = "Internal Server Error",
        [501] = "Not Implemented",
        [502] = "Bad Gateway",
        [503] = "Service Unavailable",
        [504] = "Gateway Timeout",
        [505] = "HTTP Version Not Supported",
        [506] = "Variant Also Negotiates",
        [507] = "Insufficient Storage",
        [508] = "Loop Detected",
        [510] = "Not Extended",
        [511] = "Network Authentication Required",
    };

    private static readonly Lazy<string> ModeloLaravel = new(() => LerModelo("minimal.html"));
    private static readonly Lazy<string> ModeloSymfony = new(() => LerModelo("symfony.html"));

    public static string Renderizar(int statusCode)
    {
        if (MensagensDoLaravel.TryGetValue(statusCode, out var mensagemDoLaravel))
        {
            var mensagem = WebUtility.HtmlEncode(mensagemDoLaravel);
            return ModeloLaravel.Value
                .Replace("{{title}}", mensagem)
                .Replace("{{code}}", statusCode.ToString())
                .Replace("{{message}}", mensagem);
        }

        // Mesmo texto do FlattenException do Symfony para códigos fora da tabela.
        var textoDoStatus = TextosDoSymfony.GetValueOrDefault(statusCode, "Whoops, looks like something went wrong.");

        return ModeloSymfony.Value
            .Replace("{{code}}", statusCode.ToString())
            // Os textos da tabela não têm &, ", < nem >: o htmlspecialchars(ENT_COMPAT) do Symfony não muda nada.
            .Replace("{{message}}", textoDoStatus);
    }

    private static string LerModelo(string nome)
    {
        using var stream = typeof(PaginaDeErro).Assembly.GetManifestResourceStream($"Calculadora.Web.Erros.{nome}")
            ?? throw new InvalidOperationException($"Modelo da página de erro '{nome}' não encontrado.");
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }
}
