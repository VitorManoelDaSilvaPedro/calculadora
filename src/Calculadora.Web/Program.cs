using System.Net;
using Calculadora.Web;
using Microsoft.Net.Http.Headers;

var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Como no Laravel (APP_DEBUG=false), respostas de erro sem corpo ganham a mesma página HTML:
// a view "errors::minimal" para 404 e afins, e a página do Symfony para 405 e demais códigos.
app.UseStatusCodePages(async context =>
{
    var response = context.HttpContext.Response;
    response.ContentType = "text/html; charset=utf-8";
    await response.WriteAsync(PaginaDeErro.Renderizar(response.StatusCode));
});

// Demais arquivos do build do Vite (assets, favicon, robots.txt). O index.html fica de fora:
// no Laravel ele não era um arquivo público, a página só era servida em "/". A checagem é feita
// pelo arquivo resolvido, então "//index.html" e afins também retornam 404.
app.UseStaticFiles(new StaticFileOptions { FileProvider = new ArquivosPublicos(app.Environment.WebRootFileProvider) });

// Equivalente a Route::view('/', 'app'): só GET/HEAD; outros métodos em "/" recebem 405.
app.MapMethods("/", [HttpMethods.Get, HttpMethods.Head], (IWebHostEnvironment env) =>
{
    var index = env.WebRootFileProvider.GetFileInfo("index.html");
    return index.Exists
        ? Results.Stream(index.CreateReadStream(), "text/html; charset=utf-8")
        : Results.StatusCode((int)HttpStatusCode.NotFound);
});

// O Router do Laravel responde OPTIONS sozinho: 200, corpo vazio e "Allow" com os métodos da rota.
// Fica num middleware (e não no endpoint de "/") para que o 405 continue com "Allow: GET, HEAD".
app.Use(async (context, next) =>
{
    if (HttpMethods.IsOptions(context.Request.Method) && context.Request.Path == "/")
    {
        context.Response.StatusCode = StatusCodes.Status200OK;
        context.Response.Headers[HeaderNames.Allow] = "GET,HEAD";
        context.Response.ContentType = "text/html; charset=utf-8";
        context.Response.ContentLength = 0;
        return;
    }

    await next();
});

app.Run();

public partial class Program;
