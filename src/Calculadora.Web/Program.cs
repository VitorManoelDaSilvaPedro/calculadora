using System.Net;
using Calculadora.Web;

var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Como no Laravel, respostas de erro sem corpo (404, 405...) ganham a página HTML padrão
// ("404 | Not Found"), em vez de uma tela em branco.
app.UseStatusCodePages(async context =>
{
    var response = context.HttpContext.Response;
    response.ContentType = "text/html; charset=utf-8";
    await response.WriteAsync(PaginaDeErro.Renderizar(response.StatusCode));
});

// No Laravel o index.html não existia como arquivo público: a página só era servida em "/".
app.Use(async (context, next) =>
{
    if (string.Equals(context.Request.Path.Value, "/index.html", StringComparison.OrdinalIgnoreCase))
    {
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return;
    }

    await next();
});

// Demais arquivos do build do Vite (assets, favicon, robots.txt).
app.UseStaticFiles();

// Equivalente a Route::view('/', 'app'): só GET/HEAD; outros métodos em "/" recebem 405.
app.MapMethods("/", [HttpMethods.Get, HttpMethods.Head], (IWebHostEnvironment env) =>
{
    var index = env.WebRootFileProvider.GetFileInfo("index.html");
    return index.Exists
        ? Results.Stream(index.CreateReadStream(), "text/html; charset=utf-8")
        : Results.StatusCode((int)HttpStatusCode.NotFound);
});

app.Run();

public partial class Program;
